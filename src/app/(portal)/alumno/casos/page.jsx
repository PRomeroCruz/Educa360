"use client";

import Link from "next/link";
import { ChevronRight, GraduationCap } from "lucide-react";
import { formacion } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { Aviso, Insignia, Tarjeta, cx } from "@/components/ui/base";
import { ConEstados, EsqueletoTabla } from "@/components/ui/estados";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { formatoFecha } from "@/dominio/fechas";

/** El alumno solo ve los casos que su tutor le ha asignado (Sprint 10). */
export default function MisCasos() {
  const d = useDatos("mis-casos", formacion.misCasos);
  return (
    <>
      <EncabezadoPagina titulo="Mis casos" subtitulo="Casos reales de la clínica, sin datos que identifiquen a la persona." />
      <div className="mb-4">
        <Aviso tono="info">Solo puedes consultar: el alumnado no modifica ningún dato. Cada consulta queda registrada.</Aviso>
      </div>
      <Tarjeta sinRelleno>
        <ConEstados
          cargando={d.cargando}
          error={d.error}
          datos={d.datos}
          reintentar={d.recargar}
          esqueleto={<EsqueletoTabla />}
          vacio={{
            cuando: (x) => !x.asignaciones.length,
            titulo: "Aún no tienes casos asignados",
            texto: "Tu tutor te asignará casos con una fecha de fin.",
          }}
        >
          {(x) => (
            <ul className="divide-y divide-borde">
              {x.asignaciones.map((a) => {
                const vigente = a.estado === "vigente";
                const contenido = (
                  <>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300">
                      <GraduationCap className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{a.casoTitulo}</p>
                      <p className="text-xs text-tenue">
                        Tutor: {a.tutorNombre} ·{" "}
                        {vigente ? `disponible hasta el ${formatoFecha(a.hasta)}` : `terminó el ${formatoFecha(a.hasta)}`}
                      </p>
                    </div>
                    {vigente ? (
                      <Insignia tono="exito">Disponible</Insignia>
                    ) : a.estado === "retirada" ? (
                      <Insignia>Retirado</Insignia>
                    ) : (
                      <Insignia tono="aviso">Caducado</Insignia>
                    )}
                    {vigente && <ChevronRight className="size-4 text-tenue" aria-hidden />}
                  </>
                );
                return (
                  <li key={a.id}>
                    {vigente ? (
                      <Link href={`/alumno/casos/${a.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-superficie-2/60">
                        {contenido}
                      </Link>
                    ) : (
                      <div className={cx("flex items-center gap-4 px-5 py-4 opacity-70")}>{contenido}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </ConEstados>
      </Tarjeta>
    </>
  );
}
