import { Request, Response } from "express";
import { SurveyResponseApplication } from "../../application/SurveyResponseApplication";
import { loadGroupAnalyticsFilters, loadStatisticsFilters, loadSurveyResponseData } from "../util/surveyResponseValidator";
import { applyPagination, parseId, parsePagination, sendError } from "../util/http-utils";

export class SurveyResponseController {
  constructor(private readonly responseApp: SurveyResponseApplication) {}

  /**
   * Recibe y procesa el envío de una encuesta completa.
   */
  submit = async (req: Request, res: Response): Promise<void> => {
    try {
      const surveyId = parseId(req.params.surveyId);
      if (surveyId === null) {
        res.status(400).json({ error: "ID de encuesta inválido. Debe ser un entero positivo." });
        return;
      }

      // Quien responde siempre es el usuario autenticado
      const userId = (req as any).user?.userId;

      const data = loadSurveyResponseData({
        ...req.body,
        surveyId,
        userId,
      });

      const responseId = await this.responseApp.submitResponse({
        surveyId: data.surveyId,
        userId: data.userId,
        details: data.details.map((d) => ({
          questionId: Number(d.questionId),
          optionId: d.optionId ? Number(d.optionId) : undefined,
          responseText: d.responseText,
        })),
      });

      res.status(201).json({
        message: "Respuestas enviadas y guardadas con éxito",
        surveyResponseId: responseId,
      });
    } catch (error) {
      const dbCode = (error as any)?.driverError?.code ?? (error as any)?.code;
      const dbConstraint = (error as any)?.driverError?.constraint ?? "";
      if (
        (dbCode === "23505" && dbConstraint === "uq_survey_response_user") ||
        (error instanceof Error && error.message.includes("uq_survey_response_user"))
      ) {
        res.status(409).json({ error: "Ya respondiste esta encuesta." });
        return;
      }
      sendError(res, error);
    }
  };

  /**
   * Obtiene todos los resultados detallados de una encuesta.
   */
  getResults = async (req: Request, res: Response): Promise<void> => {
    try {
      const surveyId = parseId(req.params.surveyId);
      if (surveyId === null) {
        res.status(400).json({ error: "ID de encuesta inválido. Debe ser un entero positivo." });
        return;
      }

      const pagination = parsePagination(req.query as Record<string, unknown>);
      const results = await this.responseApp.getResults(surveyId);
      res.status(200).json(applyPagination(results, pagination, res));
    } catch (error) {
      sendError(res, error);
    }
  };

  /**
   * Obtiene las encuestas respondidas por el usuario de la sesión.
   */
  getMine = async (req: Request, res: Response): Promise<void> => {
    try {
      const responses = await this.responseApp.getMyResponses((req as any).user.userId);
      res.status(200).json(responses);
    } catch (error) {
      sendError(res, error);
    }
  };

  getStudentDashboard = async (req: Request, res: Response): Promise<void> => {
    const studentId = parseId(req.params.studentId);
    if (studentId === null) {
      res.status(400).json({ error: "ID de persona inválido. Debe ser un entero positivo." });
      return;
    }

    try {
      const dashboard = await this.responseApp.getStudentDashboard(studentId);
      if (!dashboard) {
        res.status(404).json({ error: "Persona no encontrada." });
        return;
      }

      res.status(200).json(dashboard);
    } catch (error) {
      sendError(res, error);
    }
  };

  getGroupAnalytics = async (req: Request, res: Response): Promise<void> => {
    try {
      const filters = loadGroupAnalyticsFilters(req.query);
      const report = await this.responseApp.getGroupAnalytics(filters);
      res.status(200).json(report);
    } catch (error) {
      sendError(res, error);
    }
  };

  /**
   * Obtiene estadísticas agregadas de la encuesta (conteos de votos y respuestas abiertas).
   */
  getStatistics = async (req: Request, res: Response): Promise<void> => {
    try {
      const surveyId = parseId(req.params.surveyId);
      if (surveyId === null) {
        res.status(400).json({ error: "ID de encuesta inválido. Debe ser un entero positivo." });
        return;
      }

      const statistics = await this.responseApp.getStatistics(surveyId, loadStatisticsFilters(req.query));
      res.status(200).json(statistics);
    } catch (error) {
      sendError(res, error);
    }
  };
}
