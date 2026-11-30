import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { db } from "./firebase";
import { ErrorApi, noEncontrado, prohibido } from "./errores";
import { catalogo, nombres } from "./catalogo";
import { datosRelacion } from "./clinico";
import { auditar } from "./auditoria";
import { notificar } from "./notificaciones";
import { enviarCorreo, plantillas } from "./correo";
import { doc, leerVarios, nombreCompleto, ts } from "./utilidades";
import { calcularHuecos, idCerrojo } from "@/dominio/huecos";
import { diaLocal, fechaLocal, formatoFechaHora, sumarDias } from "@/dominio/fechas";

/** Horas mínimas de antelación para que el paciente cancele o mueva por su cuenta. */
export const ANTELACION_PACIENTE_H = 24;

/**
 * Huecos de un profesional en un periodo. Solo lee los documentos de ese periodo
 * (Sprint 7: medir lecturas y no recorrer citas de un año entero).
 */
export async function huecosDe(profesionalId, desde, hasta, sedeId) {
  const inicio = fechaLocal(desde, "00:00");
  const fin = fechaLocal(sumarDias(hasta, 1), "00:00");
  const [agendas, bloqueos, citas] = await Promise.all([
    db.collection("agendas").where("profesionalId", "==", profesionalId).where("activa", "==", true).get(),
    db.collection("bloqueos").where("hasta", ">=", desde).get(),
    db
      .collection("citas")
      .where("profesionalId", "==", profesionalId)
      .where("inicio", ">=", Timestamp.fromDate(inicio))
      .where("inicio", "<", Timestamp.fromDate(fin))
      .get(),
  ]);
  const lecturas = agendas.size + bloqueos.size + citas.size;
  const huecos = calcularHuecos({
    agendas: agendas.docs.map((d) => doc(d)),
    bloqueos: bloqueos.docs.map((d) => doc(d)).filter((b) => b.desde <= hasta),
    citas: citas.docs
      .map((d) => doc(d))
      .filter((c) => c.estado !== "cancelada")
      .map((c) => ({ inicio: c.inicio, fin: c.fin })),
    profesionalId,
    desde,
    hasta,
    sedeId,
  });
  if (process.env.NODE_ENV !== "production") {
    console.info(`[huecos] ${profesionalId} ${desde}→${hasta}: ${huecos.length} huecos, ${lecturas} lecturas`);
  }
  return { huecos, lecturas };
}

async function validarHueco(profesionalId, sedeId, inicioISO) {
  const dia = diaLocal(new Date(inicioISO));
  const { huecos } = await huecosDe(profesionalId, dia, dia, sedeId);
  const hueco = huecos.find((h) => h.inicio === new Date(inicioISO).toISOString() && h.sedeId === sedeId);
  if (!hueco) throw new ErrorApi("HUECO_OCUPADO", "Ese hueco ya no está disponible. Elige otro de la lista actualizada.");
  return hueco;
}

const ACTIVAS = ["pendiente", "confirmada"];
const MAX_CITAS_ACTIVAS_PACIENTE = 6;

/**
 * Reglas de la agenda del propio paciente (además de que el hueco esté libre):
 * - no puede tener dos citas que se solapen, aunque sean con profesionales distintos;
 * - no puede tener dos citas de la misma especialidad el mismo día;
 * - si la pide él mismo, como mucho 6 citas activas a la vez (evita acaparar huecos).
 * @param {string} [excluirId] la propia cita, al moverla
 */
async function comprobarAgendaPaciente(s, pacienteId, hueco, especialidadId, excluirId) {
  const dia = diaLocal(new Date(hueco.inicio));
  const [delDia, futuras] = await Promise.all([
    db
      .collection("citas")
      .where("pacienteId", "==", pacienteId)
      .where("inicio", ">=", ts(fechaLocal(dia, "00:00")))
      .where("inicio", "<", ts(fechaLocal(sumarDias(dia, 1), "00:00")))
      .get(),
    s.rol === "paciente" && !excluirId
      ? db.collection("citas").where("pacienteId", "==", pacienteId).where("inicio", ">=", Timestamp.now()).get()
      : null,
  ]);
  const ini = new Date(hueco.inicio).getTime();
  const fin = new Date(hueco.fin).getTime();
  for (const d of delDia.docs) {
    if (d.id === excluirId || !ACTIVAS.includes(d.get("estado"))) continue;
    if (d.get("inicio").toMillis() < fin && d.get("fin").toMillis() > ini) {
      throw new ErrorApi("CONFLICTO", "El paciente ya tiene otra cita a esa hora. Elige otro hueco.");
    }
    if (d.get("especialidadId") === especialidadId) {
      throw new ErrorApi("CONFLICTO", "El paciente ya tiene una cita de esta especialidad ese día. Elige otro día.");
    }
  }
  if (futuras && futuras.docs.filter((d) => ACTIVAS.includes(d.get("estado"))).length >= MAX_CITAS_ACTIVAS_PACIENTE) {
    throw new ErrorApi(
      "CONFLICTO",
      `Ya tienes ${MAX_CITAS_ACTIVAS_PACIENTE} citas pendientes. Cancela alguna que no necesites o llama a la clínica.`,
    );
  }
}

