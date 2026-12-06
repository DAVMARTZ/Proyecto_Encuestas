import { Between, LessThanOrEqual, MoreThanOrEqual, Repository } from "typeorm";
import {
  StatisticsFilters,
  SurveyResponsePort,
  SurveyStatistics,
  SurveyWithActiveResponses,
} from "../../domain/SurveyResponsePort";
import { ROLES } from "../../domain/Role";
import { SURVEY_STATUS } from "../../domain/Survey";
import type { StudentSummary } from "../../domain/UserPort";
import { SurveyResponse } from "../../domain/SurveyResponse";
import { SurveyResponseEntity } from "../entities/SurveyResponseEntity";
import { ResponseDetailEntity } from "../entities/ResponseDetailEntity";
import { QuestionEntity } from "../entities/QuestionEntity";
import { User } from "../entities/User";
import { AppDataSource } from "../config/data-base";

const SUMMARY_SURVEY_LIMIT = 10;

export class SurveyResponseAdapter implements SurveyResponsePort {
  private readonly repository: Repository<SurveyResponseEntity>;
  private readonly questionRepo: Repository<QuestionEntity>;
  private readonly userRepo: Repository<User>;

  constructor() {
    this.repository = AppDataSource.getRepository(SurveyResponseEntity);
    this.questionRepo = AppDataSource.getRepository(QuestionEntity);
    this.userRepo = AppDataSource.getRepository(User);
  }

  async saveResponse(response: SurveyResponse): Promise<number> {
    return AppDataSource.transaction(async (manager) => {
      // Bloqueo compartido (FOR SHARE): serializa de forma segura frente a returnToDraft (FOR UPDATE)
      const surveyRows = await manager.query(
        `SELECT status, close_date FROM surveys WHERE survey_id = $1 FOR SHARE`,
        [response.surveyId]
      );
      if (!surveyRows || surveyRows.length === 0 || Number(surveyRows[0].status) === SURVEY_STATUS.DRAFT) {
        throw new Error("La encuesta a la que intenta responder no existe.");
      }
      if (Number(surveyRows[0].status) === SURVEY_STATUS.INACTIVE) {
        throw new Error("La encuesta se encuentra inactiva o cerrada y no acepta respuestas.");
      }
      if (surveyRows[0].close_date && new Date(surveyRows[0].close_date) < new Date()) {
        throw new Error("El período para responder esta encuesta ha expirado.");
      }

      const repo = manager.getRepository(SurveyResponseEntity);
      const entity = repo.create({
        surveyId: response.surveyId,
        userId: response.userId,
        status: 1,
        details: response.details.map((d) => ({
          questionId: d.questionId,
          optionId: d.optionId,
          responseText: d.responseText,
          status: 1,
        })),
      });

      const saved = await repo.save(entity);
      return saved.surveyResponseId;
    });
  }

  async hasUserResponded(surveyId: number, userId: number): Promise<boolean> {
    const total = await this.repository.count({ where: { surveyId, userId, status: 1 } });
    return total > 0;
  }

  async getRespondedSurveyIds(userId: number): Promise<number[]> {
    const responses = await this.repository.find({
      where: { userId, status: 1 },
      select: { surveyId: true },
    });
    return responses.map((response) => response.surveyId);
  }

  async getActiveStudentById(userId: number): Promise<StudentSummary | null> {
    const student = await this.userRepo.findOne({
      where: { userId, roleId: ROLES.STUDENT, status: 1 },
      select: {
        userId: true,
        name: true,
        email: true,
        career: true,
        semester: true,
        academicGroup: true,
        classroom: true,
      },
    });

    return student
      ? {
          id: student.userId,
          name: student.name,
          email: student.email,
          career: student.career ?? null,
          semester: student.semester ?? null,
          academicGroup: student.academicGroup ?? null,
          classroom: student.classroom ?? null,
        }
      : null;
  }

