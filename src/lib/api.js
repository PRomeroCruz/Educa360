"use client";

import { auth } from "./firebase";

/**
 * Capa común de acceso a datos (Sprint 4): las pantallas nunca consultan la base
 * de datos de forma directa; llaman a funciones con nombre propio que pasan por aquí.
 */

export class ErrorCliente extends Error {
  codigo;
  estado;
  campos;
  constructor(codigo, mensaje, estado, campos) {
    super(mensaje);
    this.codigo = codigo;
    this.estado = estado;
    this.campos = campos;
  }
}

let manejadorSesion = null;
/** El proveedor de sesión se registra aquí para reaccionar a sesión caducada o 2FA. */
export function alPerderSesion(fn) {
  manejadorSesion = fn;
}

export async function api(ruta, metodo = "GET", datos) {
  const usuario = auth.currentUser;
  const cabeceras = {};
  if (usuario) cabeceras.Authorization = `Bearer ${await usuario.getIdToken()}`;
  if (datos !== undefined) cabeceras["Content-Type"] = "application/json";

  let respuesta;
  try {
    respuesta = await fetch(ruta, {
      method: metodo,
      headers: cabeceras,
      body: datos !== undefined ? JSON.stringify(datos) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ErrorCliente("SIN_CONEXION", "No hay conexión con el servidor. Comprueba tu conexión e inténtalo de nuevo.", 0);
  }

  const json = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const e = json.error;
    const codigo = e?.codigo ?? "ERROR_INTERNO";
    if (["SESION_CADUCADA", "NO_AUTENTICADO", "SEGUNDO_FACTOR"].includes(codigo)) manejadorSesion?.(codigo);
    throw new ErrorCliente(codigo, e?.mensaje ?? "No se ha podido completar la operación.", respuesta.status, e?.campos);
  }
  return json;
}

export const qs = (p) => {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== null && v !== "") u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : "";
};
