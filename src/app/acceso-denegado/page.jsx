"use client";

import { ShieldOff } from "lucide-react";
import { BotonEnlace } from "@/components/ui/base";
import { useSesion } from "@/lib/sesion";
import { INICIO_ROL } from "@/dominio/roles";

/** Pantalla neutra: no dice qué hay detrás ni muestra ningún dato (Sprint 5). */
export default function AccesoDenegado() {
  const { perfil } = useSesion();
  return (
    <main id="contenido" className="flex min-h-dvh items-center justify-center px-5">
      <div className="max-w-sm text-center animate-entrar">
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl border border-borde bg-superficie text-tenue">
          <ShieldOff className="size-6" aria-hidden />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">No tienes permiso para ver esta página</h1>
        <p className="mt-2 text-sm leading-relaxed text-tenue">
          Tu perfil no da acceso a esta sección. Si crees que deberías poder entrar, habla con la clínica.
        </p>
        <BotonEnlace href={perfil ? INICIO_ROL[perfil.rol] : "/acceso"} className="mt-6">
          {perfil ? "Volver a mi inicio" : "Ir a la entrada"}
        </BotonEnlace>
      </div>
    </main>
  );
}