  async getActiveStudentsForAnalytics(): Promise<StudentSummary[]> {
    const students = await this.userRepo.find({
      where: { roleId: ROLES.STUDENT, status: 1 },
      select: {
        userId: true,
        name: true,
        email: true,
        career: true,
        semester: true,
        academicGroup: true,
        classroom: true,
      },
      order: { name: "ASC", userId: "ASC" },
    });

    return students.map((student) => ({
      id: student.userId,
      name: student.name,
      email: student.email,
      career: student.career ?? null,
      semester: student.semester ?? null,
      academicGroup: student.academicGroup ?? null,
      classroom: student.classroom ?? null,
    }));
  }

  async getActiveResponsePairs(surveyId?: number): Promise<{ surveyId: number; userId: number; submittedAt: Date }[]> {
    const where: Record<string, unknown> = { status: 1 };
    if (surveyId !== undefined) {
      where.surveyId = surveyId;
    }

    const rows = await this.repository.find({
      where,
      select: { surveyId: true, userId: true, submittedAt: true },
    });

    return rows
      .filter((row): row is typeof row & { userId: number } => typeof row.userId === "number")
      .map((row) => ({
        surveyId: row.surveyId,
        userId: row.userId,
        submittedAt: row.submittedAt,
      }));
  }

  async countResponsesBySurvey(): Promise<Record<number, number>> {
    const rows = await this.repository
      .createQueryBuilder("response")
      .select("response.surveyId", "surveyId")
      .addSelect("COUNT(*)", "total")
      .where("response.status = 1")
      .groupBy("response.surveyId")
      .getRawMany();

    return Object.fromEntries(rows.map((row) => [Number(row.surveyId), Number(row.total)]));
  }

  async countResponsesForSurvey(surveyId: number): Promise<number> {
    return this.repository.count({ where: { surveyId, status: 1 } });
  }

  async getResponsesByUser(userId: number): Promise<SurveyResponse[]> {
    const entities = await this.repository.find({
      where: { userId, status: 1 },
      relations: { survey: true, details: { question: true, option: true } },
      order: { submittedAt: "DESC" },
    });

    return entities.map((entity) => ({
      surveyResponseId: entity.surveyResponseId,
      submittedAt: entity.submittedAt,
      surveyId: entity.surveyId,
      surveyTitle: entity.survey.title,
      details: [...entity.details]
        .sort((a, b) => a.question.displayOrder - b.question.displayOrder)
        .map((detail) => ({
          questionId: detail.questionId,
          questionText: detail.question.questionText,
          optionText: detail.option ? detail.option.optionText : undefined,
          responseText: detail.responseText,
        })),
    }));
  }

  async getResponsesBySurvey(surveyId: number): Promise<SurveyResponse[]> {
    const entities = await this.repository.find({
      where: { surveyId, status: 1 },
      relations: {
        user: true,
        details: {
          question: true,
          option: true,
        },
      },
      order: { surveyResponseId: "ASC" },
    });

    return entities.map((entity) => ({
      surveyResponseId: entity.surveyResponseId,
      submittedAt: entity.submittedAt,
      surveyId: entity.surveyId,
      userId: entity.userId,
      userName: entity.user ? entity.user.name : "Anónimo",
      userEmail: entity.user ? entity.user.email : undefined,
      status: entity.status,
      details: entity.details.map((detail) => ({
        detailId: detail.detailId,
        questionId: detail.questionId,
        questionText: detail.question ? detail.question.questionText : undefined,
        optionId: detail.optionId,
        optionText: detail.option ? detail.option.optionText : undefined,
        responseText: detail.responseText,
        status: detail.status,
      })),
    }));
  }

  private submittedAtFilter(filters: StatisticsFilters) {
    if (filters.from && filters.to) return { submittedAt: Between(filters.from, filters.to) };
    if (filters.from) return { submittedAt: MoreThanOrEqual(filters.from) };
    if (filters.to) return { submittedAt: LessThanOrEqual(filters.to) };
    return {};
  }

