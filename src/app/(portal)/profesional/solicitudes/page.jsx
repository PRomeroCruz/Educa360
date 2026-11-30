"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { solicitudes as apiSolicitudes } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { Insignia, Tarjeta } from "@/components/ui/base";
import { ConEstados, EsqueletoTabla } from "@/components/ui/estados";
import { Filtros, Paginacion, Tabla, paginar } from "@/components/ui/tabla";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { InsigniaSolicitud } from "@/components/dominio";
import { formatoFecha } from "@/dominio/fechas";

export default function MisSolicitudes() {
  const router = useRouter();
  const d = useDatos("mis-solicitudes", apiSolicitudes.listar);
  const [filtro, setFiltro] = useState("todas");
  const [pagina, setPagina] = useState(1);

  return (
    <>
      <EncabezadoPagina
        titulo="Pruebas solicitadas"
        subtitulo="Sigue cada prueba desde que la pides hasta que publicas el resultado al paciente."
      />
      <Tarjeta sinRelleno>
        <ConEstados
          cargando={d.cargando}
          error={d.error}
          datos={d.datos}
          reintentar={d.recargar}
          esqueleto={<EsqueletoTabla />}
          vacio={{
            cuando: (x) => !x.solicitudes.length,
            titulo: "No has solicitado pruebas",
            texto: "Las pruebas se piden desde el expediente, en un acto clínico firmado.",
          }}
        >
          {(x) => {
            const cuenta = (e) =>
              x.solicitudes.filter((s) =>
                e === "todas" ? true : e === "sin_publicar" ? s.estado === "informada" && !s.publicadoEn : s.estado === e,
              ).length;
            const lista = x.solicitudes.filter((s) =>
              filtro === "todas" ? true : filtro === "sin_publicar" ? s.estado === "informada" && !s.publicadoEn : s.estado === filtro,
            );
            const p = paginar(lista, pagina);
            return (
              <>
                <div className="p-4">
                  <Filtros
                    etiqueta="Filtrar por estado"
                    valor={filtro}
                    cambiar={(v) => (setFiltro(v), setPagina(1))}
                    opciones={[
                      { valor: "todas", texto: "Todas", cuenta: cuenta("todas") },
                      { valor: "solicitada", texto: "Solicitadas", cuenta: cuenta("solicitada") },
                      { valor: "en_curso", texto: "En curso", cuenta: cuenta("en_curso") },
                      { valor: "con_resultado", texto: "Con resultado", cuenta: cuenta("con_resultado") },
                      { valor: "sin_publicar", texto: "Sin publicar", cuenta: cuenta("sin_publicar") },
                    ]}
                  />
                </div>
                <Tabla
                  etiqueta="Pruebas"
                  filas={p.elementos}
                  claveFila={(s) => s.id}
                  alPulsar={(s) => router.push(`/profesional/pacientes/${s.pacienteId}`)}
                  columnas={[
                    { clave: "tipo", titulo: "Prueba", celda: (s) => <span className="font-medium">{s.tipo}</span> },
                    { clave: "pac", titulo: "Paciente", celda: (s) => s.pacienteNombre },
                    { clave: "fecha", titulo: "Solicitada", celda: (s) => formatoFecha(s.creadoEn), secundaria: true },
                    {
                      clave: "estado",
                      titulo: "Estado",
                      celda: (s) => (
                        <span className="flex flex-wrap gap-1.5">
                          <InsigniaSolicitud estado={s.estado} />
                          {s.publicadoEn && <Insignia tono="exito">Publicado</Insignia>}
                        </span>
                      ),
                    },
                  ]}
                />
                <Paginacion
                  pagina={p.pagina}
                  hayMas={p.hayMas}
                  texto={p.texto}
                  anterior={() => setPagina(p.pagina - 1)}
                  siguiente={() => setPagina(p.pagina + 1)}
                />
              </>
            );
          }}
        </ConEstados>
      </Tarjeta>
    </>
  );
}
