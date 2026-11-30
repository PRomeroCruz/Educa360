"use client";

import { useParams } from "next/navigation";
import { contenidos } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { ConEstados, Esqueleto } from "@/components/ui/estados";
import { EditorContenido } from "@/components/editor-contenido";
import { EncabezadoPagina } from "@/components/ui/pagina";

export default function EditarContenido() {
  const { id } = useParams();
  const d = useDatos(`contenido-${id}`, () => contenidos.obtener(id));
  return (
    <>
      <EncabezadoPagina
        titulo={d.datos?.contenido.borrador.titulo ?? "Editar contenido"}
        volver={{ href: "/editor/contenidos", texto: "Contenidos" }}
      />
      <ConEstados
        cargando={d.cargando}
        error={d.error}
        datos={d.datos}
        reintentar={d.recargar}
        esqueleto={<Esqueleto className="h-96 rounded-2xl" />}
      >
        {(x) => <EditorContenido key={x.contenido.id} contenido={x.contenido} />}
      </ConEstados>
    </>
  );
}
