/**
 * Los seis perfiles de Educa360 y lo que cada uno puede hacer.
 * Fuente: matriz de permisos (Sprint 3). El servidor y las reglas de Firestore
 * aplican estos permisos; el cliente solo los usa para pintar menús.
 */

export const ROLES = ["paciente", "profesional", "administracion", "admin_sistema", "alumno", "editor"];

/** @typedef {"paciente" | "profesional" | "administracion" | "admin_sistema" | "alumno" | "editor"} Rol */

export const NOMBRE_ROL = {
  paciente: "Paciente",
  profesional: "Profesional sanitario",
  administracion: "Administración",
  admin_sistema: "Administrador del sistema",
  alumno: "Alumno en prácticas",
  editor: "Editor de contenidos",
};

/** Perfiles que leen contenido clínico y por eso necesitan segundo factor (Sprint 5). */
export const ROLES_CON_SEGUNDO_FACTOR = ["profesional", "alumno"];

export function esRol(valor) {
  return typeof valor === "string" && ROLES.includes(valor);
}

export function requiereSegundoFactor(rol) {
  return ROLES_CON_SEGUNDO_FACTOR.includes(rol);
}

/** Página de inicio del portal para cada rol. */
export const INICIO_ROL = {
  paciente: "/panel",
  profesional: "/panel",
  administracion: "/panel",
  admin_sistema: "/sistema/auditoria",
  alumno: "/alumno/casos",
  editor: "/editor/contenidos",
};

/**
 * Qué roles pueden entrar en cada sección del portal (primer segmento de la ruta).
 * Es solo para la navegación: cada API vuelve a comprobarlo en el servidor.
 */
export const ACCESO_SECCION = {
  panel: ["paciente", "profesional", "administracion"],
  paciente: ["paciente"],
  profesional: ["profesional"],
  administracion: ["administracion"],
  sistema: ["admin_sistema"],
  alumno: ["alumno"],
  editor: ["editor"],
  mensajes: ["paciente", "profesional"],
  notificaciones: [...ROLES],
  cuenta: [...ROLES],
  informe: ["paciente"],
};

export function puedeEntrar(rol, ruta) {
  const seccion = ruta.split("/").filter(Boolean)[0] ?? "";
  const permitidos = ACCESO_SECCION[seccion];
  return permitidos ? permitidos.includes(rol) : false;
}

/** Destino seguro tras iniciar sesión: solo rutas internas a las que el rol puede entrar. */
export function destinoTrasLogin(rol, solicitado) {
  if (solicitado && solicitado.startsWith("/") && !solicitado.startsWith("//") && puedeEntrar(rol, solicitado)) {
    return solicitado;
  }
  return INICIO_ROL[rol];
}
