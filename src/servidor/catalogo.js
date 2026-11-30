import "server-only";
import { db } from "./firebase";
import { doc } from "./utilidades";

let cache = null;

/**
 * Catálogo completo (incluye lo inactivo). Cambia poco: se guarda 30 s en memoria
 * para no leer las mismas colecciones en cada petición.
 */
export async function catalogo(forzar = false) {
  if (!forzar && cache && cache.hasta > Date.now()) return cache.valor;
  const [s, e, sv, p] = await Promise.all([
    db.collection("sedes").get(),
    db.collection("especialidades").get(),
    db.collection("servicios").get(),
    db.collection("profesionales").get(),
  ]);
  const valor = {
    sedes: s.docs.map((d) => doc(d)).sort((a, b) => a.nombre.localeCompare(b.nombre)),
    especialidades: e.docs.map((d) => doc(d)).sort((a, b) => a.nombre.localeCompare(b.nombre)),
    servicios: sv.docs.map((d) => doc(d)).sort((a, b) => a.nombre.localeCompare(b.nombre)),
    profesionales: p.docs.map((d) => doc(d)).sort((a, b) => a.apellidos.localeCompare(b.apellidos)),
  };
  cache = { valor, hasta: Date.now() + 30_000 };
  return valor;
}

export function invalidarCatalogo() {
  cache = null;
}

export async function nombres() {
  const c = await catalogo();
  const porId = (l) => new Map(l.map((x) => [x.id, x]));
  return {
    sede: porId(c.sedes),
    servicio: porId(c.servicios),
    especialidad: porId(c.especialidades),
    profesional: porId(c.profesionales),
    nombreProfesional: (id) => {
      const p = c.profesionales.find((x) => x.id === id);
      return p ? `${p.titulo} ${p.nombre} ${p.apellidos}` : "Profesional";
    },
  };
}
