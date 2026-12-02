import { DataSource, QueryRunner } from "typeorm";
import { ChatQuotaLimits, ChatQuotaPort, ChatQuotaResult } from "../../domain/ChatQuotaPort";
import { AppDataSource } from "../config/data-base";

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const RETENTION_DAYS = 2;

interface QuotaBucket {
  scopeKey: string;
  windowStart: Date;
  windowLengthMs: number;
  limit: number;
}

function isCounterRow(value: unknown): value is { request_count: number | string } {
  if (typeof value !== "object" || value === null || !("request_count" in value)) {
    return false;
  }
  const count = value.request_count;
  return typeof count === "number" || typeof count === "string";
}

function readCounter(result: unknown): number {
  if (!Array.isArray(result) || !isCounterRow(result[0])) {
    throw new Error("La base de datos no devolvió el contador de cuota.");
  }
  const count = Number(result[0].request_count);
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error("La base de datos devolvió un contador de cuota inválido.");
  }
  return count;
}

function secondsUntilWindowEnd(bucket: QuotaBucket, now: Date): number {
  const end = bucket.windowStart.getTime() + bucket.windowLengthMs;
  return Math.max(1, Math.ceil((end - now.getTime()) / 1000));
}

export class ChatQuotaAdapter implements ChatQuotaPort {
  constructor(
    private readonly dataSource: Pick<DataSource, "createQueryRunner"> = AppDataSource,
    private readonly nowProvider: () => Date = () => new Date(),
  ) {}

  async consume(userId: number, limits: ChatQuotaLimits): Promise<ChatQuotaResult> {
    if (!Number.isSafeInteger(userId) || userId <= 0) {
      throw new Error("El identificador de usuario para la cuota no es válido.");
    }
    if (Object.values(limits).some((limit) => !Number.isSafeInteger(limit) || limit <= 0)) {
      throw new Error("La configuración de cuotas no es válida.");
    }

    const now = this.nowProvider();
    const minuteStartMs = Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS;
    const dayStartMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const buckets: QuotaBucket[] = [
      {
        scopeKey: "global_day",
        windowStart: new Date(dayStartMs),
        windowLengthMs: DAY_MS,
        limit: limits.globalPerDay,
      },
      {
        scopeKey: `user_day:${userId}`,
        windowStart: new Date(dayStartMs),
        windowLengthMs: DAY_MS,
        limit: limits.perUserPerDay,
      },
      {
        scopeKey: `user_minute:${userId}`,
        windowStart: new Date(minuteStartMs),
        windowLengthMs: MINUTE_MS,
        limit: limits.perUserPerMinute,
      },
    ];

    const runner = this.dataSource.createQueryRunner();
    let transactionStarted = false;

    try {
      await runner.connect();
      await runner.startTransaction();
      transactionStarted = true;

      const retentionCutoff = new Date(dayStartMs - RETENTION_DAYS * DAY_MS);
      await runner.query(
        `DELETE FROM "chat_quota_usage" WHERE "window_start" < $1`,
        [retentionCutoff],
      );

      for (const bucket of buckets) {
        const result: unknown = await runner.query(
          `INSERT INTO "chat_quota_usage" ("scope_key", "window_start", "request_count")
           VALUES ($1, $2, 1)
           ON CONFLICT ("scope_key", "window_start")
           DO UPDATE SET "request_count" = "chat_quota_usage"."request_count" + 1
           RETURNING "request_count"`,
          [bucket.scopeKey, bucket.windowStart],
        );
        if (readCounter(result) > bucket.limit) {
          await runner.rollbackTransaction();
          transactionStarted = false;
          return {
            allowed: false,
            retryAfterSeconds: secondsUntilWindowEnd(bucket, now),
          };
        }
      }

      await runner.commitTransaction();
      transactionStarted = false;
      return { allowed: true };
    } catch (error) {
      if (transactionStarted) {
        await runner.rollbackTransaction();
      }
      throw error;
    } finally {
      await runner.release();
    }
  }
}
