import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("chat_quota_usage")
export class ChatQuotaEntity {
  @PrimaryColumn({ name: "scope_key", type: "varchar", length: 64 })
  scopeKey!: string;

  @PrimaryColumn({ name: "window_start", type: "timestamptz" })
  windowStart!: Date;

  @Column({ name: "request_count", type: "integer", default: 0 })
  requestCount!: number;
}
