"use client";

import { createContext, useCallback, useContext, useState } from "react";
import Link from "next/link";
import { CircleCheck, ChevronLeft, CircleX } from "lucide-react";
import { cx } from "./base";

/** Cabecera de cada página: título, subtítulo y acciones a la derecha. */
export function EncabezadoPagina({ titulo, subtitulo, acciones, volver }) {
  return (
    <div className="mb-6 animate-entrar">
      {volver && (
        <Link href={volver.href} className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-tenue hover:text-texto">
          <ChevronLeft className="size-3.5" aria-hidden />
          {volver.texto}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-texto sm:text-2xl">{titulo}</h1>
          {subtitulo && <p className="mt-1 text-sm text-tenue">{subtitulo}</p>}
        </div>
        {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
      </div>
    </div>
  );
}

const ContextoToast = createContext(() => {});

export function ProveedorToast({ children }) {
  const [lista, setLista] = useState([]);
  const avisar = useCallback((texto, tipo = "exito") => {
    const id = Date.now() + Math.random();
    setLista((l) => [...l, { id, texto, tipo }]);
    setTimeout(() => setLista((l) => l.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <ContextoToast.Provider value={avisar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(92vw,380px)] flex-col gap-2">
        {lista.map((t) => (
          <div
            key={t.id}
            role={t.tipo === "error" ? "alert" : "status"}
            className={cx(
              "pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-superficie px-4 py-3 text-sm shadow-xl animate-entrar",
              t.tipo === "error" ? "border-rose-200 dark:border-rose-900" : "border-borde",
            )}
          >
            {t.tipo === "error" ? (
              <CircleX className="mt-0.5 size-4 shrink-0 text-rose-600" aria-hidden />
            ) : (
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
            )}
            <span className="text-texto">{t.texto}</span>
          </div>
        ))}
      </div>
    </ContextoToast.Provider>
  );
}

export const useAvisar = () => useContext(ContextoToast);
