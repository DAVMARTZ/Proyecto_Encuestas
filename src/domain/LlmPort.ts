export type LlmMessageRole = "user" | "assistant";

export interface LlmMessage {
  role: LlmMessageRole;
  content: string;
}

export interface LlmRequest {
  systemInstruction: string;
  messages: readonly LlmMessage[];
}

export interface LlmPort {
  generateText(request: LlmRequest): Promise<string>;
}

export class LlmUnavailableError extends Error {
  constructor() {
    super("El servicio de IA no está disponible");
    this.name = "LlmUnavailableError";
  }
}
