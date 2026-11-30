import { z } from "zod";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, ErrorApi, prohibido } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { conversacionDe, exigirRelacionParaMensaje } from "@/servidor/mensajes";
import { notificar } from "@/servidor/notificaciones";
import { enviarCorreo, plantillas } from "@/servidor/correo";
import { doc } from "@/servidor/utilidades";
import { esquemaMensaje } from "@/dominio/esquemas";
import type { Mensaje } from "@/dominio/tipos";

/** Mensajes de una conversación; al leerlos se marcan como leídos para ese lado. */
export const GET = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["paciente", "profesional"] });
  const { id } = await params;
  const { ref, snap, lado } = await conversacionDe(s, id);
  const mensajes = await ref.collection("mensajes").orderBy("creadoEn").limit(500).get();
  await ref.update({ [lado === "paciente" ? "noLeidosPaciente" : "noLeidosProfesional"]: 0 });
  return { estado: snap.get("estado"), mensajes: mensajes.docs.map((d) => doc<Mensaje>(d)) };
});

export const POST = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["paciente", "profesional"] });
  const { id } = await params;
  const { texto } = await cuerpo(req, esquemaMensaje);
  const { ref, snap, lado } = await conversacionDe(s, id);
  if (snap.get("estado") === "cerrada") {
    if (lado === "paciente") throw new ErrorApi("CONFLICTO", "Esta conversación está cerrada. Si necesitas algo nuevo, empieza otra.");
  }
  await exigirRelacionParaMensaje(snap.get("profesionalId"), snap.get("pacienteId"));

  const ahora = Timestamp.now();
  const lote = db.batch();
  lote.create(ref.collection("mensajes").doc(), { autorUid: s.uid, autorRol: s.rol, texto, creadoEn: ahora });
  lote.update(ref, {
    estado: "abierta",
    ultimoMensajeEn: ahora,
    ultimoMensaje: texto.slice(0, 120),
    [lado === "paciente" ? "noLeidosProfesional" : "noLeidosPaciente"]: FieldValue.increment(1),
  });
  await lote.commit();

  if (lado === "paciente") {
    await notificar(snap.get("profesionalId"), "Mensaje nuevo", `${s.nombre} te ha escrito.`, `/mensajes?c=${id}`);
  } else {
    const paciente = await db.collection("pacientes").doc(snap.get("pacienteId")).get();
    await notificar(paciente.get("uid"), "Mensaje nuevo", "Tu profesional te ha respondido.", `/mensajes?c=${id}`);
    // El correo solo avisa de que hay un mensaje: nunca incluye su contenido.
    if (paciente.get("email")) await enviarCorreo({ para: paciente.get("email"), ...plantillas.mensajeNuevo() });
  }
  return { ok: true };
});

/** El profesional cierra el hilo: deja de admitir mensajes del paciente. */
export const PATCH = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["profesional"] });
  const { id } = await params;
  const { estado } = await cuerpo(req, z.object({ estado: z.enum(["abierta", "cerrada"]) }));
  const { ref, lado } = await conversacionDe(s, id);
  if (lado !== "profesional") throw prohibido();
  await ref.update({ estado });
  return { ok: true };
});
