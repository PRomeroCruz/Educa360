import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { erroresPorCampo } from "@/dominio/esquemas";

const ESTADO = {
  NO_AUTENTICADO: 401,
  SESION_CADUCADA: 401,
  SEGUNDO_FACTOR: 403,
  PROHIBIDO: 403,
  SIN_RELACION: 403,
  NO_ENCONTRADO: 404,
  DATOS_NO_VALIDOS: 400,
  CONFLICTO: 409,
  HUECO_OCUPADO: 409,
  DEMASIADAS_PETICIONES: 429,
  ERROR_INTERNO: 500,
};

/** Error con un mensaje pensado para el usuario: nunca detalles técnicos (Sprint 5). */
export class ErrorApi extends Error {
  codigo;
  campos;
  constructor(codigo, mensaje, campos) {
    super(mensaje);
    this.codigo = codigo;
    this.campos = campos;
  }
}

export const prohibido = (m = "No tienes permiso para esta acción.") => new ErrorApi("PROHIBIDO", m);
export const noEncontrado = (m = "No se ha encontrado lo que buscas.") => new ErrorApi("NO_ENCONTRADO", m);
export const conflicto = (m) => new ErrorApi("CONFLICTO", m);

export function respuestaError(error) {
  if (error instanceof ErrorApi) {
    return NextResponse.json(
      { error: { codigo: error.codigo, mensaje: error.message, campos: error.campos } },
      { status: ESTADO[error.codigo] },
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          codigo: "DATOS_NO_VALIDOS",
          mensaje: "Revisa los datos marcados.",
          campos: erroresPorCampo(error),
        },
      },
      { status: 400 },
    );
  }
  // El detalle técnico va al registro del servidor, no a la pantalla.
  console.error("[api] Error no controlado:", error);
  return NextResponse.json(
    { error: { codigo: "ERROR_INTERNO", mensaje: "No se ha podido completar la operación. Inténtalo de nuevo." } },
    { status: 500 },
  );
}

/** Envuelve un manejador de ruta: errores controlados y respuestas sin caché. */
export function ruta(manejador) {
  return async (req, ctx) => {
    try {
      const datos = await manejador(req, ctx);
      if (datos instanceof NextResponse) return datos;
      return NextResponse.json(datos ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      return respuestaError(error);
    }
  };
}

/** Lee y valida el cuerpo JSON de la petición. */
export async function cuerpo(req, esquema) {
  let datos;
  try {
    datos = await req.json();
  } catch {
    throw new ErrorApi("DATOS_NO_VALIDOS", "La petición no tiene un formato válido.");
  }
  return esquema.parse(datos);
}

/** Lee y valida los parámetros de la URL. */
export function parametros(req, esquema) {
  const url = new URL(req.url);
  const obj = {};
  url.searchParams.forEach((v, k) => {
    if (v !== "") obj[k] = v;
  });
  return esquema.parse(obj);
}
