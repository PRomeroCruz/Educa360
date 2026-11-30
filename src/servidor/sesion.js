import "server-only";
import { adminAuth, db } from "./firebase";
import { ErrorApi } from "./errores";
import { esRol, requiereSegundoFactor } from "@/dominio/roles";

/**
 * Caché de perfiles en memoria (20 s). Evita leer `usuarios` y `profesionales` en
 * CADA petición: una pantalla que hace 4 llamadas pasa de 8 lecturas a 2.
 * Es seguro porque al cambiar el rol o desactivar una cuenta se revocan sus
 * tokens, y verifyIdToken(…, true) lo detecta sin pasar por esta caché.
 */
const cachePerfiles = new Map();
const TTL_PERFIL_MS = 20_000;

export function olvidarPerfil(uid) {
  cachePerfiles.delete(uid);
}

async function leerPerfil(uid) {
  const enCache = cachePerfiles.get(uid);
  if (enCache && enCache.hasta > Date.now()) return enCache;
  const snap = await db.collection("usuarios").doc(uid).get();
  const datos = snap.data();
  let esTutor = false;
  if (datos?.rol === "profesional") {
    const prof = await db.collection("profesionales").doc(uid).get();
    esTutor = prof.get("esTutor") === true;
  }
  const perfil = { datos, esTutor, hasta: Date.now() + TTL_PERFIL_MS };
  if (cachePerfiles.size > 5000) cachePerfiles.clear();
  cachePerfiles.set(uid, perfil);
  return perfil;
}

/**
 * Comprueba la sesión en el servidor en cada petición (Sprint 5).
 * El rol sale del documento `usuarios/{uid}`, que solo escribe el servidor;
 * nunca de lo que envíe el navegador.
 */
export async function obtenerSesion(req) {
  const cabecera = req.headers.get("authorization") ?? "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : "";
  if (!token) throw new ErrorApi("NO_AUTENTICADO", "Inicia sesión para continuar.");

  let decodificado;
  try {
    decodificado = await adminAuth.verifyIdToken(token, true);
  } catch (e) {
    const codigo = e.code ?? "";
    if (codigo === "auth/user-disabled") throw new ErrorApi("PROHIBIDO", "Esta cuenta está desactivada.");
    throw new ErrorApi("SESION_CADUCADA", "Tu sesión ha caducado. Vuelve a iniciar sesión.");
  }

  const { datos, esTutor } = await leerPerfil(decodificado.uid);
  if (!datos || !esRol(datos.rol)) throw new ErrorApi("PROHIBIDO", "Tu cuenta no tiene un perfil asignado.");
  if (datos.activo === false) throw new ErrorApi("PROHIBIDO", "Esta cuenta está desactivada.");

  const rol = datos.rol;

  const mfaAt = typeof decodificado.mfaAt === "number" ? decodificado.mfaAt : 0;
  const authTime = typeof decodificado.auth_time === "number" ? decodificado.auth_time : Infinity;

  return {
    uid: decodificado.uid,
    email: decodificado.email ?? datos.email,
    rol,
    nombre: `${datos.nombre} ${datos.apellidos}`.trim(),
    pacienteId: datos.pacienteId ?? null,
    esTutor,
    emailVerificado: decodificado.email_verified === true,
    segundoFactor: {
      requerido: requiereSegundoFactor(rol),
      // El segundo factor vale para el inicio de sesión en que se verificó.
      verificado: mfaAt >= authTime,
    },
  };
}

/** Sesión válida con uno de los roles indicados; si no, error 401/403. */
export async function exigir(req, opciones = {}) {
  const sesion = await obtenerSesion(req);
  if (!sesion.emailVerificado) throw new ErrorApi("PROHIBIDO", "Confirma tu correo antes de continuar.");
  if (opciones.roles && !opciones.roles.includes(sesion.rol)) {
    throw new ErrorApi("PROHIBIDO", "No tienes permiso para acceder a esta información.");
  }
  if (opciones.segundoFactor !== false && sesion.segundoFactor.requerido && !sesion.segundoFactor.verificado) {
    throw new ErrorApi("SEGUNDO_FACTOR", "Introduce el código de verificación para continuar.");
  }
  return sesion;
}

export function exigirPaciente(sesion) {
  if (!sesion.pacienteId) throw new ErrorApi("PROHIBIDO", "Tu cuenta no tiene una ficha de paciente asociada.");
  return sesion.pacienteId;
}
