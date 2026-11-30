/**
 * Modelo de datos de Educa360 tal como lo devuelve la API (fechas en ISO 8601).
 * En Firestore las fechas se guardan como Timestamp; la conversión la hace el servidor.
 *
 * Los tipos están documentados con JSDoc: Visual Studio Code los usa para
 * autocompletar y avisar, aunque el proyecto sea JavaScript.
 */

/** @typedef {string} ISO */

/** @typedef {import("./roles.js").Rol} Rol */

/**
 * @typedef {Object} Usuario
 * @property {string} uid
 * @property {string} nombre
 * @property {string} apellidos
 * @property {string} email
 * @property {string | null} [telefono]
 * @property {Rol} rol
 * @property {boolean} activo
 * @property {string | null} [pacienteId]
 * @property {string} [creadoEn]
 */

/**
 * @typedef {Object} Paciente
 * @property {string} id
 * @property {string | null} uid
 * @property {string} nombre
 * @property {string} apellidos
 * @property {string} documento
 * @property {string} fechaNacimiento YYYY-MM-DD
 * @property {string} email
 * @property {string} telefono
 * @property {string} direccion
 * @property {string | null} [contactoEmergencia]
 * @property {"activo" | "inactivo"} estado
 * @property {boolean} identidadVerificada
 * @property {string} [creadoEn]
 */

/**
 * Paciente tal como lo ve el alumno: sin datos identificativos (Sprint 10).
 * @typedef {Object} PacienteEnmascarado
 * @property {string} referencia
 * @property {number | null} anioNacimiento
 * @property {number | null} edad
 */

/**
 * @typedef {Object} Sede
 * @property {string} id
 * @property {string} nombre
 * @property {string} direccion
 * @property {string} telefono
 * @property {string} horario
 * @property {boolean} activa
 */

/**
 * @typedef {Object} Especialidad
 * @property {string} id
 * @property {string} nombre
 * @property {string} descripcion
 * @property {boolean} activa
 */

/**
 * @typedef {Object} Servicio
 * @property {string} id
 * @property {string} nombre
 * @property {string} especialidadId
 * @property {number} duracionMin
 * @property {string} descripcion
 * @property {boolean} activo
 */

/**
 * @typedef {Object} ProfesionalPublico
 * @property {string} id = uid
 * @property {string} titulo Dr. / Dra.
 * @property {string} nombre
 * @property {string} apellidos
 * @property {string[]} especialidadIds
 * @property {string[]} sedeIds
 * @property {string} presentacion
 * @property {boolean} activo
 * @property {boolean} esTutor
 */

/**
 * @typedef {Object} ProfesionalInterno
 * @property {string} id
 * @property {string} numeroColegiado
 * @property {string} telefonoInterno
 * @property {string} notas
 */

/**
 * @typedef {Object} Agenda
 * @property {string} id
 * @property {string} profesionalId
 * @property {string} sedeId
 * @property {number} diaSemana 1 = lunes … 7 = domingo
 * @property {string} inicio HH:mm
 * @property {string} fin HH:mm
 * @property {number} duracionMin
 * @property {boolean} activa
 */

/** @typedef {"vacaciones" | "festivo" | "bloqueo"} TipoBloqueo */

/** @typedef {"global" | "sede" | "profesional"} AlcanceBloqueo */

/**
 * @typedef {Object} Bloqueo
 * @property {string} id
 * @property {TipoBloqueo} tipo
 * @property {AlcanceBloqueo} alcance
 * @property {string | null} [sedeId]
 * @property {string | null} [profesionalId]
 * @property {string} desde YYYY-MM-DD
 * @property {string} hasta YYYY-MM-DD (incluido)
 * @property {string | null} [horaInicio] HH:mm, si solo bloquea una parte del día
 * @property {string | null} [horaFin]
 * @property {string} motivo
 */

export const ESTADOS_CITA = ["pendiente", "confirmada", "atendida", "no_presentado", "cancelada"];

/** @typedef {(typeof ESTADOS_CITA)[number]} EstadoCita */

/**
 * @typedef {Object} Cita
 * @property {string} id
 * @property {string} pacienteId
 * @property {string} [pacienteNombre]
 * @property {string} profesionalId
 * @property {string} [profesionalNombre]
 * @property {string} sedeId
 * @property {string} [sedeNombre]
 * @property {string} servicioId
 * @property {string} [servicioNombre]
 * @property {string} inicio
 * @property {string} fin
 * @property {EstadoCita} estado
 * Motivo de la consulta: dato clínico, la API lo omite para administración.
 * @property {string} [motivo]
 * @property {string} [creadoEn]
 */

/**
 * @typedef {Object} Hueco
 * @property {string} inicio
 * @property {string} fin
 * @property {string} sedeId
 */

/**
 * @typedef {Object} Relacion
 * @property {string} id
 * @property {string} profesionalId
 * @property {string} pacienteId
 * @property {string} desde
 * @property {string | null} hasta
 * @property {"cita" | "manual"} origen
 */

