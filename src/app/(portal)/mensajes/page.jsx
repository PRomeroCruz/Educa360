"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Lock, MessageSquarePlus, Send, Siren } from "lucide-react";
import { mensajes as apiMensajes } from "@/lib/datos";
import { escucharMensajes } from "@/lib/datos/mensajes-vivo";
import { useAccion, useDatos } from "@/lib/usar-datos";
import { usePerfil } from "@/lib/sesion";
import { Aviso, Avatar, Boton, Selector, cx } from "@/components/ui/base";
import { Dialogo } from "@/components/ui/dialogo";
import { Cargando, ConEstados, Vacio } from "@/components/ui/estados";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { formatoFechaHora, haceCuanto } from "@/dominio/fechas";

/** Aviso obligatorio antes de escribir (Sprint 10). */
function AvisoUrgencias() {
  return (
    <Aviso tono="aviso" icono={<Siren className="size-4" />}>
      <strong>No es un canal de urgencias.</strong> Tu profesional responderá cuando pueda. Si es urgente, llama al 112.
    </Aviso>
  );
}

function Hilo({ id, volver, alEnviar }) {
  const perfil = usePerfil();
  // Estado de la conversación (y marca como leída) por la API; mensajes en tiempo real.
  const d = useDatos(`hilo-${id}`, () => apiMensajes.leer(id));
  const [vivos, setVivos] = useState(null);
  const [texto, setTexto] = useState("");
  const fondo = useRef(null);
  const enviar = useAccion(async () => {
    await apiMensajes.enviar(id, texto);
    setTexto("");
    alEnviar();
  });
  const estado = useAccion(async (e) => {
    await apiMensajes.cambiarEstado(id, e);
    await d.recargar();
    alEnviar();
  });

  useEffect(() => escucharMensajes(id, setVivos), [id]);

  // Si llega un mensaje de la otra persona con el hilo abierto, se marca como leído.
  const ultimo = vivos?.[vivos.length - 1];
  useEffect(() => {
    if (ultimo && ultimo.autorUid !== perfil.uid)
      void apiMensajes
        .leer(id)
        .then(alEnviar)
        .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ultimo?.id]);

  const mensajes = vivos ?? d.datos?.mensajes;
  useEffect(() => {
    fondo.current?.scrollIntoView({ block: "end" });
  }, [mensajes?.length]);

  const cerrada = d.datos?.estado === "cerrada";
  const puedeEscribir = !cerrada || perfil.rol === "profesional";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-borde px-4 py-3">
        <button onClick={volver} className="flex items-center gap-1 text-xs font-semibold text-tenue hover:text-texto md:hidden">
          <ChevronLeft className="size-4" /> Conversaciones
        </button>
        <span className="text-xs text-tenue">{cerrada ? "Conversación cerrada" : "Conversación abierta"}</span>
        {perfil.rol === "profesional" && d.datos && (
          <Boton
            tamano="sm"
            variante="fantasma"
            cargando={estado.enviando}
            onClick={() => void estado.ejecutar(cerrada ? "abierta" : "cerrada")}
          >
            {cerrada ? "Reabrir" : "Cerrar conversación"}
          </Boton>
        )}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {!mensajes ? (
          d.error ? (
            <Aviso tono="peligro">{d.error.message}</Aviso>
          ) : (
            <Cargando />
          )
        ) : (
          mensajes.map((m) => {
            const mio = m.autorUid === perfil.uid;
            return (
              <div key={m.id} className={cx("flex", mio ? "justify-end" : "justify-start")}>
                <div
                  className={cx(
                    "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm",
                    mio ? "rounded-br-md bg-marca-600 text-white" : "rounded-bl-md border border-borde bg-superficie-2 text-texto",
                  )}
                >
                  <p className="whitespace-pre-wrap">{m.texto}</p>
                  <p className={cx("mt-1 text-[10px]", mio ? "text-white/70" : "text-tenue")}>{formatoFechaHora(m.creadoEn)}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={fondo} />
      </div>
      <form
        className="space-y-2 border-t border-borde p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (texto.trim()) void enviar.ejecutar();
        }}
      >
        {perfil.rol === "paciente" && <AvisoUrgencias />}
        {enviar.error && <Aviso tono="peligro">{enviar.error.message}</Aviso>}
        {puedeEscribir ? (
          <div className="flex items-end gap-2">
            <label htmlFor="mensaje" className="sr-only">
              Escribe un mensaje
            </label>
            <textarea
              id="mensaje"
              rows={2}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && texto.trim()) void enviar.ejecutar();
              }}
              placeholder="Escribe un mensaje… (Ctrl+Intro para enviar)"
              maxLength={2000}
              className="min-h-11 flex-1 resize-none rounded-xl border border-borde bg-superficie px-3.5 py-2.5 text-sm focus:border-marca-500 focus:outline-none focus:ring-4 focus:ring-marca-500/15"
            />
            <Boton type="submit" aria-label="Enviar" cargando={enviar.enviando} disabled={!texto.trim()}>
              <Send className="size-4" />
            </Boton>
          </div>
        ) : (
          <p className="flex items-center justify-center gap-2 py-2 text-sm text-tenue">
            <Lock className="size-4" /> Tu profesional ha cerrado esta conversación.
          </p>
        )}
      </form>
    </div>
  );
}

