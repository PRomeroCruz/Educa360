"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Reserva } from "@/components/reserva";
import { EncabezadoPagina } from "@/components/ui/pagina";

function Contenido() {
  const params = useSearchParams();
  return (
    <Reserva
      paraAdministracion
      volver="/administracion/citas"
      fechaInicial={params.get("fecha") ?? undefined}
      profesionalInicial={params.get("profesional") ?? undefined}
    />
  );
}

export default function NuevaCitaAdministracion() {
  return (
    <>
      <EncabezadoPagina
        titulo="Nueva cita"
        subtitulo="Las citas creadas por administración quedan confirmadas directamente."
        volver={{ href: "/administracion/citas", texto: "Citas" }}
      />
      <Suspense>
        <Contenido />
      </Suspense>
    </>
  );
}
