import { z } from "zod";
import { ruta, parametros, ErrorApi } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { huecosDe } from "@/servidor/citas";
import { fechaDia, id } from "@/dominio/esquemas";
import { diasEntre } from "@/dominio/fechas";

const esquema = z.object({ profesionalId: id, desde: fechaDia, hasta: fechaDia, sedeId: id.optional() });

/** Huecos libres de un profesional en un periodo de como máximo 31 días. */
export const GET = ruta(async (req) => {
  await exigir(req, { roles: ["paciente", "administracion"] });
  const p = parametros(req, esquema);
  if (p.hasta < p.desde || diasEntre(p.desde, p.hasta).length > 31) {
    throw new ErrorApi("DATOS_NO_VALIDOS", "El periodo debe ser de 1 a 31 días.");
  }
  const { huecos } = await huecosDe(p.profesionalId, p.desde, p.hasta, p.sedeId);
  return { huecos };
});
