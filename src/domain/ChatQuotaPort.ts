export interface ChatQuotaLimits {
  perUserPerMinute: number;
  perUserPerDay: number;
  globalPerDay: number;
}

export type ChatQuotaResult =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number };

export interface ChatQuotaPort {
  consume(userId: number, limits: ChatQuotaLimits): Promise<ChatQuotaResult>;
}
