"use client";

import { useParams } from "next/navigation";
import { Clock, EyeOff, FlaskConical } from "lucide-react";
import { formacion } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { Aviso, BotonEnlace, Detalles, Tarjeta } from "@/components/ui/base";
import { Cargando, Vacio } from "@/components/ui/estados";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { formatoFecha } from "@/dominio/fechas";

/**
 * Caso formativo. Todo lo que se pinta llega YA enmascarado desde el servidor:
 * ni aunque se mire la pestaña de red aparecen datos identificativos (Sprint 10).
 */
export default function CasoAlumno() {
  const { id } = useParams();
  const d = useDatos(`caso-${id}`, () => formacion.caso(id));

  if (d.error) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-borde bg-superficie text-tenue">
          <Clock className="size-6" aria-hidden />
        </div>
        <h1 className="text-lg font-semibold">Este caso ya no está disponible</h1>
        <p className="mt-2 text-sm text-tenue">{d.error.message}</p>
        <BotonEnlace href="/alumno/casos" variante="secundario" className="mt-6">
          Volver a mis casos
        </BotonEnlace>
      </div>
    );
  }
  if (!d.datos) return <Cargando texto="Cargando caso…" />;
  const x = d.datos;

  return (
    <>
      <EncabezadoPagina
        titulo={x.caso.titulo}
        subtitulo={`Disponible hasta el ${formatoFecha(x.caso.hasta)}`}
        volver={{ href: "/alumno/casos", texto: "Mis casos" }}
      />
      <div className="mb-4">
        <Aviso tono="info" icono={<EyeOff className="size-4" />}>
          Datos identificativos ocultos: nombre, documento, teléfono, dirección y correo. La fecha de nacimiento se muestra solo como año.
        </Aviso>
      </div>
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Tarjeta titulo="Paciente">
          <Detalles
            filas={[
              { etiqueta: "Referencia", valor: <span className="font-mono">{x.paciente.referencia}</span> },
              { etiqueta: "Año de nacimiento", valor: x.paciente.anioNacimiento },
              { etiqueta: "Edad", valor: x.paciente.edad !== null ? `${x.paciente.edad} años` : "—" },
            ]}
          />
        </Tarjeta>
        <div className="space-y-4">
          {x.actos.length === 0 && x.pruebas.length === 0 && <Vacio titulo="Este caso aún no tiene información publicada" />}
          {x.actos.map((a) => (
            <Tarjeta key={a.id} titulo={`Consulta · ${a.fecha ? formatoFecha(a.fecha) : "—"}`} descripcion={a.profesional}>
              <div className="grid gap-4 sm:grid-cols-2">
                {["motivo", "exploracion", "valoracion", "plan"].map(
                  (k) =>
                    a[k] && (
                      <div key={k}>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-tenue">
                          {{ motivo: "Motivo", exploracion: "Exploración", valoracion: "Valoración", plan: "Plan" }[k]}
                        </p>
                        <p className="mt-0.5 whitespace-pre-wrap text-sm">{a[k]}</p>
                      </div>
                    ),
                )}
              </div>
              {a.diagnosticos.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {a.diagnosticos.map((dg, i) => (
                    <li key={i} className="rounded-lg bg-superficie-2 px-2.5 py-1 text-xs">
                      {dg.codigo && <span className="mr-1 font-mono text-tenue">{dg.codigo}</span>}
                      {dg.descripcion}
                    </li>
                  ))}
                </ul>
              )}
              {a.adendas.map((ad) => (
                <p
                  key={ad.id}
                  className="mt-3 rounded-xl border-l-2 border-violet-400 bg-violet-50/60 px-3 py-2 text-sm dark:bg-violet-950/30"
                >
                  {ad.texto} <span className="block text-[11px] text-tenue">Adenda · {formatoFecha(ad.fecha)}</span>
                </p>
              ))}
            </Tarjeta>
          ))}
          {x.pruebas.map((p) => (
            <Tarjeta
              key={p.id}
              titulo={p.tipo}
              descripcion={`Prueba · ${formatoFecha(p.fecha)}`}
              acciones={<FlaskConical className="size-4 text-tenue" aria-hidden />}
            >
              {p.resultado && <p className="whitespace-pre-wrap text-sm">{p.resultado}</p>}
              {p.informe && <p className="mt-2 whitespace-pre-wrap text-sm text-suave">{p.informe}</p>}
            </Tarjeta>
          ))}
        </div>
      </div>
    </>
  );
}
