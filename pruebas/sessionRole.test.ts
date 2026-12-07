import test from "node:test";
import assert from "node:assert/strict";
import { UserApplication, isAdminEmail } from "../src/application/UserApplication";
import { ROLES } from "../src/domain/Role";
import { SessionUser, User } from "../src/domain/User";
import { UserPort } from "../src/domain/UserPort";
import { isEmailVerifiedForLogin } from "../src/infraestrucure/util/email-validation";

const ADMINS = ["coordinacion@uniempresarial.edu.co"];

/** Base de datos en memoria con lo mínimo que usa getOrCreateSessionUser. */
function crearPuerto(usuarios: (User & { id: number })[] = []) {
    const cambios: { id: number; datos: Partial<User> }[] = [];
    const puerto = {
        async createUser(user: Omit<User, "id">) {
            const id = usuarios.length + 1;
            usuarios.push({ ...user, id, roleId: user.roleId ?? ROLES.STUDENT });
            return id;
        },
        async updateUser(id: number, datos: Partial<User>) {
            cambios.push({ id, datos });
            const usuario = usuarios.find((u) => u.id === id);
            if (!usuario) return false;
            Object.assign(usuario, datos);
            return true;
        },
        async getSessionUserByFirebaseUid(uid: string): Promise<SessionUser | null> {
            const u = usuarios.find((x) => x.firebaseUid === uid);
            return u ? { id: u.id, email: u.email, status: u.status, roleId: u.roleId } : null;
        },
        async getUserByEmail(email: string) {
            return usuarios.find((u) => u.email === email) ?? null;
        },
    } as unknown as UserPort;
    return { puerto, usuarios, cambios };
}

test("isAdminEmail compara sin distinguir mayúsculas ni espacios", () => {
    assert.equal(isAdminEmail("Coordinacion@Uniempresarial.edu.co", ADMINS), true);
    assert.equal(isAdminEmail("  coordinacion@uniempresarial.edu.co ", ADMINS), true);
    assert.equal(isAdminEmail("estudiante@uniempresarial.edu.co", ADMINS), false);
    assert.equal(isAdminEmail("coordinacion@uniempresarial.edu.co.evil.com", ADMINS), false);
    assert.equal(isAdminEmail(undefined, ADMINS), false);
    assert.equal(isAdminEmail("coordinacion@uniempresarial.edu.co", []), false);
});

test("un correo de la lista entra como ADMIN en su primer ingreso", async () => {
    const { puerto } = crearPuerto();
    const app = new UserApplication(puerto);
    const usuario = await app.getOrCreateSessionUser(
        { uid: "uid-1", email: "coordinacion@uniempresarial.edu.co", name: "Coordinación" },
        ADMINS
    );
    assert.equal(usuario.roleId, ROLES.ADMIN);
});

test("un correo fuera de la lista entra como STUDENT", async () => {
    const { puerto } = crearPuerto();
    const app = new UserApplication(puerto);
    const usuario = await app.getOrCreateSessionUser({ uid: "uid-2", email: "estudiante@uniempresarial.edu.co" }, ADMINS);
    assert.equal(usuario.roleId, ROLES.STUDENT);
});

test("sin lista configurada todos entran como STUDENT, como antes", async () => {
    const { puerto } = crearPuerto();
    const app = new UserApplication(puerto);
    const usuario = await app.getOrCreateSessionUser({ uid: "uid-3", email: "coordinacion@uniempresarial.edu.co" });
    assert.equal(usuario.roleId, ROLES.STUDENT);
});

test("un estudiante existente que se agrega a la lista pasa a ADMIN", async () => {
    const { puerto, cambios } = crearPuerto([
        { id: 1, name: "C", email: "coordinacion@uniempresarial.edu.co", firebaseUid: "uid-4", status: 1, roleId: ROLES.STUDENT },
    ]);
    const app = new UserApplication(puerto);
    const usuario = await app.getOrCreateSessionUser({ uid: "uid-4", email: "coordinacion@uniempresarial.edu.co" }, ADMINS);
    assert.equal(usuario.roleId, ROLES.ADMIN);
    assert.deepEqual(cambios, [{ id: 1, datos: { roleId: ROLES.ADMIN } }]);
});

test("la lista nunca quita el rol de administrador asignado desde el panel", async () => {
    const { puerto, cambios } = crearPuerto([
        { id: 1, name: "D", email: "docente@uniempresarial.edu.co", firebaseUid: "uid-5", status: 1, roleId: ROLES.ADMIN },
    ]);
    const app = new UserApplication(puerto);
    const usuario = await app.getOrCreateSessionUser({ uid: "uid-5", email: "docente@uniempresarial.edu.co" }, ADMINS);
    assert.equal(usuario.roleId, ROLES.ADMIN);
    assert.equal(cambios.length, 0);
});

test("un usuario inactivo no se asciende aunque esté en la lista", async () => {
    const { puerto, cambios } = crearPuerto([
        { id: 1, name: "C", email: "coordinacion@uniempresarial.edu.co", firebaseUid: "uid-6", status: 0, roleId: ROLES.STUDENT },
    ]);
    const app = new UserApplication(puerto);
    const usuario = await app.getOrCreateSessionUser({ uid: "uid-6", email: "coordinacion@uniempresarial.edu.co" }, ADMINS);
    assert.equal(usuario.roleId, ROLES.STUDENT);
    assert.equal(cambios.length, 0);
});

test("el ingreso con Microsoft se acepta aunque Firebase no marque el correo como verificado", () => {
    assert.equal(isEmailVerifiedForLogin({ email_verified: false, firebase: { sign_in_provider: "microsoft.com" } }), true);
    assert.equal(isEmailVerifiedForLogin({ firebase: { sign_in_provider: "microsoft.com" } }), true);
});

test("con correo y contraseña se sigue exigiendo el correo verificado", () => {
    assert.equal(isEmailVerifiedForLogin({ email_verified: false, firebase: { sign_in_provider: "password" } }), false);
    assert.equal(isEmailVerifiedForLogin({ email_verified: true, firebase: { sign_in_provider: "password" } }), true);
    assert.equal(isEmailVerifiedForLogin({ email_verified: false }), false);
    assert.equal(isEmailVerifiedForLogin({ email_verified: false, firebase: { sign_in_provider: "google.com" } }), false);
});
