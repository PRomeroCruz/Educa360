"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import { api, ErrorCliente } from "@/lib/api";
import { useSesion } from "@/lib/sesion";
import { usaEmuladores } from "@/lib/firebase";
import { useDatos } from "@/lib/usar-datos";
import { Aviso, Boton } from "@/components/ui/base";
import { CodigosRespaldo } from "@/components/codigos-respaldo";
import { Cargando, EstadoError } from "@/components/ui/estados";
import { destinoTrasLogin } from "@/dominio/roles";
import { cx } from "@/lib/cx";
import { MODO_DEMO } from "@/lib/demo";

/** Demo pública: muestra el código actual de la cuenta de prueba (ver /api/demo/codigo). */
function CodigoDemo({ usar }) {
  const [vuelta, setVuelta] = useState(0);
  const d = useDatos(`demo-codigo-${vuelta}`, () => api("/api/demo/codigo"));
  useEffect(() => {
    const t = setTimeout(() => setVuelta((v) => v + 1), ((d.datos?.caducaEnSegundos ?? 30) + 1) * 1000);
    return () => clearTimeout(t);
  }, [d.datos]);
  if (!d.datos) return null;
  return (
    <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-center text-sm dark:border-amber-800 dark:bg-amber-950/30">
      <p className="text-xs text-amber-900/80 dark:text-amber-200/80">Demo: tu código ahora mismo es</p>
      <button
        type="button"
        onClick={() => usar(d.datos.codigo)}
        className="mt-1 font-mono text-2xl font-semibold tracking-[0.3em] text-amber-950 hover:underline dark:text-amber-100"
        title="Pulsa para escribirlo"
      >
        {d.datos.codigo}
      </button>
      <p className="text-[11px] text-amber-900/70 dark:text-amber-200/70">Cambia en {d.datos.caducaEnSegundos} s · pulsa para usarlo</p>
    </div>
  );
}

