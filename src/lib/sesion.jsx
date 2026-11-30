"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { onIdTokenChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";
import { alPerderSesion, api, ErrorCliente } from "./api";
import { vaciarCacheDatos } from "./usar-datos";

const ContextoSesion = createContext(null);

/** Minutos sin actividad tras los que se cierra la sesión (datos sanitarios). */
const INACTIVIDAD_MIN = 30;

export function ProveedorSesion({ children }) {
  const [estado, setEstado] = useState({ tipo: "cargando" });
  const router = useRouter();
  const ruta = usePathname();
  const rutaRef = useRef(ruta);
  rutaRef.current = ruta;

  const cargarPerfil = useCallback(async (usuario) => {
    try {
      const perfil = await api("/api/sesion");
      setEstado({ tipo: "autenticado", usuario, perfil });
      return perfil;
    } catch (e) {
      const mensaje = e instanceof ErrorCliente ? e.message : "No se ha podido cargar tu perfil.";
      setEstado({ tipo: "sin_perfil", usuario, mensaje });
      return null;
    }
  }, []);

  useEffect(() => {
    return onIdTokenChanged(auth, (usuario) => {
      if (!usuario) {
        vaciarCacheDatos();
        setEstado({ tipo: "anonimo" });
      } else void cargarPerfil(usuario);
    });
  }, [cargarPerfil]);

  const cerrarSesion = useCallback(
    async (motivo = "salir") => {
      await signOut(auth);
      vaciarCacheDatos();
      const volver = rutaRef.current && motivo !== "salir" ? `&volver=${encodeURIComponent(rutaRef.current)}` : "";
      router.replace(motivo === "salir" ? "/acceso" : `/acceso?motivo=${motivo}${volver}`);
    },
    [router],
  );

  // La sesión caducada se detecta en un solo sitio: aquí (Sprint 5).
  useEffect(() => {
    alPerderSesion((codigo) => {
      if (codigo === "SEGUNDO_FACTOR") router.push("/segundo-factor");
      else void cerrarSesion("caducada");
    });
  }, [router, cerrarSesion]);

  // Cierre por inactividad.
  useEffect(() => {
    if (estado.tipo !== "autenticado") return;
    let temporizador;
    const reiniciar = () => {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => void cerrarSesion("inactividad"), INACTIVIDAD_MIN * 60_000);
    };
    const eventos = ["mousedown", "keydown", "touchstart", "scroll"];
    eventos.forEach((e) => window.addEventListener(e, reiniciar, { passive: true }));
    reiniciar();
    return () => {
      clearTimeout(temporizador);
      eventos.forEach((e) => window.removeEventListener(e, reiniciar));
    };
  }, [estado.tipo, cerrarSesion]);

  const refrescar = useCallback(
    async (forzarToken = false) => {
      const usuario = auth.currentUser;
      if (!usuario) return null;
      if (forzarToken) await usuario.getIdToken(true);
      await usuario.reload();
      return cargarPerfil(usuario);
    },
    [cargarPerfil],
  );

  const perfil = estado.tipo === "autenticado" ? estado.perfil : null;
  return <ContextoSesion.Provider value={{ estado, perfil, refrescar, cerrarSesion }}>{children}</ContextoSesion.Provider>;
}

export function useSesion() {
  const c = useContext(ContextoSesion);
  if (!c) throw new Error("useSesion fuera de ProveedorSesion");
  return c;
}

/** Perfil garantizado dentro del portal (el layout ya ha comprobado la sesión). */
export function usePerfil() {
  const { perfil } = useSesion();
  if (!perfil) throw new Error("usePerfil sin sesión");
  return perfil;
}
