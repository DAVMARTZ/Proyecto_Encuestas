import { Router } from "express";
import { SummaryApplication } from "../../application/chat/SummaryApplication";
import { HelpChatApplication } from "../../application/chat/HelpChatApplication";
import { SurveyResponseApplication } from "../../application/SurveyResponseApplication";
import { ROLES } from "../../domain/Role";
import { ChatQuotaAdapter } from "../adapter/ChatQuotaAdapter";
import { GeminiAdapter } from "../adapter/GeminiAdapter";
import { SurveyAdapter } from "../adapter/SurveyAdapter";
import { SurveyResponseAdapter } from "../adapter/SurveyResponseAdapter";
import envs from "../config/environment-vars";
import { ChatController } from "../controller/ChatController";
import { loadChatGuides } from "../util/chatGuideLoader";
import { authenticateToken } from "../web/authMiddleware";
import { authorizeRole } from "../web/roleMiddleware";

const router = Router();
const guides = loadChatGuides();
const llmPort = new GeminiAdapter({
  apiKey: envs.LLM_API_KEY,
  model: envs.LLM_MODEL,
  timeoutMs: envs.LLM_TIMEOUT_MS,
  maxOutputTokens: envs.LLM_MAX_OUTPUT_TOKENS,
});
const quotaPort = new ChatQuotaAdapter();
const responseAdapter = new SurveyResponseAdapter();
const surveyAdapter = new SurveyAdapter();
const responseApplication = new SurveyResponseApplication(responseAdapter, surveyAdapter);
const controller = new ChatController(
  new HelpChatApplication(llmPort, guides.student, guides.admin, envs.SUPPORT_WHATSAPP_URL),
  new SummaryApplication(responseAdapter, responseApplication, llmPort),
  quotaPort,
  {
    apiKey: envs.LLM_API_KEY,
    quotaLimits: {
      perUserPerMinute: envs.CHAT_RATE_LIMIT_PER_MIN,
      perUserPerDay: envs.CHAT_DAILY_LIMIT,
      globalPerDay: envs.CHAT_GLOBAL_DAILY_LIMIT,
    },
  },
);

router.post("/chat/help", authenticateToken, controller.help);
router.post("/chat/summary", authenticateToken, authorizeRole(ROLES.ADMIN), controller.summary);

export const ChatRoutes = router;