/**
 * Reserva (Sprint 7). Comprobar y reservar ocurre en UNA transacción del servidor:
 * el documento `huecos/{profesional_inicio}` actúa de cerrojo, así que si dos
 * personas pulsan a la vez, solo una lo consigue y la otra recibe un aviso claro.
 */
export async function reservar(s, d) {
  const pacienteId = s.rol === "paciente" ? s.pacienteId : d.pacienteId;
  if (!pacienteId) throw new ErrorApi("DATOS_NO_VALIDOS", "Indica el paciente.");
  if (s.rol === "paciente" && d.pacienteId && d.pacienteId !== s.pacienteId) throw prohibido();

  const c = await catalogo();
  const servicio = c.servicios.find((x) => x.id === d.servicioId && x.activo);
  const prof = c.profesionales.find((x) => x.id === d.profesionalId && x.activo);
  const sede = c.sedes.find((x) => x.id === d.sedeId && x.activa);
  if (!servicio || !prof || !sede) throw new ErrorApi("DATOS_NO_VALIDOS", "El servicio, el profesional o la sede no están disponibles.");
  if (!prof.especialidadIds.includes(servicio.especialidadId)) {
    throw new ErrorApi("DATOS_NO_VALIDOS", "Ese profesional no presta este servicio.");
  }

  const paciente = await db.collection("pacientes").doc(pacienteId).get();
  if (!paciente.exists || paciente.get("estado") === "inactivo")
    throw new ErrorApi("DATOS_NO_VALIDOS", "La ficha del paciente no está activa.");

  const hueco = await validarHueco(d.profesionalId, d.sedeId, d.inicio);
  await comprobarAgendaPaciente(s, pacienteId, hueco, servicio.especialidadId);
  const cerrojo = db.collection("huecos").doc(idCerrojo(d.profesionalId, hueco.inicio));
  const refCita = db.collection("citas").doc();
  const relacion = datosRelacion(d.profesionalId, pacienteId, new Date(hueco.fin));
  const estado = s.rol === "administracion" ? "confirmada" : "pendiente";

  await db.runTransaction(async (tx) => {
    const [ocupado, rel] = await Promise.all([tx.get(cerrojo), tx.get(relacion.ref)]);
    if (ocupado.exists) throw new ErrorApi("HUECO_OCUPADO", "Alguien acaba de reservar ese hueco. Elige otro de la lista actualizada.");
    tx.create(cerrojo, { citaId: refCita.id, profesionalId: d.profesionalId, inicio: ts(hueco.inicio) });
    tx.set(refCita, {
      pacienteId,
      pacienteUid: paciente.get("uid") ?? null,
      profesionalId: d.profesionalId,
      sedeId: d.sedeId,
      servicioId: d.servicioId,
      especialidadId: servicio.especialidadId,
      inicio: ts(hueco.inicio),
      fin: ts(hueco.fin),
      estado,
      motivo: d.motivo,
      creadaPor: s.uid,
      creadoEn: Timestamp.now(),
    });
    // La relación asistencial nace (o se amplía) con la cita.
    const hastaActual = rel.get("hasta");
    if (!rel.exists) tx.set(relacion.ref, { ...relacion.datos, desde: Timestamp.now() });
    else if (!hastaActual || hastaActual.toMillis() < relacion.datos.hasta.toMillis())
      tx.update(relacion.ref, { hasta: relacion.datos.hasta });
  });

  const cuando = formatoFechaHora(hueco.inicio);
  await Promise.all([
    auditar(s, { accion: "cita_creada", recurso: "cita", recursoId: refCita.id, pacienteId }),
    notificar(paciente.get("uid"), "Cita reservada", `${cuando} · ${sede.nombre}`, "/paciente/citas"),
    paciente.get("email") ? enviarCorreo({ para: paciente.get("email"), ...plantillas.citaConfirmada(cuando, sede.nombre) }) : null,
  ]);
  return { id: refCita.id, estado, inicio: hueco.inicio, fin: hueco.fin };
}

