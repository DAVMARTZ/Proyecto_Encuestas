import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { RoleEntity } from "./RoleEntity";

@Entity('users')
export class User {
    @PrimaryGeneratedColumn('increment', { name: 'user_id' })
    userId!: number;

    @Column({ name: 'name', type: 'varchar', length: 150 })
    name!: string;

    @Column({ name: 'email', type: 'varchar', length: 255, unique: true })
    email!: string;

    @Column({ name: 'firebase_uid', type: 'varchar', length: 128, unique: true, nullable: true })
    firebaseUid?: string;

    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
    createdAt!: Date;

    @Column({ name: 'status_user', type: 'smallint', default: 1 })
    status!: number;

    @Column({ name: 'role_id', type: 'int' })
    roleId!: number;

    @Column({ name: 'photo_data', type: 'bytea', nullable: true })
    photoData?: Buffer;

    @Column({ name: 'photo_mime_type', type: 'varchar', length: 50, nullable: true })
    photoMimeType?: string;

    @Column({ name: 'bio', type: 'varchar', length: 300, nullable: true })
    bio?: string | null;

    @Column({ name: 'career', type: 'varchar', length: 120, nullable: true })
    career?: string | null;

    @Column({ name: 'semester', type: 'smallint', nullable: true })
    semester?: number | null;

    @Column({ name: 'student_code', type: 'varchar', length: 30, nullable: true })
    studentCode?: string | null;

    @Column({ name: 'phone', type: 'varchar', length: 20, nullable: true })
    phone?: string | null;

    @Column({ name: 'academic_group', type: 'varchar', length: 60, nullable: true })
    academicGroup?: string | null;

    @Column({ name: 'classroom', type: 'varchar', length: 60, nullable: true })
    classroom?: string | null;

    @ManyToOne(() => RoleEntity, (role: RoleEntity) => role.users)
    @JoinColumn({ name: 'role_id' })
    role!: RoleEntity;
}