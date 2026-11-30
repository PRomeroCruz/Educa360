import { ruta } from "@/servidor/errores";
import { catalogo } from "@/servidor/catalogo";
import { exigir } from "@/servidor/sesion";

/**
 * Catálogo público: sedes, especialidades, servicios y la parte PÚBLICA de los
 * profesionales (Sprint 7). Con ?todo=1, administración recibe también lo inactivo.
 */
export const GET = ruta(async (req) => {
  const todo = new URL(req.url).searchParams.get("todo") === "1";
  if (todo) await exigir(req, { roles: ["administracion"] });
  const c = await catalogo();
  if (todo) return c;
  return {
    sedes: c.sedes.filter((x) => x.activa),
    especialidades: c.especialidades.filter((x) => x.activa),
    servicios: c.servicios.filter((x) => x.activo),
    profesionales: c.profesionales.filter((x) => x.activo),
  };
});
