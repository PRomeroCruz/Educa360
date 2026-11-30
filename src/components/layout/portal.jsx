"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LogOut, Menu, Moon, Monitor, Settings, Sun, X } from "lucide-react";
import { Avatar, cx } from "@/components/ui/base";
import { Logo } from "./marca";
import { navegacionPara } from "./navegacion";
import { usePerfil, useSesion } from "@/lib/sesion";
import { NOMBRE_ROL } from "@/dominio/roles";
import { escucharNotificaciones, marcarLeida, marcarTodasLeidas } from "@/lib/datos/notificaciones";
import { haceCuanto } from "@/dominio/fechas";
import { useTema } from "@/lib/tema";

function BarraLateral({ cerrar }) {
  const perfil = usePerfil();
  const { cerrarSesion } = useSesion();
  const ruta = usePathname();
  const nav = navegacionPara(perfil);
  const activo = (href) => ruta === href || (href !== "/panel" && ruta.startsWith(href + "/"));

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo href="/panel" />
        {cerrar && (
          <button onClick={cerrar} aria-label="Cerrar menú" className="rounded-lg p-1.5 text-tenue hover:bg-superficie-2 lg:hidden">
            <X className="size-5" />
          </button>
        )}
      </div>

      {nav.accion && (
        <div className="px-4 pb-2">
          <Link
            href={nav.accion.href}
            onClick={cerrar}
            className="flex h-9 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-marca-500 to-marca-600 text-sm font-semibold text-white shadow-sm shadow-marca-900/15 hover:from-marca-600 hover:to-marca-700"
          >
            <nav.accion.icono className="size-4" aria-hidden />
            {nav.accion.texto}
          </Link>
        </div>
      )}

      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-3 py-2">
        {nav.grupos.map((g) => (
          <div key={g.titulo} className="mb-5">
            <p className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-tenue">{g.titulo}</p>
            <ul className="space-y-0.5">
              {g.elementos.map((e) => {
                const a = activo(e.href);
                return (
                  <li key={e.href}>
                    <Link
                      href={e.href}
                      onClick={cerrar}
                      aria-current={a ? "page" : undefined}
                      className={cx(
                        "relative flex h-9 items-center gap-3 rounded-lg px-3 text-[13.5px] font-medium transition-colors",
                        a
                          ? "bg-marca-50 text-marca-700 dark:bg-marca-900/30 dark:text-marca-200"
                          : "text-suave hover:bg-superficie-2 hover:text-texto",
                      )}
                    >
                      {a && <span className="absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-marca-500" aria-hidden />}
                      <e.icono className="size-[17px] shrink-0" aria-hidden />
                      {e.texto}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-borde p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar nombre={perfil.nombre} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-texto">{perfil.nombre}</p>
            <p className="truncate text-[11px] text-tenue">{NOMBRE_ROL[perfil.rol]}</p>
          </div>
          <button
            onClick={() => void cerrarSesion()}
            className="rounded-lg p-2 text-tenue hover:bg-superficie-2 hover:text-texto"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function Campana() {
  const perfil = usePerfil();
  const [lista, setLista] = useState([]);
  const [abierto, setAbierto] = useState(false);
  const caja = useRef(null);

  useEffect(() => escucharNotificaciones(perfil.uid, setLista), [perfil.uid]);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e) => !caja.current?.contains(e.target) && setAbierto(false);
    const esc = (e) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, [abierto]);

  const sinLeer = lista.filter((n) => !n.leida);
  return (
    <div className="relative" ref={caja}>
      <button
        onClick={() => setAbierto((a) => !a)}
        aria-expanded={abierto}
        aria-label={`Notificaciones${sinLeer.length ? `, ${sinLeer.length} sin leer` : ""}`}
        className="relative rounded-xl p-2 text-suave hover:bg-superficie-2 hover:text-texto"
      >
        <Bell className="size-[18px]" />
        {sinLeer.length > 0 && (
          <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white tabular">
            {sinLeer.length > 9 ? "9+" : sinLeer.length}
          </span>
        )}
      </button>
      {abierto && (
        <div className="absolute right-0 z-40 mt-2 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-borde bg-superficie shadow-2xl animate-aparecer">
          <div className="flex items-center justify-between border-b border-borde px-4 py-3">
            <p className="text-sm font-semibold">Notificaciones</p>
            {sinLeer.length > 0 && (
              <button
                className="text-xs font-semibold text-marca-600 hover:underline"
                onClick={() => void marcarTodasLeidas(sinLeer.map((n) => n.id))}
              >
                Marcar todo como leído
              </button>
            )}
          </div>
          <ul className="max-h-96 divide-y divide-borde overflow-y-auto">
            {lista.length === 0 && <li className="px-4 py-8 text-center text-xs text-tenue">No tienes notificaciones.</li>}
            {lista.map((n) => {
              const contenido = (
                <>
                  <div className="flex items-start gap-2">
                    {!n.leida && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-marca-500" aria-label="Sin leer" />}
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-texto">{n.titulo}</p>
                      <p className="mt-0.5 text-xs text-suave">{n.texto}</p>
                      <p className="mt-1 text-[11px] text-tenue">{haceCuanto(n.creadoEn)}</p>
                    </div>
                  </div>
                </>
              );
              const alPulsar = () => {
                if (!n.leida) void marcarLeida(n.id);
                setAbierto(false);
              };
              return (
                <li key={n.id}>
                  {n.enlace ? (
                    <Link href={n.enlace} onClick={alPulsar} className="block px-4 py-3 hover:bg-superficie-2">
                      {contenido}
                    </Link>
                  ) : (
                    <button onClick={alPulsar} className="block w-full px-4 py-3 text-left hover:bg-superficie-2">
                      {contenido}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function SelectorTema() {
  const [tema, cambiar] = useTema();
  const opciones = [
    { v: "claro", icono: Sun, texto: "Claro" },
    { v: "oscuro", icono: Moon, texto: "Oscuro" },
    { v: "sistema", icono: Monitor, texto: "Sistema" },
  ];
  const siguiente = opciones[(opciones.findIndex((o) => o.v === tema) + 1) % 3];
  const Actual = opciones.find((o) => o.v === tema)?.icono ?? Monitor;
  return (
    <button
      onClick={() => cambiar(siguiente.v)}
      className="rounded-xl p-2 text-suave hover:bg-superficie-2 hover:text-texto"
      aria-label={`Tema: ${tema}. Cambiar a ${siguiente.texto.toLowerCase()}`}
      title={`Tema ${tema}`}
    >
      <Actual className="size-[18px]" />
    </button>
  );
}

export function MarcoPortal({ children }) {
  const [menu, setMenu] = useState(false);
  const ruta = usePathname();
  useEffect(() => setMenu(false), [ruta]);

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-borde bg-superficie lg:block">
        <BarraLateral />
      </aside>

      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/40" onClick={() => setMenu(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-borde bg-superficie shadow-2xl animate-entrar">
            <BarraLateral cerrar={() => setMenu(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-borde bg-fondo/85 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setMenu(true)}
            className="rounded-xl p-2 text-suave hover:bg-superficie-2 lg:hidden"
            aria-label="Abrir menú"
          >
            <Menu className="size-5" />
          </button>
          <div className="lg:hidden">
            <Logo href="/panel" />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <SelectorTema />
            <Campana />
            <Link
              href="/cuenta"
              className="rounded-xl p-2 text-suave hover:bg-superficie-2 hover:text-texto"
              aria-label="Mi cuenta"
              title="Mi cuenta"
            >
              <Settings className="size-[18px]" />
            </Link>
          </div>
        </header>
        <main id="contenido" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
