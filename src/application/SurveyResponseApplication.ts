import {
  GroupAnalyticsBucket,
  GroupAnalyticsFilters,
  GroupAnalyticsReport,
  GroupByDimension,
  SentimentCount,
  StatisticsFilters,
  StudentDashboard,
  SurveyResponsePort,
  SurveyStatistics,
} from "../domain/SurveyResponsePort";
import { ResponseDetail, SurveyResponse } from "../domain/SurveyResponse";
import { SurveyPort } from "../domain/SurveyPort";
import { Survey, SURVEY_STATUS } from "../domain/Survey";

export class SurveyResponseApplication {
  constructor(
    private readonly responsePort: SurveyResponsePort,
    private readonly surveyPort: SurveyPort
  ) {}

  /**
   * Procesa y guarda el envío completo de una encuesta con validaciones de negocio.
   */
  async submitResponse(data: Omit<SurveyResponse, "surveyResponseId" | "submittedAt">): Promise<number> {
    if (!data.surveyId || Number(data.surveyId) <= 0) {
      throw new Error("El ID de la encuesta es obligatorio para guardar el envío.");
    }

    if (!data.userId) {
      throw new Error("Debe iniciar sesión para responder la encuesta.");
    }

    if (!data.details || data.details.length === 0) {
      throw new Error("Debe enviar al menos una respuesta para completar la encuesta.");
    }

    // Validación de negocio: la encuesta debe existir, estar publicada y no vencida
    const survey = await this.surveyPort.findById(Number(data.surveyId));
    if (!survey || Number(survey.status) === SURVEY_STATUS.DRAFT) {
      throw new Error("La encuesta a la que intenta responder no existe.");
    }

    if (Number(survey.status) === SURVEY_STATUS.INACTIVE) {
      throw new Error("La encuesta se encuentra inactiva o cerrada y no acepta respuestas.");
    }

    if (survey.closeDate && new Date(survey.closeDate) < new Date()) {
      throw new Error("El período para responder esta encuesta ha expirado.");
    }

    // Cada usuario responde una sola vez cada encuesta
    if (await this.responsePort.hasUserResponded(Number(data.surveyId), data.userId)) {
      throw new Error("Ya respondiste esta encuesta.");
    }

    this.validateDetails(survey, data.details);

    return await this.responsePort.saveResponse(data);
  }

  /**
   * Revisa que cada respuesta corresponda a una pregunta activa de la encuesta
   * y que se hayan contestado todas las preguntas obligatorias.
   */
  private validateDetails(survey: Survey, details: ResponseDetail[]): void {
    const questions = (survey.questions ?? []).filter((q) => Number(q.status) === 1);
    const answeredQuestions = new Set<number>();
    const selectedOptions = new Set<number>();

    for (const detail of details) {
      const question = questions.find((q) => q.questionId === detail.questionId);
      if (!question) {
        throw new Error(`La pregunta ${detail.questionId} no pertenece a esta encuesta o no está activa.`);
      }

      if (answeredQuestions.has(detail.questionId) && question.questionType !== "Seleccion Multiple") {
        throw new Error(`La pregunta "${question.questionText}" solo admite una respuesta.`);
      }

      if (question.questionType === "Abierta") {
        if (!detail.responseText || detail.responseText.trim() === "") {
          throw new Error(`La pregunta "${question.questionText}" requiere una respuesta escrita.`);
        }
        if (detail.optionId) {
          throw new Error(`La pregunta "${question.questionText}" no admite opciones.`);
        }
      } else {
        const option = (question.options ?? []).find(
          (opt) => opt.optionId === detail.optionId && Number(opt.status) === 1
        );
        if (!option || selectedOptions.has(option.optionId as number)) {
          throw new Error(`La opción enviada para la pregunta "${question.questionText}" no es válida.`);
        }
        if (detail.responseText && detail.responseText.trim() !== "") {
          throw new Error(`La pregunta "${question.questionText}" no admite respuesta escrita.`);
        }
        selectedOptions.add(option.optionId as number);
      }

      answeredQuestions.add(detail.questionId);
    }

    for (const question of questions) {
      if (question.isRequired && !answeredQuestions.has(question.questionId as number)) {
        throw new Error(`La pregunta "${question.questionText}" es obligatoria.`);
      }
    }
  }