  async findSurveysWithActiveResponses(from: Date, to: Date): Promise<SurveyWithActiveResponses[]> {
    const rows = await this.repository
      .createQueryBuilder("response")
      .innerJoin("response.survey", "survey")
      .select("survey.surveyId", "surveyId")
      .addSelect("survey.title", "title")
      .where("response.status = :status", { status: 1 })
      .andWhere("response.submittedAt >= :from", { from })
      .andWhere("response.submittedAt <= :to", { to })
      .groupBy("survey.surveyId")
      .addGroupBy("survey.title")
      .orderBy("MAX(response.submittedAt)", "DESC")
      .addOrderBy("survey.surveyId", "ASC")
      .limit(SUMMARY_SURVEY_LIMIT)
      .getRawMany<{ surveyId: number | string; title: string }>();

    return rows.map((row) => ({
      surveyId: Number(row.surveyId),
      title: row.title,
    }));
  }

  async getSurveyStatistics(surveyId: number, filters: StatisticsFilters = {}): Promise<SurveyStatistics> {
    // 1. Obtener preguntas activas, respuestas filtradas y conteos de estudiantes en paralelo
    const [questions, responses, totalStudents, studentsAnsweredRow] = await Promise.all([
      this.questionRepo.find({
        where: { surveyId, status: 1 },
        relations: { options: true },
        order: { displayOrder: "ASC" },
      }),
      this.repository.find({
        where: { surveyId, status: 1, ...this.submittedAtFilter(filters) },
        relations: {
          details: {
            option: true,
          },
        },
      }),
      this.userRepo.count({
        where: { roleId: ROLES.STUDENT, status: 1 },
      }),
      (() => {
        const qb = this.repository
          .createQueryBuilder("response")
          .innerJoin("response.user", "user")
          .select("COUNT(DISTINCT response.userId)", "total")
          .where("response.surveyId = :surveyId", { surveyId })
          .andWhere("response.status = 1")
          .andWhere("user.roleId = :studentRole", { studentRole: ROLES.STUDENT })
          .andWhere("user.status = 1");
        if (filters.from) qb.andWhere("response.submittedAt >= :from", { from: filters.from });
        if (filters.to) qb.andWhere("response.submittedAt <= :to", { to: filters.to });
        return qb.getRawOne<{ total?: string | number }>();
      })(),
    ]);

    const totalSubmissions = responses.length;
    const studentsAnswered = Number(studentsAnsweredRow?.total ?? 0);

    // 2. Indexar detalles por questionId en un solo recorrido lineal O(R * D)
    const detailsByQuestion = new Map<number, ResponseDetailEntity[]>();
    for (const response of responses) {
      for (const detail of response.details) {
        const bucket = detailsByQuestion.get(detail.questionId);
        if (bucket) {
          bucket.push(detail);
        } else {
          detailsByQuestion.set(detail.questionId, [detail]);
        }
      }
    }

    // 3. Procesar las estadísticas por cada pregunta
    const questionsSummary = questions.map((q) => {
      const allDetailsForQuestion = detailsByQuestion.get(q.questionId) ?? [];
      const totalAnswers = allDetailsForQuestion.length;

      if (q.questionType === "Abierta") {
        const openAnswers = allDetailsForQuestion
          .map((d) => d.responseText?.trim())
          .filter((text): text is string => Boolean(text && text.length > 0));

        return {
          questionId: q.questionId,
          questionText: q.questionText,
          questionType: q.questionType,
          totalAnswers,
          openAnswers,
        };
      } else {
        // Escala o Selección Múltiple: inicializamos conteo para cada opción configurada
        // Sin prototipo: el texto de una opción puede ser cualquier palabra
        const optionsCount: { [optionText: string]: number } = Object.create(null);
        if (q.options) {
          q.options.forEach((opt) => {
            optionsCount[opt.optionText] = 0;
          });
        }

        allDetailsForQuestion.forEach((d) => {
          if (d.option && d.option.optionText) {
            optionsCount[d.option.optionText] = (optionsCount[d.option.optionText] || 0) + 1;
          }
        });

        return {
          questionId: q.questionId,
          questionText: q.questionText,
          questionType: q.questionType,
          totalAnswers,
          optionsCount,
        };
      }
    });

    return {
      surveyId,
      totalSubmissions,
      totalStudents,
      studentsAnswered,
      questionsSummary,
    };
  }
}