/**
 * @typedef {Object} Diagnostico
 * @property {string} [codigo]
 * @property {string} descripcion
 */

/**
 * @typedef {Object} Adenda
 * @property {string} id
 * @property {string} texto
 * @property {string} autorId
 * @property {string} [autorNombre]
 * @property {string} creadoEn
 */

/**
 * @typedef {Object} ActoClinico
 * @property {string} id
 * @property {string} pacienteId
 * @property {string} profesionalId
 * @property {string} [profesionalNombre]
 * @property {string | null} citaId
 * @property {"borrador" | "firmado"} estado
 * @property {string} motivo
 * @property {string} exploracion
 * @property {string} valoracion
 * @property {string} plan
 * @property {Diagnostico[]} diagnosticos
 * @property {string | null} firmadoEn
 * @property {string} creadoEn
 * @property {string} actualizadoEn
 * @property {Adenda[]} [adendas]
 */

export const ESTADOS_SOLICITUD = ["solicitada", "en_curso", "con_resultado", "informada"];

/** @typedef {(typeof ESTADOS_SOLICITUD)[number]} EstadoSolicitud */

/**
 * @typedef {Object} SolicitudPrueba
 * @property {string} id
 * @property {string} pacienteId
 * @property {string} [pacienteNombre]
 * @property {string} profesionalId
 * @property {string} [profesionalNombre]
 * @property {string} actoId
 * @property {EstadoSolicitud} estado
 * Campos clínicos: la API los omite para administración.
 * @property {string} [tipo]
 * @property {string} [indicaciones]
 * @property {string | null} [resultado]
 * @property {string | null} [informe]
 * @property {string | null} [informeFirmadoEn]
 * @property {string | null} [publicadoEn]
 * @property {string} creadoEn
 * @property {string} actualizadoEn
 */

/**
 * @typedef {Object} AccesoExcepcional
 * @property {string} id
 * @property {string} profesionalId
 * @property {string} pacienteId
 * @property {string} motivo
 * @property {string} creadoEn
 * @property {string} caducaEn
 */

/**
 * @typedef {Object} RegistroAuditoria
 * @property {string} id
 * @property {string} fecha
 * @property {string} actorUid
 * @property {string} actorNombre
 * @property {string} actorRol
 * @property {string} accion
 * @property {string} recurso
 * @property {string | null} recursoId
 * @property {string | null} pacienteId
 * @property {"permitido" | "denegado"} resultado
 * @property {boolean} excepcional
 * @property {string | null} [motivo]
 */

/**
 * @typedef {Object} CasoFormativo
 * @property {string} id
 * @property {string} titulo
 * @property {string} pacienteId
 * @property {string} tutorId
 * @property {string} creadoEn
 */

/**
 * @typedef {Object} AlcanceAsignacion
 * @property {boolean} historia
 * @property {boolean} diagnosticos
 * @property {boolean} pruebas
 */

/**
 * @typedef {Object} Asignacion
 * @property {string} id
 * @property {string} casoId
 * @property {string} [casoTitulo]
 * @property {string} alumnoUid
 * @property {string} [alumnoNombre]
 * @property {string} tutorUid
 * @property {AlcanceAsignacion} alcance
 * @property {string} desde
 * @property {string} hasta
 * @property {boolean} revocada
 */

/**
 * @typedef {Object} Conversacion
 * @property {string} id
 * @property {string} profesionalId
 * @property {string} [profesionalNombre]
 * @property {string} pacienteId
 * @property {string} [pacienteNombre]
 * @property {"abierta" | "cerrada"} estado
 * @property {string | null} ultimoMensajeEn
 * @property {string} [ultimoMensaje]
 * @property {number} noLeidos
 */

/**
 * @typedef {Object} Mensaje
 * @property {string} id
 * @property {string} autorUid
 * @property {Rol} autorRol
 * @property {string} texto
 * @property {string} creadoEn
 */

/**
 * @typedef {Object} Contenido
 * @property {string} id
 * @property {"portada" | "servicio" | "pagina"} tipo
 * @property {string} slug
 * @property {CuerpoContenido} borrador
 * @property {CuerpoContenido | null} publicado
 * @property {string | null} publicadoEn
 * @property {string} actualizadoEn
 * @property {boolean} tieneCambiosSinPublicar
 */

/**
 * @typedef {Object} CuerpoContenido
 * @property {string} titulo
 * @property {string} resumen
 * @property {string} cuerpo
 * @property {string | null} imagenUrl
 * @property {string | null} imagenAlt
 */

/**
 * @typedef {Object} Notificacion
 * @property {string} id
 * @property {string} uid
 * @property {string} titulo
 * @property {string} texto
 * @property {string | null} enlace
 * @property {boolean} leida
 * @property {string} creadoEn
 */

/**
 * Respuesta paginada de la API.
 * @typedef {Object} Pagina
 * @property {T[]} elementos
 * @property {string | null} siguiente
 * @property {number} [total]
 */

export {};
