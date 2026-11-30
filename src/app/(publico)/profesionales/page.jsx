"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MapPin, Stethoscope } from "lucide-react";
import { catalogo } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { Avatar, BotonEnlace, Insignia, Selector } from "@/components/ui/base";
import { ConEstados, Esqueleto, Vacio } from "@/components/ui/estados";

/**
 * Cuadro médico público (Sprint 7). Solo usa la parte PÚBLICA de la ficha:
 * la interna (colegiado, teléfono, notas) vive en otra colección que el portal no consulta.
 */
function CuadroMedico() {
  const params = useSearchParams();
  const [especialidad, setEspecialidad] = useState(params.get("especialidad") ?? "");
  const [sede, setSede] = useState("");
  const d = useDatos("catalogo", catalogo.publico, { frescura: 300_000 });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Cuadro médico</h1>
      <p className="mt-2 text-suave">Conoce a nuestros profesionales y dónde pasan consulta.</p>
      <div className="mt-6 grid max-w-xl gap-3 sm:grid-cols-2">
        <Selector
          etiqueta="Especialidad"
          value={especialidad}
          onChange={(e) => setEspecialidad(e.target.value)}
          vacio="Todas"
          opciones={(d.datos?.especialidades ?? []).map((e) => ({ valor: e.id, texto: e.nombre }))}
        />
        <Selector
          etiqueta="Sede"
          value={sede}
          onChange={(e) => setSede(e.target.value)}
          vacio="Todas"
          opciones={(d.datos?.sedes ?? []).map((s) => ({ valor: s.id, texto: s.nombre }))}
        />
      </div>
      <div className="mt-8">
        <ConEstados
          cargando={d.cargando}
          error={d.error}
          datos={d.datos}
          reintentar={d.recargar}
          esqueleto={
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Esqueleto key={i} className="h-48 rounded-2xl" />
              ))}
            </div>
          }
        >
          {(c) => {
            const lista = c.profesionales.filter(
              (p) => (!especialidad || p.especialidadIds.includes(especialidad)) && (!sede || p.sedeIds.includes(sede)),
            );
            if (!lista.length) return <Vacio titulo="No hay profesionales con estos filtros" icono={<Stethoscope className="size-5" />} />;
            return (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {lista.map((p) => (
                  <article key={p.id} className="flex flex-col rounded-2xl border border-borde bg-superficie p-5">
                    <div className="flex items-center gap-3">
                      <Avatar nombre={`${p.nombre} ${p.apellidos}`} tamano="lg" />
                      <div className="min-w-0">
                        <h2 className="truncate font-semibold">
                          {p.titulo} {p.nombre} {p.apellidos}
                        </h2>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {p.especialidadIds.map((id) => (
                            <Insignia key={id} tono="marca">
                              {c.especialidades.find((e) => e.id === id)?.nombre}
                            </Insignia>
                          ))}
                        </div>
                      </div>
                    </div>
                    <p className="mt-4 flex-1 text-sm leading-relaxed text-suave">{p.presentacion}</p>
                    <p className="mt-4 flex items-start gap-1.5 text-xs text-tenue">
                      <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                      {p.sedeIds
                        .map((id) => c.sedes.find((s) => s.id === id)?.nombre)
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <BotonEnlace href="/paciente/citas/nueva" variante="suave" tamano="sm" className="mt-4">
                      Pedir cita
                    </BotonEnlace>
                  </article>
                ))}
              </div>
            );
          }}
        </ConEstados>
      </div>
    </div>
  );
}

export default function PaginaProfesionales() {
  return (
    <Suspense>
      <CuadroMedico />
    </Suspense>
  );
}
