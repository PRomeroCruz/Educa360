"use client";

import { useParams } from "next/navigation";
import { contenidos } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { BotonEnlace } from "@/components/ui/base";
import { ConEstados, Esqueleto } from "@/components/ui/estados";
import { VistaContenido } from "@/components/editor-contenido";

export default function PaginaInformacion() {
  const { slug } = useParams();
  const d = useDatos("portal", contenidos.portal);
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <ConEstados
        cargando={d.cargando}
        error={d.error}
        datos={d.datos}
        reintentar={d.recargar}
        esqueleto={<Esqueleto className="h-96 rounded-2xl" />}
      >
        {(x) => {
          const c = x.contenidos.find((y) => y.slug === slug);
          if (!c)
            return (
              <div className="py-16 text-center">
                <h1 className="text-xl font-semibold">Esta página no existe</h1>
                <BotonEnlace href="/" variante="secundario" className="mt-6">
                  Ir a la portada
                </BotonEnlace>
              </div>
            );
          return <VistaContenido {...c} />;
        }}
      </ConEstados>
    </div>
  );
}
