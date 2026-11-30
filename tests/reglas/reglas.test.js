/**
 * Batería de pruebas de permisos contra el emulador (Sprints 3 y 6).
 * Cada permiso crítico se prueba por sus dos caras: lo permitido y lo denegado.
 *
 *   npm run test:reglas      (arranca el emulador, ejecuta y lo para)
 *
 * [IMPRESCINDIBLE] marca las pruebas que bloquean una publicación si fallan.
 */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { Timestamp, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, getDocs, query, where } from "firebase/firestore";

let entorno;

const FUTURO = Timestamp.fromMillis(Date.now() + 365 * 86_400_000);
const PASADO = Timestamp.fromMillis(Date.now() - 86_400_000);

/** Token de prueba: correo verificado y, si se pide, segundo factor superado. */
const token = (rol, segundoFactor = true) => ({
  rol,
  email_verified: true,
  auth_time: 1_700_000_000,
  ...(segundoFactor ? { mfaAt: 1_700_000_100 } : {}),
});

const como = (uid, rol, segundoFactor = true) => entorno.authenticatedContext(uid, token(rol, segundoFactor)).firestore();
const anonimo = () => entorno.unauthenticatedContext().firestore();

beforeAll(async () => {
  entorno = await initializeTestEnvironment({
    projectId: "educa360-dev", // el mismo que usa el emulador (singleProjectMode)
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
  });
});

afterAll(async () => {
  await entorno?.cleanup();
});

beforeEach(async () => {
  await entorno.clearFirestore();
  await entorno.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "usuarios/u-maria"), { rol: "paciente", activo: true, pacienteId: "pac-maria" });
    await setDoc(doc(db, "usuarios/u-jose"), { rol: "paciente", activo: true, pacienteId: "pac-jose" });
    await setDoc(doc(db, "usuarios/u-sistema"), { rol: "admin_sistema", activo: true });
    await setDoc(doc(db, "usuarios/u-sistema-baja"), { rol: "admin_sistema", activo: false });
    await setDoc(doc(db, "pacientes/pac-maria"), { uid: "u-maria", nombre: "María" });
    await setDoc(doc(db, "pacientes/pac-jose"), { uid: "u-jose", nombre: "José" });
    await setDoc(doc(db, "relaciones/prof-laura_pac-maria"), { profesionalId: "prof-laura", pacienteId: "pac-maria", hasta: FUTURO });
    await setDoc(doc(db, "relaciones/prof-fer_pac-maria"), { profesionalId: "prof-fer", pacienteId: "pac-maria", hasta: FUTURO });
    await setDoc(doc(db, "relaciones/prof-viejo_pac-maria"), { profesionalId: "prof-viejo", pacienteId: "pac-maria", hasta: PASADO });
    await setDoc(doc(db, "actos/firmado"), { pacienteId: "pac-maria", profesionalId: "prof-laura", estado: "firmado" });
    await setDoc(doc(db, "actos/borrador"), { pacienteId: "pac-maria", profesionalId: "prof-laura", estado: "borrador" });
    await setDoc(doc(db, "actos/de-jose"), { pacienteId: "pac-jose", profesionalId: "prof-laura", estado: "firmado" });
    await setDoc(doc(db, "solicitudes/publicada"), { pacienteId: "pac-maria", profesionalId: "prof-laura", publicadoEn: PASADO });
    await setDoc(doc(db, "solicitudes/sin-publicar"), { pacienteId: "pac-maria", profesionalId: "prof-laura", publicadoEn: null });
    await setDoc(doc(db, "citas/c1"), { pacienteId: "pac-maria", pacienteUid: "u-maria", profesionalId: "prof-laura" });
    await setDoc(doc(db, "auditoria/a1"), { accion: "lectura_expediente", pacienteId: "pac-maria" });
    await setDoc(doc(db, "casos/caso1"), { pacienteId: "pac-maria", tutorId: "prof-laura" });
    await setDoc(doc(db, "asignaciones/as1"), { casoId: "caso1", alumnoUid: "u-alumno", tutorUid: "prof-laura" });
    await setDoc(doc(db, "contenidos/c-borrador"), { slug: "x" });
    await setDoc(doc(db, "contenidos_publicados/x"), { titulo: "X" });
    await setDoc(doc(db, "profesionales/prof-laura"), { nombre: "Laura" });
    await setDoc(doc(db, "profesionales_internos/prof-laura"), { numeroColegiado: "1" });
    await setDoc(doc(db, "notificaciones/n1"), { uid: "u-maria", titulo: "Hola", leida: false });
    await setDoc(doc(db, "segundo_factor/prof-laura"), { secreto: "X" });
    await setDoc(doc(db, "limites/abc"), { n: 1 });
    await setDoc(doc(db, "conversaciones/prof-laura_pac-maria"), { profesionalId: "prof-laura", pacienteUid: "u-maria" });
    await setDoc(doc(db, "conversaciones/prof-laura_pac-maria/mensajes/m1"), { texto: "Hola" });
  });
});

