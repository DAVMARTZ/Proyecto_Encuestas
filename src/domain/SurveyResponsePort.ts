import { SurveyResponse } from "./SurveyResponse";
import type { StudentSummary } from "./UserPort";

export interface StatisticsFilters {
  from?: Date;
  to?: Date;
}

export interface SurveyWithActiveResponses {
  surveyId: number;
  title: string;
}

export interface SentimentCount {
  positive: number;
  neutral: number;
  negative: number;
}

export interface SurveyStatistics {
  surveyId: number;
  totalSubmissions: number;
  totalStudents: number;
  studentsAnswered: number;
  participation?: number; // Porcentaje de estudiantes activos que respondieron
  averageScore?: number;
  sentiment?: SentimentCount;
  questionsSummary: {
    questionId: number;
    questionText: string;
    questionType: string;
    totalAnswers: number;
    optionsCount?: { [optionText: string]: number };
    openAnswers?: string[];
    average?: number;
    sentiment?: SentimentCount;
  }[];
}

export interface StudentDashboard {
  student: StudentSummary;
  answeredSurveys: {
    surveyId: number;
    surveyTitle: string;
    submittedAt: Date;
    details: {
      questionId: number;
      questionText: string;
      answer: string;
    }[];
  }[];
  pendingSurveys: {
    surveyId: number;
    title: string;
    closeDate?: Date;
  }[];
}

export type GroupByDimension = "academicGroup" | "classroom" | "career" | "semester";

export interface GroupAnalyticsFilters {
  groupBy?: GroupByDimension;
  surveyId?: number;
  academicGroup?: string;
  classroom?: string;
  career?: string;
  semester?: number;
}

export interface GroupAnalyticsStudent {
  id: number;
  name: string;
  email: string;
  career: string | null;
  semester: number | null;
  academicGroup: string | null;
  classroom: string | null;
  answeredCount: number;
  pendingCount: number;
}

export interface GroupAnalyticsSurveyBreakdown {
  surveyId: number;
  title: string;
  closeDate?: Date | null;
  responsesCount: number;
  pendingStudents: number;
  participationRate: number;
}

export interface GroupAnalyticsBucket {
  key: string;
  label: string;
  studentCount: number;
  respondedStudents: number;
  totalResponses: number;
  pendingCount: number;
  participationRate: number;
  surveys: GroupAnalyticsSurveyBreakdown[];
  students: GroupAnalyticsStudent[];
}

export interface GroupAnalyticsReport {
  groupBy: GroupByDimension;
  availableFilters: {
    academicGroups: string[];
    classrooms: string[];
    careers: string[];
    semesters: number[];
    surveys: { surveyId: number; title: string; status: number }[];
  };
  summary: {
    totalStudents: number;
    activeGroups: number;
    totalResponses: number;
    avgParticipation: number;
  };
  groups: GroupAnalyticsBucket[];
}

export interface SurveyResponsePort {
  saveResponse(response: SurveyResponse): Promise<number>;
  hasUserResponded(surveyId: number, userId: number): Promise<boolean>;
  getRespondedSurveyIds(userId: number): Promise<number[]>;
  countResponsesBySurvey(): Promise<Record<number, number>>;
  countResponsesForSurvey(surveyId: number): Promise<number>;
  getActiveStudentById(userId: number): Promise<StudentSummary | null>;
  getActiveStudentsForAnalytics(): Promise<StudentSummary[]>;
  getActiveResponsePairs(surveyId?: number): Promise<{ surveyId: number; userId: number; submittedAt: Date }[]>;
  getResponsesByUser(userId: number): Promise<SurveyResponse[]>;
  getResponsesBySurvey(surveyId: number): Promise<SurveyResponse[]>;
  findSurveysWithActiveResponses(from: Date, to: Date): Promise<SurveyWithActiveResponses[]>;
  getSurveyStatistics(surveyId: number, filters?: StatisticsFilters): Promise<SurveyStatistics>;
}
