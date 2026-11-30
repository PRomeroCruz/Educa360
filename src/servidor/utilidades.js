import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { db } from "./firebase";

/** Convierte recursivamente Timestamps de Firestore a ISO para enviarlos al navegador. */
export function serializar(valor) {
  if (valor instanceof Timestamp) return valor.toDate().toISOString();
  if (valor instanceof Date) return valor.toISOString();
  if (Array.isArray(valor)) return valor.map((v) => serializar(v));
  if (valor && typeof valor === "object") {
    const salida = {};
    for (const [k, v] of Object.entries(valor)) salida[k] = serializar(v);
    return salida;
  }
  return valor;
}

export function doc(snap) {
  return serializar({ id: snap.id, ...snap.data() });
}

export const ahora = () => Timestamp.now();
export const ts = (iso) => Timestamp.fromDate(typeof iso === "string" ? new Date(iso) : iso);

/** Lee varios documentos por ID de una vez (evita N lecturas sueltas). */
export async function leerVarios(coleccion, ids) {
  const unicos = [...new Set([...ids].filter(Boolean))];
  const mapa = new Map();
  if (!unicos.length) return mapa;
  const refs = unicos.map((i) => db.collection(coleccion).doc(i));
  const snaps = await db.getAll(...refs);
  for (const s of snaps) if (s.exists) mapa.set(s.id, doc(s));
  return mapa;
}

export const nombreCompleto = (p) => (p ? [p.titulo, p.nombre, p.apellidos].filter(Boolean).join(" ") : "—");

/** Cursor de paginación opaco a partir del último documento. */
export const codificarCursor = (id) => Buffer.from(id).toString("base64url");
export const decodificarCursor = (c) => (c ? Buffer.from(c, "base64url").toString() : null);
