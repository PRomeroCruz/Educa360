import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { leerPaciente, relacionVigente } from "@/servidor/clinico";
import { auditar } from "@/servidor/auditoria";
import { notificar } from "@/servidor/notificaciones";
import { enviarCorreo, plantillas } from "@/servidor/correo";
import { esquemaAccesoExcepcional } from "@/dominio/esquemas";

/** Horas que dura un acceso excepcional. */
const DURACION_H = 12;

/**
 * Acceso excepcional (Sprint 8): urgencia, sustitución… Exige un motivo escrito,
 * queda marcado en la auditoría y el paciente lo ve en «Quién ha accedido».
 */
export const POST = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["profesional"] });
  const { id } = await params;
  const { motivo } = await cuerpo(req, esquemaAccesoExcepcional);
  const paciente = await leerPaciente(id);
  if (await relacionVigente(s.uid, id)) return { ok: true, innecesario: true };

  const caducaEn = Timestamp.fromMillis(Date.now() + DURACION_H * 3_600_000);
  await db.collection("accesos_excepcionales").add({
    profesionalId: s.uid,
    pacienteId: id,
    motivo,
    creadoEn: Timestamp.now(),
    caducaEn,
  });
  await auditar(s, { accion: "acceso_excepcional", recurso: "expediente", recursoId: id, pacienteId: id, excepcional: true, motivo });
  await Promise.all([
    notificar(paciente.uid, "Acceso excepcional a tu historia", "Un profesional ha accedido indicando un motivo. Puedes verlo.", "/paciente/accesos"),
    paciente.email ? enviarCorreo({ para: paciente.email, ...plantillas.accesoExcepcional() }) : null,
  ]);
  return { ok: true, caducaEn: caducaEn.toDate().toISOString() };
});
