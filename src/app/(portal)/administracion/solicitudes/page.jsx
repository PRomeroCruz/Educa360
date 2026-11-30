"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { solicitudes as apiSolicitudes } from "@/lib/datos";
import { useAccion, useDatos } from "@/lib/usar-datos";
import { Aviso, Boton, Insignia, Tarjeta } from "@/components/ui/base";
import { ConEstados, EsqueletoTabla } from "@/components/ui/estados";
import { Filtros, Paginacion, Tabla, paginar } from "@/components/ui/tabla";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";
import { InsigniaSolicitud } from "@/components/dominio";
import { formatoFecha } from "@/dominio/fechas";

/**
 * Administración organiza el flujo de pruebas viendo SOLO su estado (Sprint 8).
 * La API no envía ni el tipo de prueba ni el resultado.
 */
export default function SolicitudesAdministracion() {
  const avisar = useAvisar();
  const d = useDatos("solicitudes", apiSolicitudes.listar);
  const [filtro, setFiltro] = useState("solicitada");
  const [pagina, setPagina] = useState(1);
  const enCurso = useAccion(async (id) => {
    await apiSolicitudes.marcarEnCurso(id);
    avisar("Marcada en curso.");
    void d.recargar();
  });

  return (
    <>
      <EncabezadoPagina
        titulo="Pruebas"
        subtitulo="Organiza las pruebas solicitadas. El contenido es clínico y solo lo ve el profesional."
      />
      <div className="mb-4">
        <Aviso tono="info" icono={<Lock className="size-4" />}>
          Ves el estado de cada prueba, no qué prueba es ni su resultado.
        </Aviso>
      </div>
      {enCurso.error && (
        <div className="mb-4">
          <Aviso tono="peligro">{enCurso.error.message}</Aviso>
        </div>
      )}
      <Tarjeta sinRelleno>
        <ConEstados cargando={d.cargando} error={d.error} datos={d.datos} reintentar={d.recargar} esqueleto={<EsqueletoTabla />}>
          {(x) => {
            const cuenta = (e) => x.solicitudes.filter((s) => e === "todas" || s.estado === e).length;
            const lista = x.solicitudes.filter((s) => filtro === "todas" || s.estado === filtro);
            const p = paginar(lista, pagina, 15);
            return (
              <>
                <div className="p-4">
                  <Filtros
                    etiqueta="Estado"
                    valor={filtro}
                    cambiar={(v) => (setFiltro(v), setPagina(1))}
                    opciones={[
                      { valor: "solicitada", texto: "Sin iniciar", cuenta: cuenta("solicitada") },
                      { valor: "en_curso", texto: "En curso", cuenta: cuenta("en_curso") },
                      { valor: "con_resultado", texto: "Con resultado", cuenta: cuenta("con_resultado") },
                      { valor: "informada", texto: "Informadas", cuenta: cuenta("informada") },
                      { valor: "todas", texto: "Todas", cuenta: cuenta("todas") },
                    ]}
                  />
                </div>
                {lista.length ? (
                  <>
                    <Tabla
                      etiqueta="Pruebas"
                      filas={p.elementos}
                      claveFila={(s) => s.id}
                      columnas={[
                        { clave: "pac", titulo: "Paciente", celda: (s) => <span className="font-medium">{s.pacienteNombre}</span> },
                        { clave: "prof", titulo: "Profesional", celda: (s) => s.profesionalNombre, secundaria: true },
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
                        {
                          clave: "acc",
                          titulo: "",
                          className: "text-right",
                          celda: (s) =>
                            s.estado === "solicitada" ? (
                              <Boton
                                tamano="sm"
                                variante="secundario"
                                cargando={enCurso.enviando}
                                onClick={() => void enCurso.ejecutar(s.id)}
                              >
                                Marcar en curso
                              </Boton>
                            ) : null,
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
                ) : (
                  <p className="border-t border-borde px-5 py-12 text-center text-sm text-tenue">No hay pruebas en este estado.</p>
                )}
              </>
            );
          }}
        </ConEstados>
      </Tarjeta>
    </>
  );
}
