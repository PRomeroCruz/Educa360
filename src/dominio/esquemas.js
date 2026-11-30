/**
 * Validaciones compartidas: el mismo esquema valida el formulario en el navegador
 * y la petición en el servidor (Sprint 5: "valida los datos también en el servidor").
 */
import { z } from "zod";
import { ROLES } from "./roles.js";
import { ESTADOS_CITA } from "./tipos.js";

const texto = (min, max, campo) =>
  z
    .string({ required_error: `${campo} es obligatorio.` })
    .trim()
    .min(min, min <= 1 ? `${campo} es obligatorio.` : `${campo} debe tener al menos ${min} caracteres.`)
    .max(max, `${campo} no puede superar ${max} caracteres.`);

const textoOpcional = (max) => z.string().trim().max(max).optional().default("");

export const email = z.string({ required_error: "El correo es obligatorio." }).trim().toLowerCase().email("Escribe un correo válido.");

export const contrasena = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres.")
  .max(128)
  .regex(/[A-Za-z]/, "Incluye al menos una letra.")
  .regex(/\d/, "Incluye al menos un número.");

export const telefono = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s-]{9,16}$/, "Escribe un teléfono válido (ej. +34 600 000 000).");

/** DNI o NIE con su letra de control. */
export function documentoValido(valor) {
  const v = valor.toUpperCase().replace(/[\s-]/g, "");
  const m = /^([XYZ]?)(\d{7,8})([A-Z])$/.exec(v);
  if (!m) return false;
  const prefijo = { X: "0", Y: "1", Z: "2", "": "" }[m[1]];
  const numero = Number(prefijo + m[2]);
  return "TRWAGMYFPDXBNJZSQVHLCKE"[numero % 23] === m[3];
}

export const documento = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase().replace(/[\s-]/g, ""))
  .refine(documentoValido, "El DNI o NIE no es válido.");

export const fechaDia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida.");
export const horaMin = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora no válida (HH:mm).");
export const id = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/, "Identificador no válido.");

const fechaNacimiento = fechaDia.refine((v) => {
  const anio = Number(v.slice(0, 4));
  return anio >= 1900 && v <= new Date().toISOString().slice(0, 10);
}, "Fecha de nacimiento no válida.");

// ---------- Acceso ----------

export const esquemaLogin = z.object({ email, contrasena: z.string().min(1, "Escribe tu contraseña.") });

export const esquemaRegistro = z.object({
  nombre: texto(2, 60, "El nombre"),
  apellidos: texto(2, 100, "Los apellidos"),
  documento,
  fechaNacimiento,
  telefono,
  email,
  contrasena,
  aceptaPrivacidad: z.literal(true, { errorMap: () => ({ message: "Debes aceptar la política de privacidad." }) }),
});

export const esquemaSoloEmail = z.object({ email });
export const esquemaCodigoTotp = z.object({
  codigo: z
    .string()
    .trim()
    .regex(/^(\d{6}|[A-Za-z0-9]{4}[- ]?[A-Za-z0-9]{4})$/, "Escribe los 6 dígitos de la aplicación o un código de respaldo."),
});

// ---------- Pacientes ----------

export const esquemaContactoPaciente = z.object({
  email,
  telefono,
  direccion: texto(5, 200, "La dirección"),
  contactoEmergencia: textoOpcional(120),
});

export const esquemaAltaPaciente = esquemaContactoPaciente.extend({
  nombre: texto(2, 60, "El nombre"),
  apellidos: texto(2, 100, "Los apellidos"),
  documento,
  fechaNacimiento,
});

// ---------- Citas ----------

export const esquemaReserva = z.object({
  profesionalId: id,
  servicioId: id,
  sedeId: id,
  inicio: z.string().datetime({ message: "Hora de inicio no válida." }),
  motivo: textoOpcional(500),
  pacienteId: id.optional(), // solo administración reserva en nombre de otro
});

export const esquemaAccionCita = z.discriminatedUnion("accion", [
  z.object({ accion: z.literal("cancelar"), motivo: textoOpcional(300) }),
  z.object({ accion: z.literal("confirmar") }),
  z.object({ accion: z.literal("asistencia"), estado: z.enum(["atendida", "no_presentado"]) }),
  z.object({ accion: z.literal("mover"), inicio: z.string().datetime(), sedeId: id }),
]);

export const esquemaFiltroCitas = z.object({
  desde: z.string().datetime().optional(),
  hasta: z.string().datetime().optional(),
  profesionalId: id.optional(),
  pacienteId: id.optional(),
  estado: z.enum(ESTADOS_CITA).optional(),
});

// ---------- Clínico ----------

export const esquemaAccesoExcepcional = z.object({
  motivo: texto(20, 500, "El motivo"),
});

export const esquemaActo = z.object({
  motivo: textoOpcional(2000),
  exploracion: textoOpcional(4000),
  valoracion: textoOpcional(4000),
  plan: textoOpcional(4000),
  diagnosticos: z
    .array(z.object({ codigo: z.string().trim().max(20).optional(), descripcion: texto(2, 300, "El diagnóstico") }))
    .max(20)
    .default([]),
});

export const esquemaNuevoActo = z.object({ pacienteId: id, citaId: id.nullable().optional() });
export const esquemaAdenda = z.object({ texto: texto(5, 2000, "La adenda") });

export const esquemaSolicitud = z.object({
  actoId: id,
  tipo: texto(3, 120, "El tipo de prueba"),
  indicaciones: textoOpcional(1000),
});

