"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Boton, cx } from "./base";

/**
 * Diálogo modal accesible: atrapa el foco, se cierra con Escape y devuelve el foco
 * al elemento que lo abrió (Sprint 12: recorridos solo con teclado).
 */
export function Dialogo({ abierto, cerrar, titulo, descripcion, children, pie, ancho = "md" }) {
  const panel = useRef(null);
  const idTitulo = useId();
  const previo = useRef(null);

  useEffect(() => {
    if (!abierto) return;
    previo.current = document.activeElement;
    const enfocables = () =>
      panel.current
        ? Array.from(
            panel.current.querySelectorAll(
              'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
            ),
          )
        : [];
    const t = setTimeout(() => (enfocables()[1] ?? enfocables()[0])?.focus(), 10);
    const tecla = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cerrar();
      }
      if (e.key === "Tab") {
        const lista = enfocables();
        if (!lista.length) return;
        const primero = lista[0];
        const ultimo = lista[lista.length - 1];
        if (e.shiftKey && document.activeElement === primero) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault();
          primero.focus();
        }
      }
    };
    document.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = "";
      previo.current?.focus?.();
    };
  }, [abierto, cerrar]);

  if (!abierto || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] animate-aparecer" onClick={cerrar} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className={cx(
          "relative w-full max-h-[92vh] overflow-hidden rounded-t-2xl sm:rounded-2xl border border-borde bg-superficie shadow-2xl animate-aparecer flex flex-col",
          { sm: "sm:max-w-sm", md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" }[ancho],
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-borde px-5 py-4">
          <div>
            <h2 id={idTitulo} className="text-base font-semibold text-texto">
              {titulo}
            </h2>
            {descripcion && <p className="mt-0.5 text-xs text-tenue">{descripcion}</p>}
          </div>
          <Boton variante="fantasma" tamano="sm" onClick={cerrar} aria-label="Cerrar" className="-mr-2 !px-2">
            <X className="size-4" />
          </Boton>
        </header>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {pie && <footer className="flex flex-wrap justify-end gap-2 border-t border-borde bg-superficie-2/50 px-5 py-3">{pie}</footer>}
      </div>
    </div>,
    document.body,
  );
}

/** Confirmación con texto claro de lo que va a pasar. */
export function Confirmar({ abierto, cerrar, titulo, texto, textoBoton, peligro, cargando, alConfirmar, children }) {
  return (
    <Dialogo
      abierto={abierto}
      cerrar={cerrar}
      titulo={titulo}
      ancho="sm"
      pie={
        <>
          <Boton variante="secundario" onClick={cerrar}>
            Volver
          </Boton>
          <Boton variante={peligro ? "peligro" : "primario"} cargando={cargando} onClick={alConfirmar}>
            {textoBoton}
          </Boton>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-suave">{texto}</p>
      {children}
    </Dialogo>
  );
}
