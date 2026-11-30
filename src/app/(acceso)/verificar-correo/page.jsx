"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MailWarning } from "lucide-react";
import { api } from "@/lib/api";
import { useSesion } from "@/lib/sesion";
import { usaEmuladores } from "@/lib/firebase";
import { Aviso, Boton } from "@/components/ui/base";
import { destinoTrasLogin } from "@/dominio/roles";

export default function PaginaVerificar() {
  const router = useRouter();
  const { estado, refrescar, cerrarSesion } = useSesion();
  const [mensaje, setMensaje] = useState(null);
  const [comprobando, setComprobando] = useState(false);
  const [reenviando, setReenviando] = useState(false);

  async function comprobar() {
    setComprobando(true);
    const perfil = await refrescar(true);
    setComprobando(false);
    if (perfil?.emailVerificado) {
      router.replace(perfil.segundoFactor.requerido ? "/segundo-factor" : destinoTrasLogin(perfil.rol, null));
    } else {
      setMensaje({ tono: "aviso", texto: "Todavía no consta como confirmado. Abre el enlace del correo y vuelve a probar." });
    }
  }

  async function reenviar() {
    setReenviando(true);
    try {
      const r = await api("/api/registro/reenviar", "POST");
      setMensaje({ tono: "exito", texto: r.mensaje });
    } catch (e) {
      setMensaje({ tono: "peligro", texto: e instanceof Error ? e.message : "No se ha podido reenviar." });
    } finally {
      setReenviando(false);
    }
  }

  if (estado.tipo === "anonimo") {
    return (
      <>
        <h1 className="text-2xl font-semibold tracking-tight">Confirma tu correo</h1>
        <p className="mt-2 text-sm text-tenue">Entra con tu cuenta para reenviar el correo de confirmación.</p>
        <Boton className="mt-6 w-full" tamano="lg" onClick={() => router.push("/acceso")}>
          Ir a la entrada
        </Boton>
      </>
    );
  }

  return (
    <div className="text-center">
      <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
        <MailWarning className="size-7" aria-hidden />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">Falta confirmar tu correo</h1>
      <p className="mt-2 text-sm leading-relaxed text-tenue">
        Te enviamos un enlace al registrarte. Ábrelo y después pulsa «Ya lo he confirmado». Sin este paso no se puede entrar al área
        privada.
      </p>
      {usaEmuladores && (
        <p className="mt-3 text-xs text-tenue">
          En desarrollo, el correo está en{" "}
          <a href="/dev/correos" target="_blank" className="font-semibold text-marca-600 underline">
            la bandeja de desarrollo
          </a>
          .
        </p>
      )}
      {mensaje && (
        <div className="mt-5 text-left">
          <Aviso tono={mensaje.tono}>{mensaje.texto}</Aviso>
        </div>
      )}
      <div className="mt-6 space-y-2">
        <Boton className="w-full" tamano="lg" cargando={comprobando} onClick={() => void comprobar()}>
          Ya lo he confirmado
        </Boton>
        <Boton className="w-full" variante="secundario" cargando={reenviando} onClick={() => void reenviar()}>
          Reenviar el correo
        </Boton>
        <Boton className="w-full" variante="fantasma" onClick={() => void cerrarSesion()}>
          Salir
        </Boton>
      </div>
    </div>
  );
}
