import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, ErrorApi } from "@/servidor/errores";
import { exigir, exigirPaciente } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { exigirRelacionParaMensaje } from "@/servidor/mensajes";
import { idRelacion } from "@/servidor/clinico";
import { nombres } from "@/servidor/catalogo";
import { notificar } from "@/servidor/notificaciones";
import { enviarCorreo, plantillas } from "@/servidor/correo";
import { doc, leerVarios, nombreCompleto } from "@/servidor/utilidades";
import { esquemaNuevaConversacion } from "@/dominio/esquemas";
import type { Paciente } from "@/dominio/tipos";

interface ConvDoc {
  id: string;
  profesionalId: string;
  pacienteId: string;
  pacienteUid: string | null;
  estado: "abierta" | "cerrada";
  ultimoMensajeEn: string | null;
  ultimoMensaje: string;
  noLeidosPaciente: number;
  noLeidosProfesional: number;
}

/** Conversaciones del usuario y, para el paciente, a quién puede escribir. */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["paciente", "profesional"] });
  const campo = s.rol === "paciente" ? "pacienteId" : "profesionalId";
  const valor = s.rol === "paciente" ? exigirPaciente(s) : s.uid;
  const [snap, n, rel] = await Promise.all([
    db.collection("conversaciones").where(campo, "==", valor).get(),
    nombres(),
    db.collection("relaciones").where(campo, "==", valor).get(),
  ]);
  const convs = snap.docs.map((d) => doc<ConvDoc>(d));
  const pacientes = await leerVarios<Paciente>("pacientes", convs.map((c) => c.pacienteId));

  const vigentes = rel.docs.filter((r) => {
    const h = r.get("hasta") as Timestamp | null;
    return !h || h.toMillis() > Date.now();
  });
  const contactos =
    s.rol === "paciente"
      ? vigentes.map((r) => ({ id: r.get("profesionalId") as string, nombre: n.nombreProfesional(r.get("profesionalId")) }))
      : [];

  return {
    conversaciones: convs
      .map((c) => ({
        id: c.id,
        profesionalId: c.profesionalId,
        profesionalNombre: n.nombreProfesional(c.profesionalId),
        pacienteId: c.pacienteId,
        pacienteNombre: s.rol === "profesional" ? nombreCompleto(pacientes.get(c.pacienteId)) : undefined,
        estado: c.estado,
        ultimoMensajeEn: c.ultimoMensajeEn,
        ultimoMensaje: c.ultimoMensaje,
        noLeidos: s.rol === "paciente" ? c.noLeidosPaciente : c.noLeidosProfesional,
      }))
      .sort((a, b) => (b.ultimoMensajeEn ?? "").localeCompare(a.ultimoMensajeEn ?? "")),
    contactos,
  };
});

/** Abre (o reabre) la conversación con el primer mensaje. */
export const POST = ruta(async (req) => {
  const s = await exigir(req, { roles: ["paciente", "profesional"] });
  const d = await cuerpo(req, esquemaNuevaConversacion);
  const pacienteId = s.rol === "paciente" ? exigirPaciente(s) : d.pacienteId;
  const profesionalId = s.rol === "profesional" ? s.uid : d.profesionalId;
  if (!pacienteId || !profesionalId) throw new ErrorApi("DATOS_NO_VALIDOS", "Indica con quién quieres hablar.");
  await exigirRelacionParaMensaje(profesionalId, pacienteId);

  const paciente = await db.collection("pacientes").doc(pacienteId).get();
  const id = idRelacion(profesionalId, pacienteId);
  const ref = db.collection("conversaciones").doc(id);
  const ahora = Timestamp.now();
  const otro = s.rol === "paciente" ? "noLeidosProfesional" : "noLeidosPaciente";

  await db.runTransaction(async (tx) => {
    const actual = await tx.get(ref);
    tx.set(
      ref,
      {
        profesionalId,
        pacienteId,
        pacienteUid: paciente.get("uid") ?? null,
        estado: "abierta",
        ultimoMensajeEn: ahora,
        ultimoMensaje: d.texto.slice(0, 120),
        noLeidosPaciente: actual.get("noLeidosPaciente") ?? 0,
        noLeidosProfesional: actual.get("noLeidosProfesional") ?? 0,
        [otro]: (actual.get(otro) ?? 0) + 1,
      },
      { merge: true },
    );
    tx.create(ref.collection("mensajes").doc(), { autorUid: s.uid, autorRol: s.rol, texto: d.texto, creadoEn: ahora });
  });

  const destinatarioUid = s.rol === "paciente" ? profesionalId : (paciente.get("uid") as string | null);
  await notificar(destinatarioUid, "Mensaje nuevo", `${s.nombre} te ha escrito.`, `/mensajes?c=${id}`);
  if (s.rol === "profesional" && paciente.get("email")) await enviarCorreo({ para: paciente.get("email"), ...plantillas.mensajeNuevo() });
  return { id };
});
