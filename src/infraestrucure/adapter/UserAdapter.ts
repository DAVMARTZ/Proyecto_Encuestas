import { Repository } from "typeorm";
import type { StudentSummary, UserPort } from "../../domain/UserPort";
import type { SessionUser, User as UserDomain } from "../../domain/User";
import { ROLES } from "../../domain/Role";
import { User as UserEntity } from "../entities/User";
import { RoleEntity } from "../entities/RoleEntity";
import { AppDataSource } from "../config/data-base";
import { compressImageAsync, decompressImageAsync } from "../util/imageCompressor";

export class UserAdapter implements UserPort {
  private userRepository: Repository<UserEntity>;
  private roleRepository: Repository<RoleEntity>;

  constructor() {
    this.userRepository = AppDataSource.getRepository(UserEntity);
    this.roleRepository = AppDataSource.getRepository(RoleEntity);
  }

  private async toDomain(user: UserEntity, includeAvatar: boolean = true): Promise<UserDomain> {
    return {
      id: user.userId,
      name: user.name,
      email: user.email,
      avatarBase64: includeAvatar
        ? await decompressImageAsync(user.photoData, user.photoMimeType)
        : undefined,
      bio: user.bio ?? null,
      career: user.career ?? null,
      semester: user.semester ?? null,
      studentCode: user.studentCode ?? null,
      phone: user.phone ?? null,
      academicGroup: user.academicGroup ?? null,
      classroom: user.classroom ?? null,
      createdAt: user.createdAt,
      status: user.status,
      roleId: user.roleId,
    };
  }

  private async toEntity(user: Omit<UserDomain, "id">): Promise<UserEntity> {
    const userEntity = new UserEntity();
    userEntity.name = user.name;
    userEntity.email = user.email.toLowerCase().trim();
    userEntity.firebaseUid = user.firebaseUid;

    // Foto de perfil del usuario: se valida magic bytes, se comprime con gzip async y se guarda como binario
    if (user.avatarBase64) {
      const { compressedBuffer, mimeType } = await compressImageAsync(user.avatarBase64);
      userEntity.photoData = compressedBuffer;
      userEntity.photoMimeType = mimeType;
    }

    userEntity.status = Number(user.status);

    if (user.roleId) {
      userEntity.roleId = user.roleId;
    } else {
      // Todo registro nuevo es STUDENT; nunca se asigna otro rol por defecto
      const studentRole = await this.roleRepository.findOne({ where: { name: 'STUDENT', status: 1 } });
      if (!studentRole) {
        throw new Error("No existe el rol STUDENT activo en el sistema");
      }
      userEntity.roleId = studentRole.roleId;
    }

    return userEntity;
  }

  async createUser(user: Omit<UserDomain, "id">): Promise<number> {
    const newUser = await this.toEntity(user);
    const savedUser = await this.userRepository.save(newUser);
    return savedUser.userId;
  }

  async updateUser(id: number, user: Partial<UserDomain>): Promise<boolean> {
    const existingUser = await this.userRepository.findOne({
      where: { userId: id },
    });
    if (!existingUser) return false;

    if (user.name !== undefined) existingUser.name = user.name;
    if (user.bio !== undefined) existingUser.bio = user.bio ? user.bio : null;
    if (user.career !== undefined) existingUser.career = user.career ? user.career : null;
    if (user.semester !== undefined) existingUser.semester = user.semester ?? null;
    if (user.studentCode !== undefined) existingUser.studentCode = user.studentCode ? user.studentCode : null;
    if (user.phone !== undefined) existingUser.phone = user.phone ? user.phone : null;
    if (user.academicGroup !== undefined) existingUser.academicGroup = user.academicGroup ? user.academicGroup : null;
    if (user.classroom !== undefined) existingUser.classroom = user.classroom ? user.classroom : null;
    
    // Actualizar foto de perfil comprimida de forma asíncrona
    if (user.avatarBase64 !== undefined) {
      if (user.avatarBase64) {
        const { compressedBuffer, mimeType } = await compressImageAsync(user.avatarBase64);
        existingUser.photoData = compressedBuffer;
        existingUser.photoMimeType = mimeType;
      } else {
        existingUser.photoData = undefined;
        existingUser.photoMimeType = undefined;
      }
    }

    if (user.status !== undefined) existingUser.status = Number(user.status);
    if (user.roleId !== undefined) existingUser.roleId = user.roleId;

    await this.userRepository.save(existingUser);
    return true;
  }

  /**
   * Baja lógica del usuario (status_user = 0) sin borrado físico
   */
  async deleteUser(id: number): Promise<boolean> {
    return this.deactivateUser(id);
  }

  async deactivateUser(id: number): Promise<boolean> {
    const existingUser = await this.userRepository.findOne({
      where: { userId: id },
    });
    if (!existingUser) return false;
    
    existingUser.status = 0;
    await this.userRepository.save(existingUser);
    return true;
  }

  async activateUser(id: number): Promise<boolean> {
    const existingUser = await this.userRepository.findOne({
      where: { userId: id },
    });
    if (!existingUser) return false;
    
    existingUser.status = 1;
    await this.userRepository.save(existingUser);
    return true;
  }

  async getUserById(id: number): Promise<UserDomain | null> {
    const user = await this.userRepository.findOne({
      where: { userId: id },
    });
    return user ? await this.toDomain(user, true) : null;
  }

  async getUserByEmail(email: string): Promise<UserDomain | null> {
    const user = await this.userRepository.findOne({
      where: { email: email.toLowerCase().trim() },
    });
    return user ? await this.toDomain(user, true) : null;
  }

  /**
   * Consulta liviana (sin foto) que se ejecuta en cada petición autenticada
   */
  async getSessionUserByFirebaseUid(firebaseUid: string): Promise<SessionUser | null> {
    const user = await this.userRepository.findOne({
      where: { firebaseUid },
      select: { userId: true, email: true, status: true, roleId: true },
    });
    return user ? { id: user.userId, email: user.email, status: user.status, roleId: user.roleId } : null;
  }

  async getAllUsers(includeInactive: boolean = false): Promise<UserDomain[]> {
    const whereClause = includeInactive ? {} : { status: 1 };
    // Excluir photoData en listados masivos para evitar descompresiones y payloads de decenas de MB
    const users = await this.userRepository.find({
      where: whereClause,
      select: {
        userId: true,
        name: true,
        email: true,
        bio: true,
        career: true,
        semester: true,
        studentCode: true,
        phone: true,
        academicGroup: true,
        classroom: true,
        createdAt: true,
        status: true,
        roleId: true,
      },
      order: { userId: 'ASC' },
    });
    return Promise.all(users.map((u) => this.toDomain(u, false)));
  }

  async getActiveStudents(): Promise<StudentSummary[]> {
    const students = await this.userRepository.find({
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
      order: { name: 'ASC', userId: 'ASC' },
    });

    return students.map(({ userId, name, email, career, semester, academicGroup, classroom }) => ({
      id: userId,
      name,
      email,
      career: career ?? null,
      semester: semester ?? null,
      academicGroup: academicGroup ?? null,
      classroom: classroom ?? null,
    }));
  }
}
