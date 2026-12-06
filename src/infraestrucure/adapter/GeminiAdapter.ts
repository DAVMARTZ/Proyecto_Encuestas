import { LlmMessage, LlmPort, LlmRequest, LlmUnavailableError } from "../../domain/LlmPort";

interface GeminiAdapterConfig {
  apiKey: string;
  model: string;
  timeoutMs: number;
  maxOutputTokens: number;
}

const GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1/interactions";
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 250;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toInteractionInput(messages: readonly LlmMessage[]) {
  return messages.map((message) => ({
    type: message.role === "assistant" ? "model_output" : "user_input",
    content: [{ type: "text", text: message.content }],
  }));
}

function extractText(payload: unknown): string {
  if (!isRecord(payload) || !Array.isArray(payload.steps)) {
    throw new LlmUnavailableError();
  }

  const textParts: string[] = [];
  for (const step of payload.steps) {
    if (!isRecord(step) || step.type !== "model_output" || !Array.isArray(step.content)) {
      continue;
    }

    for (const content of step.content) {
      if (isRecord(content) && content.type === "text" && typeof content.text === "string") {
        textParts.push(content.text);
      }
    }
  }

  const text = textParts.join("").trim();
  if (!text) {
    throw new LlmUnavailableError();
  }
  return text;
}

export class GeminiAdapter implements LlmPort {
  constructor(
    private readonly config: GeminiAdapterConfig,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async generateText(request: LlmRequest): Promise<string> {
    if (!this.config.apiKey) {
      throw new LlmUnavailableError();
    }

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      let response: Response;
      try {
        response = await this.fetcher(GEMINI_INTERACTIONS_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": this.config.apiKey,
          },
          body: JSON.stringify({
            model: this.config.model,
            input: toInteractionInput(request.messages),
            system_instruction: request.systemInstruction,
            generation_config: { max_output_tokens: this.config.maxOutputTokens },
            store: false,
          }),
          signal: AbortSignal.timeout(this.config.timeoutMs),
        });
      } catch {
        if (attempt + 1 < MAX_ATTEMPTS) {
          await new Promise<void>((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
          continue;
        }
        throw new LlmUnavailableError();
      }

      if (!response.ok) {
        if (response.status >= 500 && attempt + 1 < MAX_ATTEMPTS) {
          await new Promise<void>((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
          continue;
        }
        throw new LlmUnavailableError();
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new LlmUnavailableError();
      }
      return extractText(payload);
    }

    throw new LlmUnavailableError();
  }
}
