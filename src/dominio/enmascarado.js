import { edad } from "./fechas.js";

export function referenciaAnonima(pacienteId) {
  // Referencia estable que no permite volver al identificador original.
  let h = 0;
  for (const c of pacienteId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `CASO-${h.toString(36).toUpperCase().padStart(6, "0").slice(-6)}`;
}

export function enmascararPaciente(p) {
  const anio = /^\d{4}/.test(p.fechaNacimiento) ? Number(p.fechaNacimiento.slice(0, 4)) : null;
  return { referencia: referenciaAnonima(p.id), anioNacimiento: anio, edad: edad(p.fechaNacimiento) };
}

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Los textos libres pueden contener identificadores ("la paciente María López…").
 * Sustituye por [OCULTO] nombre, apellidos, documento, teléfono, correo y dirección
 * del paciente, además de cualquier DNI, teléfono o correo con forma reconocible.
 */
export function enmascararTexto(texto, p) {
  if (!texto) return texto;
  const literales = [
    p.email,
    p.documento,
    p.telefono,
    p.direccion,
    `${p.nombre} ${p.apellidos}`,
    ...p.apellidos.split(/\s+/),
    ...p.nombre.split(/\s+/),
  ]
    .map((s) => (s ?? "").trim())
    .filter((s) => s.length >= 3)
    .sort((a, b) => b.length - a.length);

  let salida = texto;
  for (const l of literales) {
    salida = salida.replace(new RegExp(`(?<![\\p{L}])${escapar(l)}(?![\\p{L}])`, "giu"), "[OCULTO]");
  }
  return salida
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[OCULTO]")
    .replace(/\b\d{8}[A-Za-z]\b/g, "[OCULTO]")
    .replace(/\b[XYZxyz]\d{7}[A-Za-z]\b/g, "[OCULTO]")
    .replace(/(\+34[\s-]?)?\b[6789]\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/g, "[OCULTO]");
}
