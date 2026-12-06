import test from "node:test";
import assert from "node:assert/strict";
import { isAllowedInstitutionalEmail } from "../src/infraestrucure/util/email-validation";

test("acepta correos con dominio @uniempresarial.edu.co sin distinguir mayusculas", () => {
    assert.equal(isAllowedInstitutionalEmail("estudiante@uniempresarial.edu.co", "uniempresarial.edu.co"), true);
    assert.equal(isAllowedInstitutionalEmail("Estudiante@Uniempresarial.edu.co", "uniempresarial.edu.co"), true);
    assert.equal(isAllowedInstitutionalEmail("  admin@UNIEMPRESARIAL.EDU.CO  ", "@Uniempresarial.edu.co"), true);
});

test("rechaza dominios externos, vacios o intentos de suplantacion de dominio", () => {
    assert.equal(isAllowedInstitutionalEmail("persona@gmail.com", "uniempresarial.edu.co"), false);
    assert.equal(isAllowedInstitutionalEmail("persona@fakeuniempresarial.edu.co", "uniempresarial.edu.co"), false);
    assert.equal(isAllowedInstitutionalEmail("persona@sub.uniempresarial.edu.co", "uniempresarial.edu.co"), false);
    assert.equal(isAllowedInstitutionalEmail("@uniempresarial.edu.co", "uniempresarial.edu.co"), false);
    assert.equal(isAllowedInstitutionalEmail("", "uniempresarial.edu.co"), false);
    assert.equal(isAllowedInstitutionalEmail(undefined, "uniempresarial.edu.co"), false);
});
