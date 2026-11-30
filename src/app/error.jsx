"use client";

import { useEffect } from "react";

/** Error inesperado de una pantalla: nunca se queda en blanco (Sprint 12). */
export default function ErrorGlobal({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main id="contenido" className="flex min-h-dvh items-center justify-center px-5">
      <div role="alert" className="max-w-sm text-center">
        <h1 className="text-xl font-semibold">Algo no ha ido bien</h1>
        <p className="mt-2 text-sm text-tenue">Ha ocurrido un error inesperado al mostrar esta pantalla. Puedes intentarlo de nuevo.</p>
        <button
          onClick={reset}
          className="mt-6 inline-flex h-10 items-center rounded-xl border border-borde bg-superficie px-4 text-sm font-semibold hover:bg-superficie-2"
        >
          Reintentar
        </button>
      </div>
    </main>
  );
}