describe("Paciente: solo lo suyo", () => {
  it("[IMPRESCINDIBLE] lee su ficha / no lee la de otro paciente", async () => {
    await assertSucceeds(getDoc(doc(como("u-maria", "paciente"), "pacientes/pac-maria")));
    await assertFails(getDoc(doc(como("u-maria", "paciente"), "pacientes/pac-jose")));
  });
  it("[IMPRESCINDIBLE] lee su acto firmado / no lee su borrador ni actos ajenos", async () => {
    await assertSucceeds(getDoc(doc(como("u-maria", "paciente"), "actos/firmado")));
    await assertFails(getDoc(doc(como("u-maria", "paciente"), "actos/borrador")));
    await assertFails(getDoc(doc(como("u-maria", "paciente"), "actos/de-jose")));
  });
  it("[IMPRESCINDIBLE] ve un resultado publicado / no uno sin publicar", async () => {
    await assertSucceeds(getDoc(doc(como("u-maria", "paciente"), "solicitudes/publicada")));
    await assertFails(getDoc(doc(como("u-maria", "paciente"), "solicitudes/sin-publicar")));
  });
  it("lee su cita / no la de otra persona", async () => {
    await assertSucceeds(getDoc(doc(como("u-maria", "paciente"), "citas/c1")));
    await assertFails(getDoc(doc(como("u-jose", "paciente"), "citas/c1")));
  });
  it("[IMPRESCINDIBLE] no puede crear citas ni tocar su ficha directamente (solo vía servidor)", async () => {
    await assertFails(addDoc(collection(como("u-maria", "paciente"), "citas"), { pacienteId: "pac-maria" }));
    await assertFails(updateDoc(doc(como("u-maria", "paciente"), "pacientes/pac-maria"), { nombre: "Otra" }));
  });
});

describe("Profesional: relación asistencial y segundo factor", () => {
  it("[IMPRESCINDIBLE] con relación vigente lee el expediente / sin relación no", async () => {
    await assertSucceeds(getDoc(doc(como("prof-laura", "profesional"), "actos/firmado")));
    await assertSucceeds(getDoc(doc(como("prof-laura", "profesional"), "pacientes/pac-maria")));
    await assertFails(getDoc(doc(como("prof-laura", "profesional"), "pacientes/pac-jose")));
    await assertFails(getDoc(doc(como("prof-otro", "profesional"), "actos/firmado")));
  });
  it("[IMPRESCINDIBLE] con la relación caducada, ya no", async () => {
    await assertFails(getDoc(doc(como("prof-viejo", "profesional"), "actos/firmado")));
  });
  it("[IMPRESCINDIBLE] sin segundo factor no lee nada clínico", async () => {
    await assertFails(getDoc(doc(como("prof-laura", "profesional", false), "actos/firmado")));
  });
  it("ve sus borradores / no los borradores de otro profesional", async () => {
    await assertSucceeds(getDoc(doc(como("prof-laura", "profesional"), "actos/borrador")));
    await assertFails(getDoc(doc(como("prof-fer", "profesional"), "actos/borrador")));
  });
  it("[IMPRESCINDIBLE] no puede modificar un acto firmado, ni siquiera siendo el autor", async () => {
    await assertFails(updateDoc(doc(como("prof-laura", "profesional"), "actos/firmado"), { valoracion: "cambiada" }));
    await assertFails(deleteDoc(doc(como("prof-laura", "profesional"), "actos/firmado")));
  });
});

describe("Administración: organización sin contenido clínico", () => {
  it("[IMPRESCINDIBLE] lee datos de contacto y citas / no lee actos ni pruebas", async () => {
    await assertSucceeds(getDoc(doc(como("u-admin", "administracion"), "pacientes/pac-maria")));
    await assertSucceeds(getDoc(doc(como("u-admin", "administracion"), "citas/c1")));
    await assertFails(getDoc(doc(como("u-admin", "administracion"), "actos/firmado")));
    await assertFails(getDoc(doc(como("u-admin", "administracion"), "solicitudes/publicada")));
  });
  it("lee la ficha interna del profesional / un paciente no", async () => {
    await assertSucceeds(getDoc(doc(como("u-admin", "administracion"), "profesionales_internos/prof-laura")));
    await assertFails(getDoc(doc(como("u-maria", "paciente"), "profesionales_internos/prof-laura")));
  });
});

describe("Administrador del sistema: solo auditoría", () => {
  it("[IMPRESCINDIBLE] lee la auditoría / no lee pacientes, citas ni actos", async () => {
    await assertSucceeds(getDoc(doc(como("u-sistema", "admin_sistema"), "auditoria/a1")));
    await assertFails(getDoc(doc(como("u-sistema", "admin_sistema"), "pacientes/pac-maria")));
    await assertFails(getDoc(doc(como("u-sistema", "admin_sistema"), "citas/c1")));
    await assertFails(getDoc(doc(como("u-sistema", "admin_sistema"), "actos/firmado")));
  });
  it("una cuenta desactivada ya no lee la auditoría", async () => {
    await assertFails(getDoc(doc(como("u-sistema-baja", "admin_sistema"), "auditoria/a1")));
  });
  it("[IMPRESCINDIBLE] nadie crea, modifica ni borra la auditoría desde fuera del servidor", async () => {
    await assertFails(addDoc(collection(como("u-sistema", "admin_sistema"), "auditoria"), { accion: "falsa" }));
    await assertFails(updateDoc(doc(como("u-sistema", "admin_sistema"), "auditoria/a1"), { accion: "otra" }));
    await assertFails(deleteDoc(doc(como("u-sistema", "admin_sistema"), "auditoria/a1")));
    await assertFails(deleteDoc(doc(como("prof-laura", "profesional"), "auditoria/a1")));
  });
});

