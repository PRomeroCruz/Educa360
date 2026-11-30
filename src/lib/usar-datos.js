"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorCliente } from "./api";

/**
 * Caché en memoria compartida por todas las pantallas (stale-while-revalidate):
 * al volver a una pantalla se pinta al instante lo último que se cargó y, por
 * detrás, se pide la versión nueva. Con `frescura` no se vuelve a pedir mientras
 * el dato sea reciente (p. ej. el catálogo, que cambia poco).
 * Se vacía al cerrar sesión para que nadie vea datos de la persona anterior.
 */
const cache = new Map();
const enCurso = new Map();

/** Olvida una clave (p. ej. el catálogo tras editarlo) para que se pida de nuevo. */
export function invalidarDatos(clave) {
  cache.delete(clave);
}

export function vaciarCacheDatos() {
  cache.clear();
  enCurso.clear();
}

export function useDatos(clave, cargar, opciones = {}) {
  const guardado = clave ? cache.get(clave) : undefined;
  const [datos, setDatosInterno] = useState(guardado?.datos);
  const [cargando, setCargando] = useState(clave !== null && !guardado);
  const [error, setError] = useState(null);
  const cargarRef = useRef(cargar);
  cargarRef.current = cargar;
  const turno = useRef(0);
  const frescura = opciones.frescura ?? 0;

  const pedir = useCallback(
    async (forzar) => {
      if (clave === null) return;
      const previo = cache.get(clave);
      if (previo) setDatosInterno(previo.datos);
      if (!forzar && previo && Date.now() - previo.en < frescura) {
        setCargando(false);
        return;
      }
      const mio = ++turno.current;
      setCargando(true);
      setError(null);
      try {
        // Si otra pantalla ya está pidiendo lo mismo, se reutiliza la petición.
        let promesa = enCurso.get(clave);
        if (!promesa || forzar) {
          promesa = cargarRef.current();
          enCurso.set(clave, promesa);
        }
        const r = await promesa;
        cache.set(clave, { datos: r, en: Date.now() });
        if (mio === turno.current) setDatosInterno(r);
      } catch (e) {
        if (mio === turno.current)
          setError(e instanceof ErrorCliente ? e : new ErrorCliente("ERROR_INTERNO", "Ha ocurrido un error inesperado.", 0));
      } finally {
        enCurso.delete(clave);
        if (mio === turno.current) setCargando(false);
      }
    },
    [clave, frescura],
  );

  useEffect(() => {
    void pedir(false);
  }, [pedir]);

  const recargar = useCallback(() => pedir(true), [pedir]);

  return {
    datos,
    cargando,
    error,
    recargar,
    setDatos: (fn) =>
      setDatosInterno((p) => {
        const n = fn(p);
        if (clave && n !== undefined) cache.set(clave, { datos: n, en: Date.now() });
        return n;
      }),
  };
}

/** Ejecuta una acción con estado "enviando" y error. */
export function useAccion(accion) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const accionRef = useRef(accion);
  accionRef.current = accion;
  const ejecutar = useCallback(async (...args) => {
    setEnviando(true);
    setError(null);
    try {
      return await accionRef.current(...args);
    } catch (e) {
      setError(e instanceof ErrorCliente ? e : new ErrorCliente("ERROR_INTERNO", "Ha ocurrido un error inesperado.", 0));
      return undefined;
    } finally {
      setEnviando(false);
    }
  }, []);
  return { ejecutar, enviando, error, setError };
}

/** Devuelve el valor con retraso: para no pedir al servidor en cada tecla. */
export function useRetardado(valor, ms = 300) {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}
