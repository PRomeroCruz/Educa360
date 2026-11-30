import { z } from "zod";
import { Timestamp } from "firebase-admin/firestore";
import { ruta, parametros } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc } from "@/servidor/utilidades";
import { fechaDia } from "@/dominio/esquemas";
import { fechaLocal, sumarDias } from "@/dominio/fechas";

const POR_PAGINA = 25;

const esquema = z.object({
  desde: fechaDia.optional(),
  hasta: fechaDia.optional(),
  accion: z.string().max(40).optional(),
  texto: z.string().trim().max(80).optional(),
  soloExcepcionales: z.enum(["1"]).optional(),
  soloDenegados: z.enum(["1"]).optional(),
  despues: z.string().max(128).optional(),
});

/**
 * Consulta del registro de auditoría (Sprint 9), solo para el administrador del sistema.
 * - Sin texto: paginación con cursor, 25 lecturas por página; el total se calcula con
 *   count() (1 lectura por cada 1.000 registros).
 * - Con texto (persona o expediente): se revisan como máximo los 500 registros más
 *   recientes que cumplen los demás filtros.
 * El registro nunca contiene contenido clínico.
 */
export const GET = ruta(async (req) => {
  await exigir(req, { roles: ["admin_sistema"] });
  const f = parametros(req, esquema);

  let q = db.collection("auditoria");
  if (f.desde) q = q.where("fecha", ">=", Timestamp.fromDate(fechaLocal(f.desde, "00:00")));
  if (f.hasta) q = q.where("fecha", "<", Timestamp.fromDate(fechaLocal(sumarDias(f.hasta, 1), "00:00")));
  if (f.accion) q = q.where("accion", "==", f.accion);
  if (f.soloExcepcionales) q = q.where("excepcional", "==", true);
  if (f.soloDenegados) q = q.where("resultado", "==", "denegado");
  q = q.orderBy("fecha", "desc");

  if (f.texto) {
    const t = f.texto.toLowerCase();
    const snap = await q.limit(500).get();
    const registros = snap.docs
      .map((d) => doc(d))
      .filter(
        (r) =>
          r.actorNombre?.toLowerCase().includes(t) || r.pacienteId?.toLowerCase().includes(t) || r.recursoId?.toLowerCase().includes(t),
      );
    return {
      registros: registros.slice(0, 100),
      total: registros.length,
      siguiente: null,
      lecturas: snap.size,
      limiteAlcanzado: snap.size === 500,
    };
  }

  let pagina = q;
  if (f.despues) {
    const ultimo = await db.collection("auditoria").doc(f.despues).get();
    if (ultimo.exists) pagina = pagina.startAfter(ultimo);
  }
  const [snap, total] = await Promise.all([pagina.limit(POR_PAGINA + 1).get(), q.count().get()]);
  const registros = snap.docs.slice(0, POR_PAGINA).map((d) => doc(d));
  return {
    registros,
    total: total.data().count,
    siguiente: snap.docs.length > POR_PAGINA ? registros[registros.length - 1].id : null,
    lecturas: snap.size + Math.ceil(total.data().count / 1000),
    limiteAlcanzado: false,
  };
});