  /**
   * Recupera todos los envíos realizados para una encuesta específica.
   */
  async getResults(surveyId: number): Promise<SurveyResponse[]> {
    if (!surveyId || surveyId <= 0) {
      throw new Error("El ID de la encuesta es requerido para buscar los resultados.");
    }
    await this.ensureSurveyExists(surveyId);

    return await this.responsePort.getResponsesBySurvey(surveyId);
  }

  /**
   * Recupera estadísticas consolidadas y agregadas de la encuesta.
   */
  async getStatistics(surveyId: number, filters: StatisticsFilters = {}): Promise<SurveyStatistics> {
    if (!surveyId || surveyId <= 0) {
      throw new Error("El ID de la encuesta es requerido para obtener estadísticas.");
    }
    await this.ensureSurveyExists(surveyId);

    const statistics = await this.responsePort.getSurveyStatistics(surveyId, filters);
    return this.addScaleMetrics(statistics);
  }

  /**
   * Recupera las encuestas que respondió un usuario, con lo que contestó en cada una.
   */
  async getMyResponses(userId: number): Promise<SurveyResponse[]> {
    return await this.responsePort.getResponsesByUser(userId);
  }

  async getStudentDashboard(studentId: number): Promise<StudentDashboard | null> {
    if (!Number.isInteger(studentId) || studentId <= 0) {
      throw new Error("El ID de la persona debe ser un entero positivo.");
    }

    const student = await this.responsePort.getActiveStudentById(studentId);
    if (!student) {
      return null;
    }

    const [responses, surveys] = await Promise.all([
      this.responsePort.getResponsesByUser(studentId),
      this.surveyPort.findAll(true),
    ]);

    const answeredSurveys = responses.map((response) => {
      if (!response.surveyTitle || !response.submittedAt) {
        throw new Error("No se pudieron cargar los datos completos de una respuesta de la persona.");
      }

      const details = response.details.map((detail) => {
        if (!detail.questionText) {
          throw new Error("No se pudo cargar el texto de una pregunta respondida.");
        }
        const answer = detail.optionText ?? detail.responseText;
        if (answer === undefined) {
          throw new Error("No se pudo cargar el contenido de una respuesta.");
        }

        return {
          questionId: detail.questionId,
          questionText: detail.questionText,
          answer,
        };
      });

      return {
        surveyId: response.surveyId,
        surveyTitle: response.surveyTitle,
        submittedAt: response.submittedAt,
        details,
      };
    });

    const answeredSurveyIds = new Set(responses.map((response) => response.surveyId));
    const now = Date.now();
    const pendingSurveys = surveys.flatMap((survey) => {
      const surveyId = survey.surveyId;
      const closeDate = survey.closeDate;
      const isPublished = Number(survey.status) === SURVEY_STATUS.PUBLISHED;
      const isOpen = !closeDate || new Date(closeDate).getTime() > now;

      if (!surveyId || !isPublished || !isOpen || answeredSurveyIds.has(surveyId)) {
        return [];
      }

      return [{ surveyId, title: survey.title, closeDate }];
    });

    return { student, answeredSurveys, pendingSurveys };
  }

