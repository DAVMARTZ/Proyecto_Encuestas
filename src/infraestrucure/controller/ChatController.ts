import { Request, Response } from "express";
import { HelpChatApplication } from "../../application/chat/HelpChatApplication";
import { SummaryApplication } from "../../application/chat/SummaryApplication";
import { ChatQuotaLimits, ChatQuotaPort } from "../../domain/ChatQuotaPort";
import { LlmUnavailableError } from "../../domain/LlmPort";
import { loadHelpChatData, loadSummaryData } from "../util/chatValidator";
import { sendError } from "../util/http-utils";

interface AuthenticatedUser {
  userId: number;
  roleId: number;
}

interface ChatControllerConfig {
  apiKey: string;
  quotaLimits: ChatQuotaLimits;
}

function getAuthenticatedUser(req: Request): AuthenticatedUser | null {
  const user = (req as Request & { user?: AuthenticatedUser }).user;
  if (
    !user ||
    !Number.isSafeInteger(user.userId) ||
    user.userId <= 0 ||
    !Number.isSafeInteger(user.roleId)
  ) {
    return null;
  }
  return user;
}

export class ChatController {
  constructor(
    private readonly helpApplication: Pick<HelpChatApplication, "execute">,
    private readonly summaryApplication: Pick<SummaryApplication, "execute">,
    private readonly quotaPort: ChatQuotaPort,
    private readonly config: ChatControllerConfig,
  ) {}

  help = async (req: Request, res: Response): Promise<void> => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: "Usuario no autenticado" });
      return;
    }
    if (!this.config.apiKey) {
      this.sendUnavailable(res);
      return;
    }

    try {
      const { messages } = loadHelpChatData(req.body);
      if (!(await this.consumeQuota(user.userId, res))) {
        return;
      }

      const result = await this.helpApplication.execute(user.roleId, messages);
      res.status(200).json(result);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  summary = async (req: Request, res: Response): Promise<void> => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: "Usuario no autenticado" });
      return;
    }
    if (!this.config.apiKey) {
      this.sendUnavailable(res);
      return;
    }

    try {
      const data = loadSummaryData(req.body);
      if (!(await this.consumeQuota(user.userId, res))) {
        return;
      }

      const result = await this.summaryApplication.execute(data);
      res.status(200).json(result);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  private async consumeQuota(userId: number, res: Response): Promise<boolean> {
    const result = await this.quotaPort.consume(userId, this.config.quotaLimits);
    if (result.allowed) {
      return true;
    }

    res.setHeader("Retry-After", String(result.retryAfterSeconds));
    res.status(429).json({ error: "Se alcanzó el límite de uso del asistente. Intenta más tarde." });
    return false;
  }

  private sendUnavailable(res: Response): void {
    res.status(503).json({ error: "El asistente no está disponible" });
  }

  private handleError(res: Response, error: unknown): void {
    if (error instanceof LlmUnavailableError) {
      this.sendUnavailable(res);
      return;
    }
    sendError(res, error);
  }
}
