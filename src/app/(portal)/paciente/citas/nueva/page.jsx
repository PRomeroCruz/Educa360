"use client";

import { Reserva } from "@/components/reserva";
import { EncabezadoPagina } from "@/components/ui/pagina";

export default function NuevaCitaPaciente() {
  return (
    <>
      <EncabezadoPagina
        titulo="Pedir cita"
        subtitulo="Elige el servicio, el profesional y la hora que mejor te venga."
        volver={{ href: "/paciente/citas", texto: "Mis citas" }}
      />
      <Reserva volver="/paciente/citas" />
    </>
  );
}
