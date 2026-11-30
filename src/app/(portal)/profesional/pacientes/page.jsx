"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { pacientes as apiPacientes } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { Avatar, Tarjeta } from "@/components/ui/base";
import { ConEstados, EsqueletoTabla, Vacio } from "@/components/ui/estados";
import { Buscador, Paginacion, Tabla, paginar } from "@/components/ui/tabla";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { edad, formatoFecha } from "@/dominio/fechas";

/** Solo las personas con relación asistencial vigente (Sprint 8). */
export default function MisPacientes() {
  const router = useRouter();
  const d = useDatos("mis-pacientes", apiPacientes.listar);
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);

  return (
    <>
      <EncabezadoPagina
        titulo="Mis pacientes"
        subtitulo="Solo aparecen las personas a las que atiendes. Para cualquier otra, el expediente exige un acceso excepcional con motivo."
      />
      <Tarjeta sinRelleno>
        <div className="p-4">
          <Buscador
            valor={busca}
            cambiar={(v) => (setBusca(v), setPagina(1))}
            placeholder="Buscar por nombre o DNI…"
            className="max-w-sm"
          />
        </div>
        <ConEstados
          cargando={d.cargando}
          error={d.error}
          datos={d.datos}
          reintentar={d.recargar}
          esqueleto={<EsqueletoTabla />}
          vacio={{
            cuando: (x) => !x.pacientes.length,
            titulo: "Aún no tienes pacientes",
            texto: "Cuando alguien reserve una cita contigo, aparecerá aquí.",
          }}
        >
          {(x) => {
            const lista = x.pacientes.filter((p) =>
              `${p.nombre} ${p.apellidos} ${p.documento}`.toLowerCase().includes(busca.toLowerCase()),
            );
            const p = paginar(lista, pagina);
            if (!lista.length) return <Vacio titulo="Sin resultados" icono={<Users className="size-5" />} />;
            return (
              <>
                <Tabla
                  etiqueta="Mis pacientes"
                  filas={p.elementos}
                  claveFila={(f) => f.id}
                  alPulsar={(f) => router.push(`/profesional/pacientes/${f.id}`)}
                  columnas={[
                    {
                      clave: "nombre",
                      titulo: "Paciente",
                      celda: (f) => (
                        <div className="flex items-center gap-3">
                          <Avatar nombre={`${f.nombre} ${f.apellidos}`} tamano="sm" />
                          <div>
                            <p className="font-medium">
                              {f.nombre} {f.apellidos}
                            </p>
                            <p className="text-xs text-tenue">{f.documento}</p>
                          </div>
                        </div>
                      ),
                    },
                    {
                      clave: "edad",
                      titulo: "Edad",
                      celda: (f) => <span className="tabular">{edad(f.fechaNacimiento) ?? "—"}</span>,
                      secundaria: true,
                    },
                    { clave: "tel", titulo: "Teléfono", celda: (f) => <span className="tabular">{f.telefono}</span>, secundaria: true },
                    {
                      clave: "desde",
                      titulo: "Le atiendes desde",
                      celda: (f) => (f.relacionDesde ? formatoFecha(f.relacionDesde) : "—"),
                      secundaria: true,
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