export const esquemaAccionSolicitud = z.discriminatedUnion("accion", [
  z.object({ accion: z.literal("en_curso") }),
  z.object({ accion: z.literal("resultado"), resultado: texto(3, 4000, "El resultado") }),
  z.object({ accion: z.literal("informar"), informe: texto(10, 4000, "El informe") }),
  z.object({ accion: z.literal("publicar") }),
]);

// ---------- Administración ----------

export const esquemaUsuarioNuevo = z.object({
  nombre: texto(2, 60, "El nombre"),
  apellidos: texto(2, 100, "Los apellidos"),
  email,
  telefono: telefono.optional().or(z.literal("")),
  rol: z.enum(ROLES),
  contrasenaTemporal: contrasena,
});

export const esquemaCambioUsuario = z.object({
  rol: z.enum(ROLES).optional(),
  activo: z.boolean().optional(),
});

export const esquemaSede = z.object({
  nombre: texto(3, 100, "El nombre"),
  direccion: texto(5, 200, "La dirección"),
  telefono,
  horario: texto(3, 120, "El horario"),
  activa: z.boolean().default(true),
});

export const esquemaEspecialidad = z.object({
  nombre: texto(3, 80, "El nombre"),
  descripcion: textoOpcional(500),
  activa: z.boolean().default(true),
});

export const esquemaServicio = z.object({
  nombre: texto(3, 100, "El nombre"),
  especialidadId: id,
  duracionMin: z.coerce.number().int().min(5).max(240),
  descripcion: textoOpcional(500),
  activo: z.boolean().default(true),
});

export const esquemaProfesional = z.object({
  titulo: z.enum(["Dr.", "Dra.", "D.", "Dña."]),
  nombre: texto(2, 60, "El nombre"),
  apellidos: texto(2, 100, "Los apellidos"),
  especialidadIds: z.array(id).min(1, "Elige al menos una especialidad."),
  sedeIds: z.array(id).min(1, "Elige al menos una sede."),
  presentacion: textoOpcional(600),
  activo: z.boolean().default(true),
  esTutor: z.boolean().default(false),
  numeroColegiado: texto(4, 20, "El número de colegiado"),
  telefonoInterno: textoOpcional(30),
  notas: textoOpcional(1000),
});

export const esquemaAgenda = z
  .object({
    profesionalId: id,
    sedeId: id,
    diaSemana: z.coerce.number().int().min(1).max(7),
    inicio: horaMin,
    fin: horaMin,
    duracionMin: z.coerce.number().int().min(5).max(240),
  })
  .refine((a) => a.inicio < a.fin, { message: "La hora de fin debe ser posterior a la de inicio.", path: ["fin"] });

export const esquemaBloqueo = z
  .object({
    tipo: z.enum(["vacaciones", "festivo", "bloqueo"]),
    alcance: z.enum(["global", "sede", "profesional"]),
    sedeId: id.nullable().optional(),
    profesionalId: id.nullable().optional(),
    desde: fechaDia,
    hasta: fechaDia,
    horaInicio: horaMin.nullable().optional(),
    horaFin: horaMin.nullable().optional(),
    motivo: texto(3, 200, "El motivo"),
  })
  .refine((b) => b.desde <= b.hasta, { message: "La fecha final no puede ser anterior.", path: ["hasta"] })
  .refine((b) => b.alcance !== "sede" || !!b.sedeId, { message: "Elige la sede.", path: ["sedeId"] })
  .refine((b) => b.alcance !== "profesional" || !!b.profesionalId, {
    message: "Elige el profesional.",
    path: ["profesionalId"],
  })
  .refine((b) => !b.horaInicio === !b.horaFin && (!b.horaInicio || b.horaInicio < b.horaFin), {
    message: "Indica ambas horas, la de fin posterior a la de inicio.",
    path: ["horaFin"],
  });

// ---------- Contenidos ----------

export const esquemaContenido = z
  .object({
    tipo: z.enum(["portada", "servicio", "pagina"]),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]{3,60}$/, "Solo minúsculas, números y guiones (3-60)."),
    titulo: texto(3, 120, "El título"),
    resumen: textoOpcional(300),
    cuerpo: textoOpcional(10000),
    imagenUrl: z.string().trim().url("URL de imagen no válida.").nullable().optional().or(z.literal("")),
    imagenAlt: z.string().trim().max(200).nullable().optional(),
  })
  .refine((c) => !c.imagenUrl || (c.imagenAlt ?? "").trim().length >= 5, {
    message: "Una imagen necesita texto alternativo (mínimo 5 caracteres).",
    path: ["imagenAlt"],
  });

// ---------- Formación y mensajes ----------

export const esquemaCaso = z.object({ pacienteId: id, titulo: texto(5, 120, "El título") });

export const esquemaAsignacion = z.object({
  casoId: id,
  alumnoUid: id,
  hasta: z.string().datetime({ message: "La fecha de fin es obligatoria." }),
  alcance: z
    .object({ historia: z.boolean(), diagnosticos: z.boolean(), pruebas: z.boolean() })
    .refine((a) => a.historia || a.diagnosticos || a.pruebas, "Elige al menos una parte del expediente."),
});

export const esquemaMensaje = z.object({ texto: texto(1, 2000, "El mensaje") });
export const esquemaNuevaConversacion = z.object({
  pacienteId: id.optional(),
  profesionalId: id.optional(),
  texto: texto(1, 2000, "El mensaje"),
});

/** Primer mensaje de error legible de un ZodError, por campo. */
export function erroresPorCampo(error) {
  const salida = {};
  for (const issue of error.issues) {
    const clave = issue.path.join(".") || "_";
    if (!salida[clave]) salida[clave] = issue.message;
  }
  return salida;
}
