"use client";

/**
 * Capa común de acceso a datos (Sprint 4). Cada pantalla usa estas funciones;
 * ninguna llama a la base de datos ni a la API con rutas sueltas.
 */
import { api, qs } from "../api";

export const catalogo = {
  publico: () => api("/api/catalogo"),
  completo: () => api("/api/catalogo?todo=1"),
  crear: (tipo, datos) => api(`/api/catalogo/${tipo}`, "POST", datos),
  editar: (tipo, id, datos) => api(`/api/catalogo/${tipo}/${id}`, "PATCH", datos),
};

export const profesionales = {
  listar: () => api("/api/profesionales"),
  crear: (datos) => api("/api/profesionales", "POST", datos),
  editar: (id, datos) => api(`/api/profesionales/${id}`, "PATCH", datos),
};

export const agendas = {
  listar: (profesionalId) => api(`/api/agendas${qs({ profesionalId })}`),
  crear: (datos) => api("/api/agendas", "POST", datos),
  retirar: (id) => api(`/api/agendas/${id}`, "DELETE"),
  bloqueos: () => api("/api/bloqueos"),
  crearBloqueo: (datos) => api("/api/bloqueos", "POST", datos),
  borrarBloqueo: (id) => api(`/api/bloqueos/${id}`, "DELETE"),
};

export const citas = {
  listar: (f = {}) => api(`/api/citas${qs({ ...f })}`),
  huecos: (profesionalId, desde, hasta, sedeId) => api(`/api/huecos${qs({ profesionalId, desde, hasta, sedeId })}`),
  reservar: (datos) => api("/api/citas", "POST", datos),
  cancelar: (id, motivo = "") => api(`/api/citas/${id}`, "PATCH", { accion: "cancelar", motivo }),
  confirmar: (id) => api(`/api/citas/${id}`, "PATCH", { accion: "confirmar" }),
  asistencia: (id, estado) => api(`/api/citas/${id}`, "PATCH", { accion: "asistencia", estado }),
  mover: (id, inicio, sedeId) => api(`/api/citas/${id}`, "PATCH", { accion: "mover", inicio, sedeId }),
};

export const pacientes = {
  /** Profesional: sus pacientes. Administración: primera página (25). */
  listar: () => api("/api/pacientes"),
  /** Administración: búsqueda y paginación en el servidor. */
  buscar: (q, despues) => api(`/api/pacientes${qs({ q, despues })}`),
  crear: (datos) => api("/api/pacientes", "POST", datos),
  expediente: (id) => api(`/api/pacientes/${id}`),
  fichaAdministrativa: (id) => api(`/api/pacientes/${id}`),
  editar: (id, datos) => api(`/api/pacientes/${id}`, "PATCH", datos),
  accesoExcepcional: (id, motivo) => api(`/api/pacientes/${id}/acceso-excepcional`, "POST", { motivo }),
};

export const miCuenta = {
  perfil: () => api("/api/paciente/perfil"),
  guardarPerfil: (datos) => api("/api/paciente/perfil", "PATCH", datos),
  historia: () => api("/api/paciente/historia"),
  accesos: () => api("/api/paciente/accesos"),
  exportar: () => api("/api/paciente/exportar"),
};

export const actos = {
  crear: (pacienteId, citaId) => api("/api/actos", "POST", { pacienteId, citaId: citaId ?? null }),
  guardar: (id, datos) => api(`/api/actos/${id}`, "PATCH", datos),
  firmar: (id) => api(`/api/actos/${id}/firmar`, "POST"),
  adenda: (id, texto) => api(`/api/actos/${id}/adendas`, "POST", { texto }),
};

export const solicitudes = {
  listar: () => api("/api/solicitudes"),
  crear: (datos) => api("/api/solicitudes", "POST", datos),
  marcarEnCurso: (id) => api(`/api/solicitudes/${id}`, "PATCH", { accion: "en_curso" }),
  resultado: (id, resultado) => api(`/api/solicitudes/${id}`, "PATCH", { accion: "resultado", resultado }),
  informar: (id, informe) => api(`/api/solicitudes/${id}`, "PATCH", { accion: "informar", informe }),
  publicar: (id) => api(`/api/solicitudes/${id}`, "PATCH", { accion: "publicar" }),
};

export const usuarios = {
  listar: () => api("/api/usuarios"),
  crear: (datos) => api("/api/usuarios", "POST", datos),
  cambiar: (uid, datos) => api(`/api/usuarios/${uid}`, "PATCH", datos),
};

export const auditoria = {
  consultar: (f) =>
    api(
      `/api/auditoria${qs({ ...f, soloExcepcionales: f.soloExcepcionales ? "1" : undefined, soloDenegados: f.soloDenegados ? "1" : undefined })}`,
    ),
};

export const contenidos = {
  listar: () => api("/api/contenidos"),
  obtener: (id) => api(`/api/contenidos/${id}`),
  crear: (datos) => api("/api/contenidos", "POST", datos),
  guardar: (id, datos) => api(`/api/contenidos/${id}`, "PATCH", datos),
  publicar: (id) => api(`/api/contenidos/${id}`, "POST", { accion: "publicar" }),
  retirar: (id) => api(`/api/contenidos/${id}`, "POST", { accion: "retirar" }),
  portal: () => api("/api/portal"),
};

export const formacion = {
  tutor: () => api("/api/formacion"),
  crearCaso: (pacienteId, titulo) => api("/api/formacion/casos", "POST", { pacienteId, titulo }),
  asignar: (datos) => api("/api/formacion/asignaciones", "POST", datos),
  revocar: (id) => api(`/api/formacion/asignaciones/${id}`, "DELETE"),
  misCasos: () => api("/api/formacion/mis-casos"),
  caso: (asignacionId) => api(`/api/formacion/mis-casos/${asignacionId}`),
};

// ---------- Mensajes ----------

export const mensajes = {
  conversaciones: () => api("/api/mensajes"),
  iniciar: (datos) => api("/api/mensajes", "POST", datos),
  leer: (id) => api(`/api/mensajes/${id}`),
  enviar: (id, texto) => api(`/api/mensajes/${id}`, "POST", { texto }),
  cambiarEstado: (id, estado) => api(`/api/mensajes/${id}`, "PATCH", { estado }),
};
