import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, prohibido, ErrorApi } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { auditar } from "@/servidor/auditoria";
import { notificar } from "@/servidor/notificaciones";
import { esquemaAsignacion } from "@/dominio/esquemas";

/**
 * Asignación de un caso a un alumno (Sprint 10). Sin fecha de fin no hay
 * asignación: el acceso del alumnado no existe por defecto y siempre caduca.
 */
export const POST = ruta(async (req) => {
  const s = await exigir(req, { roles: ["profesional"] });
  if (!s.esTutor) throw prohibido("Solo los profesionales tutores asignan casos.");
  const d = await cuerpo(req, esquemaAsignacion);

  const caso = await db.collection("casos").doc(d.casoId).get();
  if (!caso.exists || caso.get("tutorId") !== s.uid) throw new ErrorApi("DATOS_NO_VALIDOS", "Ese caso no es tuyo.");
  const alumno = await db.collection("usuarios").doc(d.alumnoUid).get();
  if (!alumno.exists || alumno.get("rol") !== "alumno" || alumno.get("activo") === false) {
    throw new ErrorApi("DATOS_NO_VALIDOS", "Esa persona no es un alumno en prácticas activo.");
  }
  const hasta = new Date(d.hasta);
  if (hasta.getTime() <= Date.now())
    throw new ErrorApi("DATOS_NO_VALIDOS", "La fecha de fin tiene que ser futura.", { hasta: "Debe ser una fecha futura." });
  const maximo = Date.now() + 120 * 86_400_000;
  if (hasta.getTime() > maximo) throw new ErrorApi("DATOS_NO_VALIDOS", "Como máximo 120 días.", { hasta: "Como máximo 120 días." });

  const ref = await db.collection("asignaciones").add({
    casoId: d.casoId,
    alumnoUid: d.alumnoUid,
    tutorUid: s.uid,
    alcance: d.alcance,
    desde: Timestamp.now(),
    hasta: Timestamp.fromDate(hasta),
    revocada: false,
  });
  await auditar(s, { accion: "asignacion_creada", recurso: "asignacion", recursoId: ref.id, pacienteId: caso.get("pacienteId") });
  await notificar(d.alumnoUid, "Tienes un caso nuevo", "Tu tutor te ha asignado un caso formativo.", `/alumno/casos/${ref.id}`);
  return { id: ref.id };
});
