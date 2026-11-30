import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, ErrorApi, noEncontrado, prohibido } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { exigirAccesoClinico, leerPaciente } from "@/servidor/clinico";
import { auditar } from "@/servidor/auditoria";
import { notificar } from "@/servidor/notificaciones";
import { enviarCorreo, plantillas } from "@/servidor/correo";
import { esquemaAccionSolicitud } from "@/dominio/esquemas";
import type { EstadoSolicitud } from "@/dominio/tipos";

/**
 * Transiciones válidas (Sprint 8): solicitada → en curso → con resultado → informada.
 * No se puede saltar de un estado a cualquier otro. Publicar al paciente es un
 * gesto aparte (Sprint 9: un resultado no se publica solo por existir).
 */
const SIGUIENTE: Record<string, { desde: EstadoSolicitud; hacia?: EstadoSolicitud }> = {
  en_curso: { desde: "solicitada", hacia: "en_curso" },
  resultado: { desde: "en_curso", hacia: "con_resultado" },
  informar: { desde: "con_resultado", hacia: "informada" },
  publicar: { desde: "informada" },
};

export const PATCH = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["profesional", "administracion"] });
  const { id } = await params;
  const a = await cuerpo(req, esquemaAccionSolicitud);
  const ref = db.collection("solicitudes").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw noEncontrado("Esa solicitud no existe.");
  const estado = snap.get("estado") as EstadoSolicitud;
  const pacienteId = snap.get("pacienteId") as string;

  // Administración solo mueve el flujo (marcar "en curso"); el contenido es del profesional.
  if (s.rol === "administracion" && a.accion !== "en_curso") throw prohibido("Esta acción corresponde al profesional.");
  if (s.rol === "profesional") {
    if (snap.get("profesionalId") !== s.uid) throw prohibido("Esta solicitud no es tuya.");
    await exigirAccesoClinico(s, pacienteId);
  }

  const t = SIGUIENTE[a.accion];
  if (estado !== t.desde) throw new ErrorApi("CONFLICTO", "Esa acción no es posible en el estado actual de la solicitud.");
  if (a.accion === "publicar" && snap.get("publicadoEn")) throw new ErrorApi("CONFLICTO", "Ya está publicado.");

  const ahora = Timestamp.now();
  const cambios: Record<string, unknown> = { actualizadoEn: ahora };
  if (t.hacia) cambios.estado = t.hacia;
  if (a.accion === "resultado") cambios.resultado = a.resultado;
  if (a.accion === "informar") Object.assign(cambios, { informe: a.informe, informeFirmadoEn: ahora });
  if (a.accion === "publicar") cambios.publicadoEn = ahora;
  await ref.update(cambios);

  if (a.accion === "publicar") {
    await auditar(s, { accion: "resultado_publicado", recurso: "solicitud", recursoId: id, pacienteId });
    const paciente = await leerPaciente(pacienteId);
    await Promise.all([
      notificar(paciente.uid, "Tienes un resultado nuevo", "Tu profesional ha publicado información en tu historia.", "/paciente/historia"),
      paciente.email ? enviarCorreo({ para: paciente.email, ...plantillas.resultadoDisponible() }) : null,
    ]);
  }
  return { ok: true };
});