describe("Alumno en prácticas: nunca el original", () => {
  it("[IMPRESCINDIBLE] ve su asignación / no lee el caso, el paciente ni el acto originales", async () => {
    await assertSucceeds(getDoc(doc(como("u-alumno", "alumno"), "asignaciones/as1")));
    await assertFails(getDoc(doc(como("u-alumno", "alumno"), "casos/caso1")));
    await assertFails(getDoc(doc(como("u-alumno", "alumno"), "pacientes/pac-maria")));
    await assertFails(getDoc(doc(como("u-alumno", "alumno"), "actos/firmado")));
  });
  it("no ve asignaciones de otros alumnos", async () => {
    await assertFails(getDoc(doc(como("u-alumno2", "alumno"), "asignaciones/as1")));
  });
});

describe("Editor y portal público", () => {
  it("el editor lee contenidos / no lee datos de usuarios", async () => {
    await assertSucceeds(getDoc(doc(como("u-editor", "editor"), "contenidos/c-borrador")));
    await assertFails(getDoc(doc(como("u-editor", "editor"), "pacientes/pac-maria")));
    await assertFails(getDoc(doc(como("u-editor", "editor"), "citas/c1")));
  });
  it("cualquiera lee lo publicado / nadie sin sesión lee borradores", async () => {
    await assertSucceeds(getDoc(doc(anonimo(), "contenidos_publicados/x")));
    await assertSucceeds(getDoc(doc(anonimo(), "profesionales/prof-laura")));
    await assertFails(getDoc(doc(anonimo(), "contenidos/c-borrador")));
    await assertFails(getDoc(doc(anonimo(), "pacientes/pac-maria")));
  });
});

describe("Cuentas, roles y secretos", () => {
  it("[IMPRESCINDIBLE] nadie se cambia el rol desde el navegador", async () => {
    await assertFails(updateDoc(doc(como("u-maria", "paciente"), "usuarios/u-maria"), { rol: "administracion" }));
    await assertFails(setDoc(doc(como("u-nuevo", "paciente"), "usuarios/u-nuevo"), { rol: "admin_sistema" }));
  });
  it("cada uno lee su perfil / no el de otros", async () => {
    await assertSucceeds(getDoc(doc(como("u-maria", "paciente"), "usuarios/u-maria")));
    await assertFails(getDoc(doc(como("u-maria", "paciente"), "usuarios/u-jose")));
  });
  it("[IMPRESCINDIBLE] el secreto del segundo factor no lo lee nadie", async () => {
    await assertFails(getDoc(doc(como("prof-laura", "profesional"), "segundo_factor/prof-laura")));
  });
  it("los contadores de intentos no se leen ni se tocan desde el navegador", async () => {
    await assertFails(getDoc(doc(como("u-sistema", "admin_sistema"), "limites/abc")));
    await assertFails(setDoc(doc(como("u-maria", "paciente"), "limites/abc"), { n: 0 }));
  });
  it("sin correo verificado no se lee ni el propio perfil", async () => {
    const db = entorno.authenticatedContext("u-maria", { rol: "paciente", email_verified: false }).firestore();
    await assertFails(getDoc(doc(db, "usuarios/u-maria")));
  });
});

describe("Notificaciones y mensajes", () => {
  it("se marca como leída / no se puede cambiar su texto ni leer la de otro", async () => {
    await assertSucceeds(updateDoc(doc(como("u-maria", "paciente"), "notificaciones/n1"), { leida: true }));
    await assertFails(updateDoc(doc(como("u-maria", "paciente"), "notificaciones/n1"), { titulo: "Cambiada" }));
    await assertFails(getDoc(doc(como("u-jose", "paciente"), "notificaciones/n1")));
  });
  it("la consulta de notificaciones propias está permitida", async () => {
    await assertSucceeds(getDocs(query(collection(como("u-maria", "paciente"), "notificaciones"), where("uid", "==", "u-maria"))));
  });
  it("los mensajes solo los leen las dos partes", async () => {
    await assertSucceeds(getDoc(doc(como("u-maria", "paciente"), "conversaciones/prof-laura_pac-maria/mensajes/m1")));
    await assertSucceeds(getDoc(doc(como("prof-laura", "profesional"), "conversaciones/prof-laura_pac-maria/mensajes/m1")));
    await assertFails(getDoc(doc(como("u-jose", "paciente"), "conversaciones/prof-laura_pac-maria/mensajes/m1")));
    await assertFails(
      addDoc(collection(como("u-maria", "paciente"), "conversaciones/prof-laura_pac-maria/mensajes"), { texto: "directo" }),
    );
  });
});
