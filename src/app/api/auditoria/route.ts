import { z } from "zod";
import { Timestamp, type Query } from "firebase-admin/firestore";
import { ruta, parametros } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc } from "@/servidor/utilidades";
import { fechaDia } from "@/dominio/esquemas";
import { fechaLocal, sumarDias } from "@/dominio/fechas";
import type { RegistroAuditoria } from "@/dominio/tipos";

const POR_PAGINA = 25;

const esquema = z.object({
  desde: fechaDia.optional(),
  hasta: fechaDia.optional(),
  accion: z.string().max(40).optional(),
  texto: z.string().trim().max(80).optional(),
  soloExcepcionales: z.enum(["1"]).optional(),
  soloDenegados: z.enum(["1"]).optional(),
  pagina: z.coerce.number().int().min(1).max(200).default(1),
});

/**
 * Consulta del registro de auditoría (Sprint 9), solo para el administrador del sistema.
 * Filtra por fechas y tipo en Firestore y trae como máximo 1.000 registros por
 * consulta; el texto (persona o expediente) se filtra sobre ese conjunto y se pagina
 * de 25 en 25. El registro nunca contiene contenido clínico.
 */
export const GET = ruta(async (req) => {
  await exigir(req, { roles: ["admin_sistema"] });
  const f = parametros(req, esquema);

  let q: Query = db.collection("auditoria");
  if (f.desde) q = q.where("fecha", ">=", Timestamp.fromDate(fechaLocal(f.desde, "00:00")));
  if (f.hasta) q = q.where("fecha", "<", Timestamp.fromDate(fechaLocal(sumarDias(f.hasta, 1), "00:00")));
  if (f.accion) q = q.where("accion", "==", f.accion);
  if (f.soloExcepcionales) q = q.where("excepcional", "==", true);
  if (f.soloDenegados) q = q.where("resultado", "==", "denegado");
  const snap = await q.orderBy("fecha", "desc").limit(1000).get();

  let registros = snap.docs.map((d) => doc<RegistroAuditoria>(d));
  if (f.texto) {
    const t = f.texto.toLowerCase();
    registros = registros.filter(
      (r) => r.actorNombre?.toLowerCase().includes(t) || r.pacienteId?.toLowerCase().includes(t) || r.recursoId?.toLowerCase().includes(t),
    );
  }
  const total = registros.length;
  const inicio = (f.pagina - 1) * POR_PAGINA;
  return {
    registros: registros.slice(inicio, inicio + POR_PAGINA),
    total,
    pagina: f.pagina,
    paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
    lecturas: snap.size,
    limiteAlcanzado: snap.size === 1000,
  };
});
