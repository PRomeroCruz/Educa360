"use client";
import { FilePenLine, FileSignature, FlaskConical } from "lucide-react";
import { Insignia, cx } from "@/components/ui/base";
import { InsigniaSolicitud } from "@/components/dominio";
import { formatoFecha, formatoFechaHora } from "@/dominio/fechas";

function Bloque({ titulo, texto }) {
  if (!texto) return null;
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-tenue">{titulo}</p>
      <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed text-texto">{texto}</p>
    </div>
  );
}

/** Un acto clínico como tarjeta legible, con sus diagnósticos y adendas. */
export function TarjetaActo({ acto, acciones, paraPaciente }) {
  const borrador = acto.estado === "borrador";
  return (
    <article className={cx("rounded-2xl border bg-superficie p-5", borrador ? "border-amber-300 dark:border-amber-800" : "border-borde")}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">
            {paraPaciente ? "Consulta" : "Acto clínico"} · {formatoFecha(acto.firmadoEn ?? acto.actualizadoEn)}
          </p>
          <p className="text-xs text-tenue">{acto.profesionalNombre}</p>
        </div>
        <div className="flex items-center gap-2">
          {borrador ? (
            <Insignia tono="aviso">
              <FilePenLine className="size-3" aria-hidden /> Borrador · solo lo ves tú
            </Insignia>
          ) : (
            <Insignia tono="exito">
              <FileSignature className="size-3" aria-hidden /> Firmado
            </Insignia>
          )}
          {acciones}
        </div>
      </header>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Bloque titulo={paraPaciente ? "Motivo de la consulta" : "Motivo"} texto={acto.motivo} />
        <Bloque titulo={paraPaciente ? "Lo que se observó" : "Exploración"} texto={acto.exploracion} />
        <Bloque titulo="Valoración" texto={acto.valoracion} />
        <Bloque titulo={paraPaciente ? "Qué hacer ahora" : "Plan"} texto={acto.plan} />
      </div>
      {acto.diagnosticos.length > 0 && (
        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-tenue">Diagnósticos</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {acto.diagnosticos.map((d, i) => (
              <li key={i} className="rounded-lg bg-superficie-2 px-2.5 py-1 text-xs">
                {d.codigo && <span className="mr-1 font-mono text-tenue">{d.codigo}</span>}
                {d.descripcion}
              </li>
            ))}
          </ul>
        </div>
      )}
      {(acto.adendas ?? []).length > 0 && (
        <div className="mt-4 space-y-2 border-t border-borde pt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-tenue">Correcciones posteriores (adendas)</p>
          {acto.adendas.map((a) => (
            <div key={a.id} className="rounded-xl border-l-2 border-violet-400 bg-violet-50/60 px-3 py-2 dark:bg-violet-950/30">
              <p className="whitespace-pre-wrap text-sm">{a.texto}</p>
              <p className="mt-1 text-[11px] text-tenue">
                {a.autorNombre} · {formatoFechaHora(a.creadoEn)}
              </p>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export function TarjetaPrueba({ prueba, acciones, paraPaciente }) {
  return (
    <article className="rounded-2xl border border-borde bg-superficie p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300">
            <FlaskConical className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-semibold">{prueba.tipo}</p>
            <p className="text-xs text-tenue">
              {paraPaciente ? `Publicado el ${formatoFecha(prueba.publicadoEn)}` : `Solicitada el ${formatoFecha(prueba.creadoEn)}`} ·{" "}
              {prueba.profesionalNombre}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!paraPaciente && <InsigniaSolicitud estado={prueba.estado} />}
          {!paraPaciente && prueba.publicadoEn && <Insignia tono="exito">Publicado</Insignia>}
          {acciones}
        </div>
      </header>
      <div className="mt-4 space-y-3">
        {!paraPaciente && <Bloque titulo="Indicaciones" texto={prueba.indicaciones} />}
        <Bloque titulo="Resultado" texto={prueba.resultado} />
        <Bloque titulo={paraPaciente ? "Informe de tu profesional" : "Informe firmado"} texto={prueba.informe} />
      </div>
    </article>
  );
}