  /**
   * Analítica segmentada por grupo, salón, carrera o semestre con filtros combinables (incluyendo encuesta).
   */
  async getGroupAnalytics(filters: GroupAnalyticsFilters = {}): Promise<GroupAnalyticsReport> {
    const groupBy: GroupByDimension = filters.groupBy ?? "academicGroup";

    const [allStudents, responsePairs, allSurveys] = await Promise.all([
      this.responsePort.getActiveStudentsForAnalytics(),
      this.responsePort.getActiveResponsePairs(filters.surveyId),
      this.surveyPort.findAll(true),
    ]);

    const academicGroups = Array.from(
      new Set(allStudents.map((s) => s.academicGroup?.trim()).filter((v): v is string => Boolean(v)))
    ).sort((a, b) => a.localeCompare(b, "es"));

    const classrooms = Array.from(
      new Set(allStudents.map((s) => s.classroom?.trim()).filter((v): v is string => Boolean(v)))
    ).sort((a, b) => a.localeCompare(b, "es"));

    const careers = Array.from(
      new Set(allStudents.map((s) => s.career?.trim()).filter((v): v is string => Boolean(v)))
    ).sort((a, b) => a.localeCompare(b, "es"));

    const semesters = Array.from(
      new Set(allStudents.map((s) => s.semester).filter((v): v is number => typeof v === "number"))
    ).sort((a, b) => a - b);

    const visibleSurveys = allSurveys.filter(
      (s) => s.surveyId && Number(s.status) !== SURVEY_STATUS.DRAFT
    );

    const matchesText = (actual: string | null | undefined, expected: string | undefined): boolean => {
      if (!expected) return true;
      const clean = actual?.trim() ?? "";
      if (expected === "SIN_ASIGNAR") return clean === "";
      return clean.toLocaleLowerCase() === expected.trim().toLocaleLowerCase();
    };

    const filteredStudents = allStudents.filter((student) => {
      if (!matchesText(student.academicGroup, filters.academicGroup)) return false;
      if (!matchesText(student.classroom, filters.classroom)) return false;
      if (!matchesText(student.career, filters.career)) return false;
      if (filters.semester !== undefined && student.semester !== filters.semester) return false;
      return true;
    });

    const targetSurveys = filters.surveyId
      ? visibleSurveys.filter((s) => s.surveyId === filters.surveyId)
      : visibleSurveys;

    const now = Date.now();
    const openSurveysForPending = targetSurveys.filter(
      (s) =>
        Number(s.status) === SURVEY_STATUS.PUBLISHED &&
        (!s.closeDate || new Date(s.closeDate).getTime() > now)
    );

    const responsesByUser = new Map<number, Set<number>>();
    for (const pair of responsePairs) {
      let set = responsesByUser.get(pair.userId);
      if (!set) {
        set = new Set<number>();
        responsesByUser.set(pair.userId, set);
      }
      set.add(pair.surveyId);
    }

    const bucketMap = new Map<string, { label: string; sortKey: number | string; students: typeof filteredStudents }>();

    for (const student of filteredStudents) {
      let key = "SIN_ASIGNAR";
      let label = "Sin asignar";
      let sortKey: number | string = "\uffff";

      if (groupBy === "academicGroup" && student.academicGroup?.trim()) {
        key = student.academicGroup.trim();
        label = key;
        sortKey = key.toLocaleLowerCase();
      } else if (groupBy === "classroom" && student.classroom?.trim()) {
        key = student.classroom.trim();
        label = key;
        sortKey = key.toLocaleLowerCase();
      } else if (groupBy === "career" && student.career?.trim()) {
        key = student.career.trim();
        label = key;
        sortKey = key.toLocaleLowerCase();
      } else if (groupBy === "semester" && typeof student.semester === "number") {
        key = String(student.semester);
        label = `Semestre ${student.semester}`;
        sortKey = student.semester;
      }

      const existing = bucketMap.get(key);
      if (existing) {
        existing.students.push(student);
      } else {
        bucketMap.set(key, { label, sortKey, students: [student] });
      }
    }

    const targetSurveyIds = new Set(targetSurveys.map((s) => s.surveyId as number));

    const groups: GroupAnalyticsBucket[] = Array.from(bucketMap.entries())
      .sort(([, a], [, b]) => {
        if (typeof a.sortKey === "number" && typeof b.sortKey === "number") {
          return a.sortKey - b.sortKey;
        }
        return String(a.sortKey).localeCompare(String(b.sortKey), "es");
      })
      .map(([key, bucket]) => {
        let respondedStudents = 0;
        let totalResponses = 0;
        let pendingCount = 0;

        const students = bucket.students.map((student) => {
          const userSet = responsesByUser.get(student.id) ?? new Set<number>();
          let answeredCount = 0;
          for (const surveyId of userSet) {
            if (targetSurveyIds.has(surveyId)) answeredCount++;
          }
          const studentPending = openSurveysForPending.filter((s) => !userSet.has(s.surveyId as number)).length;

          if (answeredCount > 0) respondedStudents++;
          totalResponses += answeredCount;
          pendingCount += studentPending;

          return {
            id: student.id,
            name: student.name,
            email: student.email,
            career: student.career ?? null,
            semester: student.semester ?? null,
            academicGroup: student.academicGroup ?? null,
            classroom: student.classroom ?? null,
            answeredCount,
            pendingCount: studentPending,
          };
        });

        const surveys = targetSurveys.map((survey) => {
          const surveyId = survey.surveyId as number;
          const isOpen =
            Number(survey.status) === SURVEY_STATUS.PUBLISHED &&
            (!survey.closeDate || new Date(survey.closeDate).getTime() > now);
          let responsesCount = 0;
          for (const student of bucket.students) {
            if (responsesByUser.get(student.id)?.has(surveyId)) {
              responsesCount++;
            }
          }
          const pendingStudents = isOpen ? Math.max(0, bucket.students.length - responsesCount) : 0;
          const participationRate =
            bucket.students.length > 0 ? Math.min(100, Math.round((responsesCount * 100) / bucket.students.length)) : 0;

          return {
            surveyId,
            title: survey.title,
            closeDate: survey.closeDate ?? null,
            responsesCount,
            pendingStudents,
            participationRate,
          };
        });

        const expectedTotal = bucket.students.length * targetSurveys.length;
        const participationRate =
          expectedTotal > 0 ? Math.min(100, Math.round((totalResponses * 100) / expectedTotal)) : 0;

        return {
          key,
          label: bucket.label,
          studentCount: bucket.students.length,
          respondedStudents,
          totalResponses,
          pendingCount,
          participationRate,
          surveys,
          students,
        };
      });

    const totalStudents = filteredStudents.length;
    const totalResponses = groups.reduce((acc, g) => acc + g.totalResponses, 0);
    const totalExpected = totalStudents * targetSurveys.length;
    const avgParticipation =
      totalExpected > 0 ? Math.min(100, Math.round((totalResponses * 100) / totalExpected)) : 0;

    return {
      groupBy,
      availableFilters: {
        academicGroups,
        classrooms,
        careers,
        semesters,
        surveys: visibleSurveys.map((s) => ({
          surveyId: s.surveyId as number,
          title: s.title,
          status: Number(s.status),
        })),
      },
      summary: {
        totalStudents,
        activeGroups: groups.length,
        totalResponses,
        avgParticipation,
      },
      groups,
    };
  }

