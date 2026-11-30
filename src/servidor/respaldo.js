import { createHash, randomInt, timingSafeEqual } from "node:crypto";

/**
 * Códigos de respaldo del segundo factor: sirven una sola vez cada uno y
 * permiten entrar si se pierde el móvil.
 * Solo se guarda su hash (con el uid como sal): si alguien leyera la base de
 * datos, no podría usarlos.
 */

// Sin 0/O, 1/I/L, para que no se confundan al copiarlos a mano.
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CANTIDAD_RESPALDO = 10;

/** Formato de un código de respaldo: XXXX-XXXX (con o sin guion o espacio). */
export const PATRON_RESPALDO = /^[A-Za-z0-9]{4}[- ]?[A-Za-z0-9]{4}$/;

export const normalizarRespaldo = (codigo) => codigo.toUpperCase().replace(/[^A-Z0-9]/g, "");

export const hashRespaldo = (uid, codigo) =>
  createHash("sha256").update(`${uid}:${normalizarRespaldo(codigo)}`).digest("hex");

function codigoAlAzar() {
  let c = "";
  for (let i = 0; i < 8; i++) c += ALFABETO[randomInt(ALFABETO.length)];
  return `${c.slice(0, 4)}-${c.slice(4)}`;
}

/** Genera códigos nuevos. Devuelve los códigos (para mostrarlos una vez) y lo que se guarda. */
export function generarRespaldo(uid) {
  const codigos = new Set();
  while (codigos.size < CANTIDAD_RESPALDO) codigos.add(codigoAlAzar());
  const lista = [...codigos];
  return {
    codigos: lista,
    guardados: lista.map((c) => ({ hash: hashRespaldo(uid, c), usadoEn: null })),
  };
}

/** Posición del código en la lista guardada si existe y no se ha usado; si no, -1. */
export function buscarRespaldo(uid, codigo, guardados = []) {
  const buscado = Buffer.from(hashRespaldo(uid, codigo), "hex");
  let encontrado = -1;
  // Se recorren todos para que el tiempo de respuesta no delate la posición.
  guardados.forEach((g, i) => {
    if (!g?.hash || g.usadoEn) return;
    if (timingSafeEqual(Buffer.from(g.hash, "hex"), buscado) && encontrado < 0) encontrado = i;
  });
  return encontrado;
}

export const respaldoRestantes = (guardados = []) => guardados.filter((g) => g && !g.usadoEn).length;