function Mensajes() {
  const perfil = usePerfil();
  const router = useRouter();
  const params = useSearchParams();
  const [activa, setActiva] = useState(params.get("c"));
  const [nueva, setNueva] = useState(false);
  const [destino, setDestino] = useState("");
  const [texto, setTexto] = useState("");
  const d = useDatos("conversaciones", apiMensajes.conversaciones);

  // Desde el expediente: ?paciente=ID abre la conversación con ese paciente.
  const pacienteParam = params.get("paciente");
  useEffect(() => {
    if (!pacienteParam || !d.datos) return;
    const existente = d.datos.conversaciones.find((c) => c.pacienteId === pacienteParam);
    if (existente) setActiva(existente.id);
    else {
      setDestino(pacienteParam);
      setNueva(true);
    }
  }, [pacienteParam, d.datos]);

  const iniciar = useAccion(async () => {
    const r = await apiMensajes.iniciar(perfil.rol === "paciente" ? { profesionalId: destino, texto } : { pacienteId: destino, texto });
    setNueva(false);
    setTexto("");
    await d.recargar();
    setActiva(r.id);
    router.replace(`/mensajes?c=${r.id}`);
  });

  return (
    <>
      <EncabezadoPagina
        titulo="Mensajes"
        subtitulo={perfil.rol === "paciente" ? "Habla con los profesionales que te atienden." : "Conversaciones con tus pacientes."}
        acciones={
          perfil.rol === "paciente" && (
            <Boton icono={<MessageSquarePlus className="size-4" />} onClick={() => setNueva(true)}>
              Nueva conversación
            </Boton>
          )
        }
      />
      <div className="grid h-[calc(100dvh-13rem)] min-h-[480px] overflow-hidden rounded-2xl border border-borde bg-superficie md:grid-cols-[320px_1fr]">
        <aside className={cx("overflow-y-auto border-r border-borde", activa && "hidden md:block")}>
          <ConEstados
            cargando={d.cargando}
            error={d.error}
            datos={d.datos}
            reintentar={d.recargar}
            vacio={{
              cuando: (x) => !x.conversaciones.length,
              titulo: "Sin conversaciones",
              texto: perfil.rol === "paciente" ? "Empieza una con tu profesional." : undefined,
            }}
          >
            {(x) => (
              <ul className="divide-y divide-borde">
                {x.conversaciones.map((c) => {
                  const nombre = perfil.rol === "paciente" ? c.profesionalNombre : c.pacienteNombre;
                  return (
                    <li key={c.id}>
                      <button
                        onClick={() => setActiva(c.id)}
                        aria-current={activa === c.id ? "true" : undefined}
                        className={cx(
                          "flex w-full gap-3 px-4 py-3 text-left hover:bg-superficie-2",
                          activa === c.id && "bg-marca-50/70 dark:bg-marca-900/30",
                        )}
                      >
                        <Avatar nombre={nombre ?? ""} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-semibold">{nombre}</p>
                            {c.ultimoMensajeEn && <span className="shrink-0 text-[11px] text-tenue">{haceCuanto(c.ultimoMensajeEn)}</span>}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs text-tenue">{c.ultimoMensaje}</p>
                            {c.noLeidos > 0 && (
                              <span className="flex min-w-5 items-center justify-center rounded-full bg-marca-500 px-1.5 text-[10px] font-bold text-white">
                                {c.noLeidos}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </ConEstados>
        </aside>
        <section className={cx("min-h-0", !activa && "hidden md:block")}>
          {activa ? (
            <Hilo key={activa} id={activa} volver={() => setActiva(null)} alEnviar={() => void d.recargar()} />
          ) : (
            <Vacio titulo="Elige una conversación" />
          )}
        </section>
      </div>

      <Dialogo
        abierto={nueva}
        cerrar={() => setNueva(false)}
        titulo="Nueva conversación"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setNueva(false)}>
              Cancelar
            </Boton>
            <Boton cargando={iniciar.enviando} disabled={!destino || !texto.trim()} onClick={() => void iniciar.ejecutar()}>
              Enviar
            </Boton>
          </>
        }
      >
        <div className="space-y-4">
          {perfil.rol === "paciente" && <AvisoUrgencias />}
          {iniciar.error && <Aviso tono="peligro">{iniciar.error.message}</Aviso>}
          {perfil.rol === "paciente" ? (
            (d.datos?.contactos.length ?? 0) > 0 ? (
              <Selector
                etiqueta="Profesional"
                value={destino}
                onChange={(e) => setDestino(e.target.value)}
                vacio="Elige"
                opciones={(d.datos?.contactos ?? []).map((c) => ({ valor: c.id, texto: c.nombre }))}
              />
            ) : (
              <p className="text-sm text-tenue">Solo puedes escribir a profesionales con los que tienes o has tenido cita.</p>
            )
          ) : null}
          <div>
            <label htmlFor="primer" className="mb-1.5 block text-[13px] font-medium">
              Mensaje
            </label>
            <textarea
              id="primer"
              rows={4}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={2000}
              className="w-full rounded-xl border border-borde bg-superficie px-3.5 py-2.5 text-sm focus:border-marca-500 focus:outline-none focus:ring-4 focus:ring-marca-500/15"
            />
          </div>
        </div>
      </Dialogo>
    </>
  );
}

export default function PaginaMensajes() {
  return (
    <Suspense>
      <Mensajes />
    </Suspense>
  );
}