/** Cancelar, confirmar, registrar asistencia o mover una cita, según quién lo pide. */
export async function cambiarCita(s, id, a) {
  const ref = db.collection("citas").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw noEncontrado("Esa cita no existe.");
  const cita = doc(snap);

  const esSuya =
    (s.rol === "paciente" && cita.pacienteId === s.pacienteId) ||
    (s.rol === "profesional" && cita.profesionalId === s.uid) ||
    s.rol === "administracion";
  if (!esSuya) throw prohibido("No puedes modificar esta cita.");

  const activa = cita.estado === "pendiente" || cita.estado === "confirmada";
  const horasHasta = (new Date(cita.inicio).getTime() - Date.now()) / 3_600_000;
  const paciente = await db.collection("pacientes").doc(cita.pacienteId).get();
  const email = paciente.get("email");
  const n = await nombres();

  if (a.accion === "cancelar") {
    if (!activa) throw new ErrorApi("CONFLICTO", "Esta cita ya no se puede cancelar.");
    if (s.rol === "profesional") throw prohibido("Para cancelar, avisa a administración.");
    if (s.rol === "paciente" && horasHasta < ANTELACION_PACIENTE_H) {
      throw new ErrorApi("CONFLICTO", `Solo puedes cancelar con ${ANTELACION_PACIENTE_H} h de antelación. Llama a la clínica.`);
    }
    const lote = db.batch();
    lote.update(ref, { estado: "cancelada", canceladaPor: s.uid, motivoCancelacion: a.motivo ?? "", actualizadoEn: Timestamp.now() });
    lote.delete(db.collection("huecos").doc(idCerrojo(cita.profesionalId, cita.inicio)));
    await lote.commit();
    const cuando = formatoFechaHora(cita.inicio);
    await Promise.all([
      notificar(cita.pacienteUid, "Cita cancelada", cuando, "/paciente/citas"),
      email ? enviarCorreo({ para: email, ...plantillas.citaCancelada(cuando) }) : null,
    ]);
  } else if (a.accion === "confirmar") {
    if (s.rol !== "administracion") throw prohibido();
    if (cita.estado !== "pendiente") throw new ErrorApi("CONFLICTO", "Solo se confirman citas pendientes.");
    await ref.update({ estado: "confirmada", actualizadoEn: Timestamp.now() });
    await notificar(cita.pacienteUid, "Cita confirmada", formatoFechaHora(cita.inicio), "/paciente/citas");
  } else if (a.accion === "asistencia") {
    if (s.rol === "paciente") throw prohibido();
    if (new Date(cita.inicio).getTime() > Date.now())
      throw new ErrorApi("CONFLICTO", "La asistencia se registra cuando llega la hora de la cita.");
    if (!activa) throw new ErrorApi("CONFLICTO", "Esta cita ya está cerrada.");
    await ref.update({ estado: a.estado, actualizadoEn: Timestamp.now() });
  } else {
    if (!activa) throw new ErrorApi("CONFLICTO", "Esta cita ya no se puede mover.");
    if (s.rol === "profesional") throw prohibido("Para mover una cita, avisa a administración.");
    if (s.rol === "paciente" && horasHasta < ANTELACION_PACIENTE_H) {
      throw new ErrorApi("CONFLICTO", `Solo puedes cambiar la cita con ${ANTELACION_PACIENTE_H} h de antelación. Llama a la clínica.`);
    }
    const hueco = await validarHueco(cita.profesionalId, a.sedeId, a.inicio);
    await comprobarAgendaPaciente(s, cita.pacienteId, hueco, cita.especialidadId, id);
    const nuevo = db.collection("huecos").doc(idCerrojo(cita.profesionalId, hueco.inicio));
    const viejo = db.collection("huecos").doc(idCerrojo(cita.profesionalId, cita.inicio));
    await db.runTransaction(async (tx) => {
      if ((await tx.get(nuevo)).exists) throw new ErrorApi("HUECO_OCUPADO", "Ese hueco se acaba de ocupar. Elige otro.");
      tx.create(nuevo, { citaId: id, profesionalId: cita.profesionalId, inicio: ts(hueco.inicio) });
      tx.delete(viejo);
      // Al cambiar de día, el recordatorio debe volver a enviarse.
      tx.update(ref, {
        inicio: ts(hueco.inicio),
        fin: ts(hueco.fin),
        sedeId: a.sedeId,
        recordatorioEnviadoEn: null,
        actualizadoEn: Timestamp.now(),
      });
    });
    const cuando = formatoFechaHora(hueco.inicio);
    const sede = n.sede.get(a.sedeId)?.nombre ?? "la clínica";
    await Promise.all([
      notificar(cita.pacienteUid, "Tu cita ha cambiado", `${cuando} · ${sede}`, "/paciente/citas"),
      email ? enviarCorreo({ para: email, ...plantillas.citaMovida(cuando, sede) }) : null,
    ]);
  }

  await auditar(s, { accion: "cita_modificada", recurso: "cita", recursoId: id, pacienteId: cita.pacienteId, motivo: a.accion });
  return { ok: true };
}

/** Añade nombres legibles y quita lo clínico si quien pide es administración. */
export async function presentarCitas(s, citas) {
  const n = await nombres();
  const pacientes = await leerVarios(
    "pacientes",
    citas.map((c) => c.pacienteId),
  );
  return citas.map((c) => {
    const salida = {
      id: c.id,
      pacienteId: c.pacienteId,
      pacienteNombre: s.rol === "paciente" ? undefined : nombreCompleto(pacientes.get(c.pacienteId)),
      profesionalId: c.profesionalId,
      profesionalNombre: n.nombreProfesional(c.profesionalId),
      sedeId: c.sedeId,
      sedeNombre: n.sede.get(c.sedeId)?.nombre,
      servicioId: c.servicioId,
      servicioNombre: n.servicio.get(c.servicioId)?.nombre,
      inicio: c.inicio,
      fin: c.fin,
      estado: c.estado,
      creadoEn: c.creadoEn,
    };
    // El motivo de consulta es clínico: no sale hacia administración (matriz de permisos).
    if (s.rol !== "administracion") salida.motivo = c.motivo;
    return salida;
  });
}
