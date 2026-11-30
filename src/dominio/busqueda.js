/**
 * Búsqueda eficiente en Firestore sin servicios de pago: cada ficha guarda un
 * array `busqueda` con los prefijos de sus palabras (nombre, apellidos, DNI).
 * Buscar "gar" es una consulta `array-contains` que lee solo los resultados.
 */

export function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñæ\s]/g, " ")
    .trim();
}

export function palabras(texto) {
  return normalizar(texto).split(/\s+/).filter(Boolean);
}

export function clavesBusqueda(campos) {
  const claves = new Set();
  for (const p of palabras(`${campos.nombre} ${campos.apellidos}`)) {
    for (let i = 2; i <= Math.min(p.length, 15); i++) claves.add(p.slice(0, i));
  }
  const doc = normalizar(campos.documento ?? "").replace(/\s/g, "");
  for (let i = 3; i <= doc.length; i++) claves.add(doc.slice(0, i));
  return [...claves];
}

/** ¿Encajan TODAS las palabras buscadas con la ficha? (se aplica tras la consulta). */
export function encaja(campos, consulta) {
  const claves = new Set(clavesBusqueda(campos));
  return palabras(consulta).every((p) => claves.has(p.slice(0, 15)));
}
