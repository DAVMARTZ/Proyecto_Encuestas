import assert from "node:assert/strict";
import test from "node:test";
import type { DataSource } from "typeorm";
import { ChatQuotaAdapter } from "../src/infraestrucure/adapter/ChatQuotaAdapter";

class FakeQueryRunner {
  private committedCounters = new Map<string, number>();
  private pendingCounters = new Map<string, number>();

  async connect(): Promise<void> {}

  async startTransaction(): Promise<void> {
    this.pendingCounters = new Map(this.committedCounters);
  }

  async query(_sql: string, parameters: unknown[] = []): Promise<unknown> {
    const [scopeKey, windowStart] = parameters as [string, Date];
    if (typeof scopeKey !== "string" || !(windowStart instanceof Date)) {
      return [];
    }

    const key = `${scopeKey}:${windowStart.toISOString()}`;
    const count = (this.pendingCounters.get(key) ?? 0) + 1;
    this.pendingCounters.set(key, count);
    return [{ request_count: count }];
  }

  async commitTransaction(): Promise<void> {
    this.committedCounters = new Map(this.pendingCounters);
  }

  async rollbackTransaction(): Promise<void> {
    this.pendingCounters = new Map(this.committedCounters);
  }

  async release(): Promise<void> {}
}

function createAdapter(now: Date): ChatQuotaAdapter {
  const runner = new FakeQueryRunner();
  const dataSource = {
    createQueryRunner: () => runner,
  } as unknown as Pick<DataSource, "createQueryRunner">;

  return new ChatQuotaAdapter(dataSource, () => now);
}

test("rechaza al superar la cuota por minuto y revierte los otros contadores", async () => {
  let now = new Date("2025-03-08T12:00:30.000Z");
  const runner = new FakeQueryRunner();
  const dataSource = {
    createQueryRunner: () => runner,
  } as unknown as Pick<DataSource, "createQueryRunner">;
  const adapter = new ChatQuotaAdapter(dataSource, () => now);
  const limits = { perUserPerMinute: 1, perUserPerDay: 2, globalPerDay: 5 };

  assert.deepEqual(await adapter.consume(1, limits), { allowed: true });
  assert.deepEqual(await adapter.consume(1, limits), {
    allowed: false,
    retryAfterSeconds: 30,
  });

  now = new Date("2025-03-08T12:01:00.000Z");
  assert.deepEqual(await adapter.consume(1, limits), { allowed: true });
});

test("comparte la cuota diaria global entre personas y devuelve Retry-After", async () => {
  const adapter = createAdapter(new Date("2025-03-08T12:00:30.000Z"));
  const limits = { perUserPerMinute: 10, perUserPerDay: 50, globalPerDay: 1 };

  assert.deepEqual(await adapter.consume(1, limits), { allowed: true });
  assert.deepEqual(await adapter.consume(2, limits), {
    allowed: false,
    retryAfterSeconds: 43170,
  });
});