  /**
   * En las preguntas de escala, 4 y 5 son positivas, 3 es neutra, y 1 y 2 son negativas.
   */
  private addScaleMetrics(statistics: SurveyStatistics): SurveyStatistics {
    const total: SentimentCount = { positive: 0, neutral: 0, negative: 0 };
    let totalPoints = 0;
    let totalVotes = 0;

    const questionsSummary = statistics.questionsSummary.map((question) => {
      if (question.questionType !== "Escala" || !question.optionsCount) {
        return question;
      }

      const sentiment: SentimentCount = { positive: 0, neutral: 0, negative: 0 };
      let points = 0;
      let votes = 0;

      for (const [option, count] of Object.entries(question.optionsCount)) {
        const value = Number(option);
        if (Number.isNaN(value)) continue;

        points += value * count;
        votes += count;
        if (value >= 4) sentiment.positive += count;
        else if (value === 3) sentiment.neutral += count;
        else sentiment.negative += count;
      }

      total.positive += sentiment.positive;
      total.neutral += sentiment.neutral;
      total.negative += sentiment.negative;
      totalPoints += points;
      totalVotes += votes;

      return { ...question, sentiment, average: votes ? this.oneDecimal(points / votes) : 0 };
    });

    const participation = statistics.totalStudents
      ? Math.round((statistics.studentsAnswered * 100) / statistics.totalStudents)
      : 0;

    return {
      ...statistics,
      questionsSummary,
      sentiment: total,
      averageScore: totalVotes ? this.oneDecimal(totalPoints / totalVotes) : 0,
      participation: Math.min(participation, 100),
    };
  }

  private oneDecimal(value: number): number {
    return Math.round(value * 10) / 10;
  }

  private async ensureSurveyExists(surveyId: number): Promise<void> {
    const survey = await this.surveyPort.findById(surveyId);
    if (!survey) {
      throw new Error("La encuesta solicitada no existe.");
    }
  }
}
