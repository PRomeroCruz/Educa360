"use client";
import { TriangleAlert, Inbox, LoaderCircle, RefreshCw, WifiOff } from "lucide-react";
import { Boton, cx } from "./base";

/**
 * Los cuatro estados comunes (Sprint 6): cargando, vacío, error y sin conexión.
 * Siempre con un texto que diga qué pasa y, si se puede, qué hacer.
 */

export function Cargando({ texto = "Cargando…", className }) {
  return (
    <div role="status" aria-live="polite" className={cx("flex items-center justify-center gap-2 py-12 text-sm text-tenue", className)}>
      <LoaderCircle className="size-4 animate-spin" aria-hidden />
      {texto}
    </div>
  );
}

export function Esqueleto({ className }) {
  return <div aria-hidden className={cx("animate-pulse rounded-lg bg-superficie-2", className)} />;
}

export function EsqueletoTabla({ filas = 5 }) {
  return (
    <div role="status" aria-label="Cargando" className="space-y-2 p-5">
      {Array.from({ length: filas }).map((_, i) => (
        <Esqueleto key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

export function Vacio({ titulo, texto, accion, icono, compacto }) {
  return (
    <div className={cx("flex flex-col items-center justify-center text-center", compacto ? "py-8" : "py-14")}>
      <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-borde bg-superficie-2 text-tenue">
        {icono ?? <Inbox className="size-5" aria-hidden />}
      </div>
      <p className="text-sm font-semibold text-texto">{titulo}</p>
      {texto && <p className="mt-1 max-w-sm text-xs leading-relaxed text-tenue">{texto}</p>}
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  );
}

export function EstadoError({ error, reintentar }) {
  const sinConexion = error?.codigo === "SIN_CONEXION";
  return (
    <div role="alert" className="flex flex-col items-center justify-center py-12 text-center">
      <div
        className={cx(
          "mb-3 flex size-11 items-center justify-center rounded-xl border",
          sinConexion
            ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300"
            : "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300",
        )}
      >
        {sinConexion ? <WifiOff className="size-5" aria-hidden /> : <TriangleAlert className="size-5" aria-hidden />}
      </div>
      <p className="text-sm font-semibold text-texto">{sinConexion ? "Sin conexión" : "No se ha podido cargar"}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-tenue">{error?.message ?? "Ha ocurrido un error inesperado."}</p>
      {reintentar && (
        <Boton variante="secundario" tamano="sm" className="mt-4" icono={<RefreshCw className="size-3.5" />} onClick={reintentar}>
          Reintentar
        </Boton>
      )}
    </div>
  );
}

/** Pinta el estado que toque: cargando, error, vacío o el contenido. */
export function ConEstados({ cargando, error, datos, reintentar, vacio, esqueleto, children }) {
  if (error) return <EstadoError error={error} reintentar={reintentar} />;
  if (cargando && datos === undefined) return <>{esqueleto ?? <Cargando />}</>;
  if (datos === undefined) return null;
  if (vacio && vacio.cuando(datos)) return <Vacio titulo={vacio.titulo} texto={vacio.texto} accion={vacio.accion} />;
  return <>{children(datos)}</>;
}
