import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, ErrorApi } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { exigirAccesoClinico } from "@/servidor/clinico";
import { auditar } from "@/servidor/auditoria";
import { nombres } from "@/servidor/catalogo";
import { doc, leerVarios, nombreCompleto } from "@/servidor/utilidades";
import { esquemaSolicitud } from "@/dominio/esquemas";

/**
 * Solicitudes de prueba (Sprint 8).
 * - Profesional: las suyas, con todo el contenido.
 * - Administración: todas, pero SOLO el estado (organiza el flujo sin ver el contenido).
 */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["profesional", "administracion"] });
  let q = db.collection("solicitudes").orderBy("creadoEn", "desc").limit(300);
  if (s.rol === "profesional") q = db.collection("solicitudes").where("profesionalId", "==", s.uid).orderBy("creadoEn", "desc").limit(300);
  const lista = (await q.get()).docs.map((d) => doc(d));
  const [n, pacientes] = await Promise.all([
    nombres(),
    leerVarios(
      "pacientes",
      lista.map((x) => x.pacienteId),
    ),
  ]);

  return {
    solicitudes: lista.map((x) => {
      const base = {
        id: x.id,
        pacienteId: x.pacienteId,
        pacienteNombre: nombreCompleto(pacientes.get(x.pacienteId)),
        profesionalId: x.profesionalId,
        profesionalNombre: n.nombreProfesional(x.profesionalId),
        actoId: x.actoId,
        estado: x.estado,
        publicadoEn: x.publicadoEn ?? null,
        creadoEn: x.creadoEn,
        actualizadoEn: x.actualizadoEn,
      };
      return s.rol === "administracion"
        ? base
        : {
            ...base,
            tipo: x.tipo,
            indicaciones: x.indicaciones,
            resultado: x.resultado,
            informe: x.informe,
            informeFirmadoEn: x.informeFirmadoEn,
          };
    }),
  };
});

/** El profesional pide una prueba desde un acto clínico. */
export const POST = ruta(async (req) => {
  const s = await exigir(req, { roles: ["profesional"] });
  const d = await cuerpo(req, esquemaSolicitud);
  const acto = await db.collection("actos").doc(d.actoId).get();
  if (!acto.exists || acto.get("profesionalId") !== s.uid) throw new ErrorApi("DATOS_NO_VALIDOS", "El acto no es tuyo o no existe.");
  const pacienteId = acto.get("pacienteId");
  await exigirAccesoClinico(s, pacienteId);
  const ahora = Timestamp.now();
  const ref = await db.collection("solicitudes").add({
    pacienteId,
    profesionalId: s.uid,
    actoId: d.actoId,
    tipo: d.tipo,
    indicaciones: d.indicaciones,
    estado: "solicitada",
    resultado: null,
    informe: null,
    informeFirmadoEn: null,
    publicadoEn: null,
    creadoEn: ahora,
    actualizadoEn: ahora,
  });
  await auditar(s, { accion: "solicitud_creada", recurso: "solicitud", recursoId: ref.id, pacienteId });
  return { id: ref.id };
});
