"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSesion } from "@/lib/sesion";
import { puedeEntrar } from "@/dominio/roles";
import { MarcoPortal } from "@/components/layout/portal";
import { Cargando } from "@/components/ui/estados";
import { Aviso, Boton } from "@/components/ui/base";

/**
 * Guardia del portal. Decide a dónde va cada persona según su sesión.
 * Es solo comodidad de navegación: la protección real está en la API y en las reglas.
 */
export default function LayoutPortal({ children }) {
  const { estado, cerrarSesion } = useSesion();
  const ruta = usePathname();
  const router = useRouter();

  const destino = (() => {
    if (estado.tipo === "anonimo") return `/acceso?volver=${encodeURIComponent(ruta)}`;
    if (estado.tipo !== "autenticado") return null;
    const p = estado.perfil;
    if (!p.emailVerificado) return "/verificar-correo";
    if (p.segundoFactor.requerido && !p.segundoFactor.verificado) return `/segundo-factor?volver=${encodeURIComponent(ruta)}`;
    if (!puedeEntrar(p.rol, ruta)) return "/acceso-denegado";
    return null;
  })();

  useEffect(() => {
    if (destino) router.replace(destino);
  }, [destino, router]);

  if (estado.tipo === "sin_perfil") {
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <Aviso tono="peligro" titulo="No se ha podido abrir tu sesión">
          {estado.mensaje}
        </Aviso>
        <Boton className="mt-4" variante="secundario" onClick={() => void cerrarSesion()}>
          Volver a la entrada
        </Boton>
      </div>
    );
  }

  if (estado.tipo !== "autenticado" || destino) {
    return <Cargando texto="Comprobando tu sesión…" className="min-h-dvh" />;
  }

  return <MarcoPortal>{children}</MarcoPortal>;
}
