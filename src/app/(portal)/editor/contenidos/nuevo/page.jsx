"use client";

import { EditorContenido } from "@/components/editor-contenido";
import { EncabezadoPagina } from "@/components/ui/pagina";

export default function NuevoContenido() {
  return (
    <>
      <EncabezadoPagina titulo="Nuevo contenido" volver={{ href: "/editor/contenidos", texto: "Contenidos" }} />
      <EditorContenido />
    </>
  );
}
