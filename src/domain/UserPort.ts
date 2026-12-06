import { SessionUser, User } from "./User";

export interface StudentSummary {
    id: number;
    name: string;
    email: string;
    career?: string | null;
    semester?: number | null;
    academicGroup?: string | null;
    classroom?: string | null;
}

export interface UserPort {
    createUser(user: Omit<User, "id">): Promise<number>;
    updateUser(id: number, user: Partial<User>): Promise<boolean>;
    deleteUser(id: number): Promise<boolean>; // Inactivación lógica (baja lógica)
    deactivateUser(id: number): Promise<boolean>; // Inactivación lógica explícita
    activateUser(id: number): Promise<boolean>; // Reactivación
    getUserById(id: number): Promise<User | null>;
    getUserByEmail(email: string): Promise<User | null>;
    getAllUsers(includeInactive?: boolean): Promise<User[]>;
    getActiveStudents(): Promise<StudentSummary[]>;
    getSessionUserByFirebaseUid(firebaseUid: string): Promise<SessionUser | null>; // Datos mínimos para validar la sesión
}
