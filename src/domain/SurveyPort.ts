import { Survey, SurveyStatus } from "./Survey";

export type ReturnToDraftOutcome = "updated" | "not_found" | "not_published" | "has_responses";

export interface SurveyPort {
    save(survey: Survey): Promise<number>;
    findAll(includeInactive?: boolean): Promise<Survey[]>;
    findById(id: number): Promise<Survey | null>;
    findByUserId(userId: number, includeInactive?: boolean): Promise<Survey[]>;
    update(id: number, survey: Partial<Survey>): Promise<boolean>;
    updateStatus(id: number, status: SurveyStatus): Promise<boolean>;
    returnToDraftIfNoResponses(id: number): Promise<ReturnToDraftOutcome>;
    deactivate(id: number): Promise<boolean>;
    activate(id: number): Promise<boolean>;
}
