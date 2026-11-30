import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { db } from "./firebase";
import { nombres } from "./catalogo";
import { notificar } from "./notificaciones";
import { enviarCorreo, plantillas } from "./correo";
import { leerVarios, ts } from "./utilidades";
import { diaLocal, fechaLocal, formatoFechaHora, sumarDias } from "@/dominio/fechas";

/**
 * Recordatorio de las citas de mañana (hora de Madrid), por correo y dentro de
 * la app. Sin datos clínicos: solo fecha, hora y sede.
 * Cada cita se marca con `recordatorioEnviadoEn`, así que ejecutarlo dos veces
 * el mismo día no repite avisos.
 * @param {Date} [hoy]
 */
export async function enviarRecordatorios(hoy = new Date()) {
  const manana = sumarDias(diaLocal(hoy), 1);
  const desde = fechaLocal(manana, "00:00");
  const hasta = fechaLocal(sumarDias(manana, 1), "00:00");

  const snap = await db
    .collection("citas")
    .where("estado", "in", ["pendiente", "confirmada"])
    .where("inicio", ">=", ts(desde))
    .where("inicio", "<", ts(hasta))
    .get();

  const pendientes = snap.docs.filter((d) => !d.get("recordatorioEnviadoEn"));
  if (!pendientes.length) return { dia: manana, citas: snap.size, enviados: 0 };

  const [n, pacientes] = await Promise.all([
    nombres(),
    leerVarios(
      "pacientes",
      pendientes.map((d) => d.get("pacienteId")),
    ),
  ]);

  let enviados = 0;
  for (const d of pendientes) {
    const c = d.data();
    const cuando = formatoFechaHora(c.inicio.toDate());
    const sede = n.sede.get(c.sedeId)?.nombre ?? "la clínica";
    const email = pacientes.get(c.pacienteId)?.email;
    await Promise.all([
      notificar(c.pacienteUid, "Recordatorio de cita", `Mañana: ${cuando} · ${sede}`, "/paciente/citas"),
      email ? enviarCorreo({ para: email, ...plantillas.recordatorioCita(cuando, sede) }) : null,
    ]);
    await d.ref.update({ recordatorioEnviadoEn: Timestamp.now() });
    enviados++;
  }
  return { dia: manana, citas: snap.size, enviados };
}
