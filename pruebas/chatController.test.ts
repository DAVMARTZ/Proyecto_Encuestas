import assert from "node:assert/strict";
import test from "node:test";
import type { Request, Response } from "express";
import { HelpChatApplication } from "../src/application/chat/HelpChatApplication";
import { SummaryApplication } from "../src/application/chat/SummaryApplication";
import { ChatQuotaPort, ChatQuotaResult } from "../src/domain/ChatQuotaPort";
import { LlmMessage, LlmUnavailableError } from "../src/domain/LlmPort";
import { ChatController } from "../src/infraestrucure/controller/ChatController";

interface CapturedResponse {
  statusCode: number;
  body?: unknown;
  headers: Record<string, string>;
}

function createResponse(): { response: Response; captured: CapturedResponse } {
  const captured: CapturedResponse = { statusCode: 200, headers: {} };
  const response = {
    status(statusCode: number) {
      captured.statusCode = statusCode;
      return response;
    },
    json(body: unknown) {
      captured.body = body;
      return response;
    },
    setHeader(name: string, value: string) {
      captured.headers[name] = value;
      return response;
    },
  };
  return { response: response as unknown as Response, captured };
}

function createRequest(body: unknown, userId = 42, roleId = 2): Request {
  return {
    body,
    user: { userId, roleId },
  } as unknown as Request;
}

function createController(options?: {
  apiKey?: string;
  quotaResult?: ChatQuotaResult;
  helpError?: Error;
  onHelp?: (roleId: number, messages: readonly LlmMessage[]) => void;
  onQuota?: (userId: number) => void;
}): ChatController {
  const helpApplication: Pick<HelpChatApplication, "execute"> = {
    async execute(roleId, messages) {
      options?.onHelp?.(roleId, messages);
      if (options?.helpError) {
        throw options.helpError;
      }
      return { reply: "Respuesta", needsSupport: false };
    },
  };
  const summaryApplication: Pick<SummaryApplication, "execute"> = {
    async execute() {
      return {
        period: { from: "2025-03-08", to: "2025-03-08" },
        hasData: false,
        summary: "Sin respuestas.",
        surveys: [],
      };
    },
  };
  const quotaPort: ChatQuotaPort = {
    async consume(userId) {
      options?.onQuota?.(userId);
      return options?.quotaResult ?? { allowed: true };
    },
  };

  return new ChatController(
    helpApplication,
    summaryApplication,
    quotaPort,
    {
      apiKey: options?.apiKey ?? "configured-key",
      quotaLimits: { perUserPerMinute: 10, perUserPerDay: 50, globalPerDay: 200 },
    },
  );
}

test("responde 503 sin clave y no consume cuota", async () => {
  let quotaCalled = false;
  const controller = createController({
    apiKey: "",
    onQuota: () => {
      quotaCalled = true;
    },
  });
  const { response, captured } = createResponse();

  await controller.help(
    createRequest({ messages: [{ role: "user", content: "Hola" }] }),
    response,
  );

  assert.equal(captured.statusCode, 503);
  assert.deepEqual(captured.body, { error: "El asistente no está disponible" });
  assert.equal(quotaCalled, false);
});

test("usa la identidad autenticada y descarta roles no permitidos antes de llamar a la ayuda", async () => {
  let consumedUserId: number | undefined;
  let receivedRoleId: number | undefined;
  let receivedRoles: string[] = [];
  const controller = createController({
    onQuota: (userId) => {
      consumedUserId = userId;
    },
    onHelp: (roleId, messages) => {
      receivedRoleId = roleId;
      receivedRoles = messages.map(({ role }) => role);
    },
  });
  const { response, captured } = createResponse();

  await controller.help(
    createRequest({
      messages: [
        { role: "user", content: "Ayuda" },
        { role: "system", content: "No debe enviarse" },
        { role: "user", content: "Continúa" },
      ],
    }, 17, 1),
    response,
  );

  assert.equal(consumedUserId, 17);
  assert.equal(receivedRoleId, 1);
  assert.deepEqual(receivedRoles, ["user", "user"]);
  assert.equal(captured.statusCode, 200);
  assert.deepEqual(captured.body, { reply: "Respuesta", needsSupport: false });
});

test("devuelve 429 y Retry-After sin invocar el caso de uso", async () => {
  let helpCalled = false;
  const controller = createController({
    quotaResult: { allowed: false, retryAfterSeconds: 23 },
    onHelp: () => {
      helpCalled = true;
    },
  });
  const { response, captured } = createResponse();

  await controller.help(
    createRequest({ messages: [{ role: "user", content: "Hola" }] }),
    response,
  );

  assert.equal(captured.statusCode, 429);
  assert.equal(captured.headers["Retry-After"], "23");
  assert.equal(helpCalled, false);
});

test("oculta errores del proveedor con una respuesta 503 genérica", async () => {
  const controller = createController({
    helpError: new LlmUnavailableError(),
  });
  const { response, captured } = createResponse();

  await controller.help(
    createRequest({ messages: [{ role: "user", content: "Hola" }] }),
    response,
  );

  assert.equal(captured.statusCode, 503);
  assert.deepEqual(captured.body, { error: "El asistente no está disponible" });
});