function Contenido() {
  const router = useRouter();
  const volver = useSearchParams().get("volver");
  const { estado, refrescar, cerrarSesion } = useSesion();
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  // Modo "código de respaldo" para quien ha perdido el móvil.
  const [respaldo, setRespaldo] = useState(false);
  // Códigos recién creados al activar: se enseñan antes de continuar.
  const [nuevosCodigos, setNuevosCodigos] = useState(null);
  const [perfilTras, setPerfilTras] = useState(null);
  const entrada = useRef(null);
  const datos = useDatos(estado.tipo === "autenticado" ? "2fa" : null, () => api("/api/segundo-factor"));

  useEffect(() => {
    if (estado.tipo === "anonimo") router.replace("/acceso");
    if (nuevosCodigos) return;
    if (estado.tipo === "autenticado" && (!estado.perfil.segundoFactor.requerido || estado.perfil.segundoFactor.verificado)) {
      router.replace(destinoTrasLogin(estado.perfil.rol, volver));
    }
  }, [estado, router, volver, nuevosCodigos]);

  async function verificar(e) {
    e.preventDefault();
    if (respaldo ? !/^[A-Z0-9]{4}-?[A-Z0-9]{4}$/.test(codigo) : !/^\d{6}$/.test(codigo)) {
      return setError(respaldo ? "Un código de respaldo tiene 8 caracteres, como ABCD-2345." : "Escribe los 6 dígitos que muestra la aplicación.");
    }
    setEnviando(true);
    setError("");
    try {
      const r = await api("/api/segundo-factor", "POST", { codigo });
      if (r?.codigosRespaldo) {
        // Primero se enseñan los códigos; la redirección espera a que el usuario los guarde.
        setNuevosCodigos(r.codigosRespaldo);
        setPerfilTras(await refrescar(true));
        return;
      }
      const perfil = await refrescar(true);
      if (perfil) router.replace(destinoTrasLogin(perfil.rol, volver));
    } catch (err) {
      setError(err instanceof ErrorCliente ? err.message : "No se ha podido comprobar el código.");
      setCodigo("");
      entrada.current?.focus();
    } finally {
      setEnviando(false);
    }
  }

  if (nuevosCodigos) {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-marca-50 text-marca-600 dark:bg-marca-900/40 dark:text-marca-300">
          <KeyRound className="size-6" aria-hidden />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Guarda tus códigos de respaldo</h1>
        <p className="mt-1.5 mb-5 text-sm leading-relaxed text-tenue">
          Si pierdes el móvil, podrás entrar con uno de estos códigos. Cada uno sirve una sola vez y no volverán a mostrarse.
        </p>
        <CodigosRespaldo codigos={nuevosCodigos} email={perfilTras?.email} />
        <Boton
          className="mt-6 w-full"
          tamano="lg"
          onClick={() => router.replace(destinoTrasLogin(perfilTras?.rol ?? estado.perfil?.rol, volver))}
        >
          Ya los he guardado, continuar
        </Boton>
      </>
    );
  }

  if (datos.error) return <EstadoError error={datos.error} reintentar={datos.recargar} />;
  if (!datos.datos) return <Cargando />;
  const alta = datos.datos.alta;

  return (
    <>
      <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-marca-50 text-marca-600 dark:bg-marca-900/40 dark:text-marca-300">
        <ShieldCheck className="size-6" aria-hidden />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">
        {alta ? "Activa la verificación en dos pasos" : "Verificación en dos pasos"}
      </h1>
      <p className="mt-1.5 text-sm leading-relaxed text-tenue">
        {alta
          ? "Tu perfil puede ver información clínica, así que además de la contraseña te pediremos un código de tu móvil."
          : respaldo
            ? "Escribe uno de los códigos de respaldo que guardaste al activar la verificación."
            : "Abre tu aplicación de códigos y escribe el código de 6 dígitos de Educa360."}
      </p>

      {alta && (
        <ol className="mt-6 space-y-4 text-sm">
          <li className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-superficie-2 text-xs font-semibold">1</span>
            <span className="text-suave">Instala una aplicación de códigos (Google Authenticator, Microsoft Authenticator o similar).</span>
          </li>
          <li className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-superficie-2 text-xs font-semibold">2</span>
            <div className="text-suave">
              Escanea este código QR:
              <img
                src={alta.qr}
                alt="Código QR para añadir Educa360 a tu aplicación de códigos"
                className="mt-3 size-44 rounded-xl border border-borde bg-white p-2"
              />
              <p className="mt-2 text-xs">
                ¿No puedes escanearlo? Escribe esta clave:
                <code className="mt-1 block select-all rounded-lg bg-superficie-2 px-2 py-1.5 font-mono text-[13px] tracking-wider text-texto">
                  {alta.secreto}
                </code>
              </p>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-superficie-2 text-xs font-semibold">3</span>
            <span className="text-suave">Escribe el código que aparece en la aplicación.</span>
          </li>
        </ol>
      )}

      <form onSubmit={verificar} noValidate className="mt-6 space-y-4">
        {error && <Aviso tono="peligro">{error}</Aviso>}
        <div>
          <label htmlFor="codigo" className="mb-1.5 block text-[13px] font-medium">
            {respaldo ? "Código de respaldo" : "Código de verificación"}
          </label>
          <input
            ref={entrada}
            id="codigo"
            key={respaldo ? "respaldo" : "app"}
            inputMode={respaldo ? "text" : "numeric"}
            autoComplete={respaldo ? "off" : "one-time-code"}
            autoCapitalize={respaldo ? "characters" : undefined}
            spellCheck={false}
            maxLength={respaldo ? 9 : 6}
            placeholder={respaldo ? "ABCD-2345" : undefined}
            value={codigo}
            onChange={(e) =>
              setCodigo(respaldo ? e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "") : e.target.value.replace(/\D/g, ""))
            }
            autoFocus
            className={cx(
              "h-14 w-full rounded-xl border border-borde bg-superficie text-center font-mono tabular placeholder:text-tenue/50 focus:border-marca-500 focus:outline-none focus:ring-4 focus:ring-marca-500/15",
              respaldo ? "text-xl tracking-[0.25em]" : "text-2xl tracking-[0.5em]",
            )}
            aria-describedby="ayuda-codigo"
          />
          <p id="ayuda-codigo" className="mt-1.5 flex items-center gap-1.5 text-xs text-tenue">
            {respaldo ? (
              <>
                <KeyRound className="size-3.5" aria-hidden /> Cada código de respaldo solo se puede usar una vez.
              </>
            ) : (
              <>
                <Smartphone className="size-3.5" aria-hidden /> El código cambia cada 30 segundos.
              </>
            )}
          </p>
        </div>
        <Boton type="submit" className="w-full" tamano="lg" cargando={enviando}>
          Verificar
        </Boton>
        {!alta && (
          <button
            type="button"
            onClick={() => {
              setRespaldo((v) => !v);
              setCodigo("");
              setError("");
            }}
            className="w-full text-center text-sm font-medium text-marca-600 hover:underline dark:text-marca-300"
          >
            {respaldo ? "Usar el código de la aplicación" : "¿Has perdido el móvil? Usa un código de respaldo"}
          </button>
        )}
        <Boton variante="fantasma" className="w-full" onClick={() => void cerrarSesion()}>
          Usar otra cuenta
        </Boton>
      </form>
      {MODO_DEMO && <CodigoDemo usar={(c) => setCodigo(c)} />}
      {usaEmuladores && (
        <p className="mt-4 text-center text-xs text-tenue">
          Desarrollo: los códigos actuales de las cuentas de prueba están en{" "}
          <a href="/dev/correos" target="_blank" className="font-semibold text-marca-600 underline">
            /dev/correos
          </a>
          .
        </p>
      )}
    </>
  );
}

export default function PaginaSegundoFactor() {
  return (
    <Suspense>
      <Contenido />
    </Suspense>
  );
}
