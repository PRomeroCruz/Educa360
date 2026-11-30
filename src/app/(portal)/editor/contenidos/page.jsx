"use client";

import { useRouter } from "next/navigation";
import { FilePlus2 } from "lucide-react";
import { contenidos } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { BotonEnlace, Insignia, Tarjeta } from "@/components/ui/base";
import { ConEstados, EsqueletoTabla } from "@/components/ui/estados";
import { Tabla } from "@/components/ui/tabla";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { haceCuanto } from "@/dominio/fechas";

const TIPO = { portada: "Portada", servicio: "Servicio", pagina: "Página" };

/** Contenidos del portal público (Sprint 9). El editor no accede al área privada. */
export default function Contenidos() {
  const router = useRouter();
  const d = useDatos("contenidos", contenidos.listar);
  return (
    <>
      <EncabezadoPagina
        titulo="Contenidos del portal"
        subtitulo="Escribe con calma en borrador y publica cuando esté listo."
        acciones={
          <BotonEnlace href="/editor/contenidos/nuevo" icono={<FilePlus2 className="size-4" />}>
            Nuevo contenido
          </BotonEnlace>
        }
      />
      <Tarjeta sinRelleno>
        <ConEstados
          cargando={d.cargando}
          error={d.error}
          datos={d.datos}
          reintentar={d.recargar}
          esqueleto={<EsqueletoTabla />}
          vacio={{ cuando: (x) => !x.contenidos.length, titulo: "Aún no hay contenidos" }}
        >
          {(x) => (
            <Tabla
              etiqueta="Contenidos"
              filas={x.contenidos}
              claveFila={(c) => c.id}
              alPulsar={(c) => router.push(`/editor/contenidos/${c.id}`)}
              columnas={[
                {
                  clave: "t",
                  titulo: "Título",
                  celda: (c) => (
                    <div>
                      <p className="font-medium">{c.borrador.titulo}</p>
                      <p className="font-mono text-xs text-tenue">/{c.slug}</p>
                    </div>
                  ),
                },
                { clave: "tipo", titulo: "Tipo", celda: (c) => TIPO[c.tipo], secundaria: true },
                {
                  clave: "e",
                  titulo: "Estado",
                  celda: (c) => (
                    <span className="flex flex-wrap gap-1.5">
                      {c.publicado ? <Insignia tono="exito">Publicado</Insignia> : <Insignia>Borrador</Insignia>}
                      {c.publicado && c.tieneCambiosSinPublicar && <Insignia tono="aviso">Cambios sin publicar</Insignia>}
                    </span>
                  ),
                },
                {
                  clave: "a",
                  titulo: "Actualizado",
                  celda: (c) => <span className="text-tenue">{haceCuanto(c.actualizadoEn)}</span>,
                  secundaria: true,
                },
              ]}
            />
          )}
        </ConEstados>
      </Tarjeta>
    </>
  );
}
