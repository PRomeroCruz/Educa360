/**
 * Datos de prueba de Educa360. TODO es inventado: ningún dato es de una persona real.
 * Las fechas se calculan respecto a HOY, así los datos siempre "están al día".
 * Las identidades llevan IDs fijos: cargar varias veces no duplica nada.
 */
import { diaLocal, diaSemana, diasEntre, fechaLocal, hhmm, minutos, sumarDias } from "../../src/dominio/fechas.js";
import { idCerrojo } from "../../src/dominio/huecos.js";
import { clavesBusqueda } from "../../src/dominio/busqueda.js";

export const CONTRASENA = "Educa360!";
/** Secreto TOTP común a las cuentas de prueba con segundo factor (solo desarrollo). */
export const SECRETO_TOTP_PRUEBAS = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

// ---------- Utilidades deterministas ----------

function aleatorio(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dni(numero) {
  return `${String(numero).padStart(8, "0")}${"TRWAGMYFPDXBNJZSQVHLCKE"[numero % 23]}`;
}

const ORIGEN = { semilla: true };

// ---------- Catálogo ----------

export const SEDES = [
  {
    id: "sede-centro",
    nombre: "Educa360 Centro",
    direccion: "Plaza Mayor, 1 · 23700 Linares (Jaén)",
    telefono: "+34 953 000 101",
    horario: "L-V 08:00-20:00",
    activa: true,
  },
  {
    id: "sede-norte",
    nombre: "Educa360 Norte",
    direccion: "Avenida de Andalucía, 45 · 23700 Linares (Jaén)",
    telefono: "+34 953 000 102",
    horario: "L-V 08:30-15:00",
    activa: true,
  },
  {
    id: "sede-sur",
    nombre: "Educa360 Sur",
    direccion: "Calle del Pisar, 12 · 23700 Linares (Jaén)",
    telefono: "+34 953 000 103",
    horario: "L-V 08:00-15:00",
    activa: true,
  },
  {
    id: "sede-oeste",
    nombre: "Educa360 Oeste",
    direccion: "Paseo de Linarejos, 200 · 23700 Linares (Jaén)",
    telefono: "+34 953 000 104",
    horario: "L-V 08:00-14:00",
    activa: true,
  },
];

export const ESPECIALIDADES = [
  {
    id: "esp-mg",
    nombre: "Medicina general",
    descripcion: "Atención primaria, revisiones y seguimiento de enfermedades crónicas.",
    activa: true,
  },
  { id: "esp-card", nombre: "Cardiología", descripcion: "Prevención, diagnóstico y control de enfermedades del corazón.", activa: true },
  { id: "esp-derm", nombre: "Dermatología", descripcion: "Piel, cabello y uñas. Revisión de lunares y lesiones.", activa: true },
  { id: "esp-ped", nombre: "Pediatría", descripcion: "Salud infantil desde el nacimiento hasta los 14 años.", activa: true },
  { id: "esp-gine", nombre: "Ginecología", descripcion: "Salud de la mujer, revisiones y seguimiento del embarazo.", activa: true },
  {
    id: "esp-fisio",
    nombre: "Fisioterapia",
    descripcion: "Rehabilitación, dolor musculoesquelético y recuperación de lesiones.",
    activa: true,
  },
];

export const SERVICIOS = [
  {
    id: "srv-mg-consulta",
    nombre: "Consulta de medicina general",
    especialidadId: "esp-mg",
    duracionMin: 20,
    descripcion: "Primera visita o seguimiento.",
    activo: true,
  },
  {
    id: "srv-mg-revision",
    nombre: "Revisión anual",
    especialidadId: "esp-mg",
    duracionMin: 20,
    descripcion: "Chequeo general con análisis.",
    activo: true,
  },
  {
    id: "srv-card-consulta",
    nombre: "Consulta de cardiología",
    especialidadId: "esp-card",
    duracionMin: 30,
    descripcion: "Valoración cardiológica.",
    activo: true,
  },
  {
    id: "srv-card-ecg",
    nombre: "Electrocardiograma",
    especialidadId: "esp-card",
    duracionMin: 30,
    descripcion: "Prueba y lectura.",
    activo: true,
  },
  {
    id: "srv-derm-consulta",
    nombre: "Consulta de dermatología",
    especialidadId: "esp-derm",
    duracionMin: 20,
    descripcion: "Valoración de la piel.",
    activo: true,
  },
  {
    id: "srv-ped-consulta",
    nombre: "Consulta pediátrica",
    especialidadId: "esp-ped",
    duracionMin: 15,
    descripcion: "Revisiones del niño sano y consultas.",
    activo: true,
  },
  {
    id: "srv-gine-revision",
    nombre: "Revisión ginecológica",
    especialidadId: "esp-gine",
    duracionMin: 30,
    descripcion: "Revisión periódica.",
    activo: true,
  },
  {
    id: "srv-fisio-sesion",
    nombre: "Sesión de fisioterapia",
    especialidadId: "esp-fisio",
    duracionMin: 45,
    descripcion: "Tratamiento individual.",
    activo: true,
  },
  {
    id: "srv-mg-certificado",
    nombre: "Certificado médico",
    especialidadId: "esp-mg",
    duracionMin: 20,
    descripcion: "Servicio retirado.",
    activo: false,
  },
];

const L = 1,
  M = 2,
  X = 3,
  J = 4,
  V = 5;

export const PROFESIONALES = [
  {
    uid: "prof-laura",
    email: "medico@educa360.test",
    titulo: "Dra.",
    nombre: "Laura",
    apellidos: "Martínez Ibáñez",
    especialidadIds: ["esp-mg"],
    sedeIds: ["sede-centro", "sede-norte"],
    esTutor: true,
    colegiado: "232312341",
    presentacion: "Médica de familia con 15 años de experiencia. Seguimiento de hipertensión, diabetes y prevención.",
    agendas: [
      { dia: L, sede: "sede-centro", inicio: "09:00", fin: "14:00", dur: 20 },
      { dia: X, sede: "sede-centro", inicio: "09:00", fin: "14:00", dur: 20 },
      { dia: V, sede: "sede-centro", inicio: "09:00", fin: "14:00", dur: 20 },
      { dia: M, sede: "sede-norte", inicio: "09:00", fin: "13:00", dur: 20 },
      { dia: J, sede: "sede-norte", inicio: "09:00", fin: "13:00", dur: 20 },
      { dia: M, sede: "sede-centro", inicio: "16:00", fin: "19:00", dur: 20 },
    ],
  },
  {
    uid: "prof-fernando",
    email: "cardiologia@educa360.test",
    titulo: "Dr.",
    nombre: "Fernando José",
    apellidos: "Martínez de la Torre y Gálvez",
    especialidadIds: ["esp-card"],
    sedeIds: ["sede-centro"],
    esTutor: false,
    colegiado: "232312342",
    presentacion: "Cardiólogo. Ecocardiografía, prevención del riesgo cardiovascular e insuficiencia cardíaca.",
    agendas: [
      { dia: L, sede: "sede-centro", inicio: "09:00", fin: "14:00", dur: 30 },
      { dia: J, sede: "sede-centro", inicio: "09:00", fin: "14:00", dur: 30 },
      { dia: X, sede: "sede-centro", inicio: "16:00", fin: "19:00", dur: 30 },
    ],
  },
  {
    uid: "prof-elena",
    email: "dermatologia@educa360.test",
    titulo: "Dra.",
    nombre: "Elena",
    apellidos: "Ruiz-Sánchez",
    especialidadIds: ["esp-derm"],
    sedeIds: ["sede-norte"],
    esTutor: false,
    colegiado: "232312343",
    presentacion: "Dermatóloga. Detección precoz de lesiones cutáneas y dermatología pediátrica.",
    agendas: [
      { dia: M, sede: "sede-norte", inicio: "09:30", fin: "13:30", dur: 20 },
      { dia: X, sede: "sede-norte", inicio: "09:30", fin: "13:30", dur: 20 },
      { dia: J, sede: "sede-norte", inicio: "09:30", fin: "13:30", dur: 20 },
    ],
  },
  {
    uid: "prof-mario",
    email: "pediatria@educa360.test",
    titulo: "Dr.",
    nombre: "Mario",
    apellidos: "Gómez-Núñez",
    especialidadIds: ["esp-ped"],
    sedeIds: ["sede-oeste"],
    esTutor: true,
    colegiado: "232312344",
    presentacion: "Pediatra. Control del niño sano, vacunación y enfermedades respiratorias infantiles.",
    agendas: [L, M, X, J, V].map((dia) => ({ dia, sede: "sede-oeste", inicio: "08:30", fin: "13:30", dur: 15 })),
  },
  {
    uid: "prof-isabel",
    email: "ginecologia@educa360.test",
    titulo: "Dra.",
    nombre: "Isabel",
    apellidos: "O'Brien Castro",
    especialidadIds: ["esp-gine", "esp-mg"],
    sedeIds: ["sede-centro"],
    esTutor: false,
    colegiado: "232312345",
    presentacion: "Ginecóloga y médica de familia. Salud de la mujer en todas las etapas.",
    agendas: [
      { dia: L, sede: "sede-centro", inicio: "15:00", fin: "19:00", dur: 30 },
      { dia: X, sede: "sede-centro", inicio: "15:00", fin: "19:00", dur: 30 },
      { dia: V, sede: "sede-centro", inicio: "15:00", fin: "18:00", dur: 30 },
    ],
  },
  {
    uid: "prof-hugo",
    email: "fisioterapia@educa360.test",
    titulo: "D.",
    nombre: "Hugo",
    apellidos: "Valdés Prieto",
    especialidadIds: ["esp-fisio"],
    sedeIds: ["sede-sur"],
    esTutor: false,
    colegiado: "232312346",
    presentacion: "Fisioterapeuta. Lesiones deportivas, dolor lumbar y rehabilitación postoperatoria.",
    agendas: [L, M, X, J, V].map((dia) => ({ dia, sede: "sede-sur", inicio: "09:00", fin: "14:15", dur: 45 })),
  },
];

export const PACIENTES = [
  {
    id: "pac-maria",
    uid: "u-paciente-maria",
    email: "paciente@educa360.test",
    nombre: "María",
    apellidos: "López García",
    nacimiento: "1972-03-12",
    telefono: "+34 600 111 004",
    direccion: "Calle del Lago, 10 · Linares",
    dni: 26000001,
    verificada: true,
    nota: "Paciente principal: citas, historia, resultados, mensajes y un acceso excepcional.",
  },
  {
    id: "pac-joseantonio",
    uid: "u-paciente-joseantonio",
    email: "paciente2@educa360.test",
    nombre: "José Antonio",
    apellidos: "García-Fernández López",
    nacimiento: "1958-11-02",
    telefono: "+34 600 111 025",
    direccion: "Avenida de España, 33, 2º B · Linares",
    dni: 26000002,
    verificada: true,
    nota: "Nombre compuesto con guion. Tiene un acto en borrador de su médica.",
  },
  {
    id: "pac-mcarmen",
    uid: "u-paciente-mcarmen",
    email: "paciente3@educa360.test",
    nombre: "María del Carmen",
    apellidos: "de la Cruz Martínez de Hinojosa",
    nacimiento: "1985-06-21",
    telefono: "+34 600 111 026",
    direccion: "Calle Isaac Peral, 7 · Linares",
    dni: 26000003,
    nota: "Apellidos muy largos para probar la interfaz. Identidad pendiente.",
  },
  {
    id: "pac-aeroldo",
    uid: "u-paciente-aeroldo",
    email: "paciente4@educa360.test",
    nombre: "Álvaro",
    apellidos: "O'Connor-Sánchez",
    nacimiento: "1990-01-30",
    telefono: "+34 600 111 027",
    direccion: "Plaza de San Francisco, 3 · Linares",
    dni: 26000004,
    verificada: true,
    nota: "Caracteres especiales (Æ y apóstrofo).",
  },
  {
    id: "pac-beatriz",
    uid: "u-paciente-beatriz",
    email: "paciente5@educa360.test",
    nombre: "Beatriz",
    apellidos: "Núñez-Álvarez de la Fuente",
    nacimiento: "1966-09-14",
    telefono: "+34 600 111 028",
    direccion: "Calle Úbeda, 21 · Linares",
    dni: 26000005,
    verificada: true,
    nota: "Tiene un intento de acceso denegado registrado.",
  },
  {
    id: "pac-francisco",
    uid: "u-paciente-francisco",
    email: "paciente6@educa360.test",
    nombre: "Francisco Javier",
    apellidos: "Rodríguez Carreño",
    nacimiento: "1979-04-05",
    telefono: "+34 600 111 029",
    direccion: "Calle Baños, 2 · Linares",
    dni: 26000006,
    verificada: true,
    nota: "Paciente de fisioterapia.",
  },
  {
    id: "pac-inmaculada",
    uid: "u-paciente-inmaculada",
    email: "paciente7@educa360.test",
    nombre: "Inmaculada",
    apellidos: "Sánchez-Romero",
    nacimiento: "1995-12-24",
    telefono: "+34 600 111 030",
    direccion: "Calle Cervantes, 18 · Linares",
    dni: 26000007,
    nota: "Recién registrada: sin citas ni historia (pantallas vacías).",
  },
  {
    id: "pac-diego",
    uid: "u-paciente-diego",
    email: "paciente8@educa360.test",
    nombre: "Diego",
    apellidos: "Hernández Muñoz",
    nacimiento: "1988-07-08",
    telefono: "+34 600 111 031",
    direccion: "Calle Zabala, 40 · Linares",
    dni: 26000008,
    verificada: true,
    nota: "Paciente con varias especialidades.",
  },
  {
    id: "pac-hugo-nino",
    uid: null,
    email: "familia.martin@correo.test",
    nombre: "Hugo",
    apellidos: "Martín Rey",
    nacimiento: sumarDias(diaLocal(new Date()), -1 * 365 - 40),
    telefono: "+34 600 222 010",
    direccion: "Calle Linarejos, 5 · Linares",
    dni: 26000009,
    infantil: true,
    verificada: true,
    nota: "Lactante sin cuenta (alta en la clínica). Caso formativo de pediatría.",
  },
  {
    id: "pac-esteban",
    uid: null,
    email: "esteban.roldan@correo.test",
    nombre: "Esteban",
    apellidos: "Roldán Iglesias",
    nacimiento: "1949-02-17",
    telefono: "+34 600 222 011",
    direccion: "Calle Julio Burell, 9 · Linares",
    dni: 26000010,
    verificada: true,
    nota: "Alta presencial sin cuenta: puede registrarse con su DNI.",
  },
  {
    id: "pac-tomas",
    uid: null,
    email: "tomas.rey@correo.test",
    nombre: "Tomás",
    apellidos: "Rey Vega",
    nacimiento: "1960-08-30",
    telefono: "+34 600 222 012",
    direccion: "Calle Pontón, 1 · Linares",
    dni: 26000011,
    estado: "inactivo",
    nota: "Ficha inactiva: no se le pueden reservar citas.",
  },
];

export const CUENTAS = [
  {
    uid: "u-sistema",
    email: "sistema@educa360.test",
    nombre: "Carlos",
    apellidos: "Ortega Ruiz",
    telefono: "+34 600 111 001",
    rol: "admin_sistema",
    nota: "Solo lee la auditoría.",
  },
  {
    uid: "u-admin-javier",
    email: "administracion@educa360.test",
    nombre: "Javier",
    apellidos: "Morales Díaz",
    telefono: "+34 600 111 003",
    rol: "administracion",
    nota: "Citas, pacientes, agendas, catálogo y cuentas. Sin acceso clínico.",
  },
  {
    uid: "u-admin-carmen",
    email: "administracion2@educa360.test",
    nombre: "Carmen",
    apellidos: "Vidal Soto",
    telefono: "+34 600 111 009",
    rol: "administracion",
    nota: "Segunda cuenta de administración.",
  },
  {
    uid: "u-admin-pedro",
    email: "antiguo@educa360.test",
    nombre: "Pedro",
    apellidos: "Antiguo Gil",
    telefono: "+34 600 111 010",
    rol: "administracion",
    activo: false,
    nota: "Cuenta DESACTIVADA: no puede entrar.",
  },
  ...PROFESIONALES.map((p) => ({
    uid: p.uid,
    email: p.email,
    nombre: p.nombre,
    apellidos: p.apellidos,
    telefono: "+34 600 333 " + p.uid.length.toString().padStart(3, "0"),
    rol: "profesional",
    nota: `${p.titulo} · ${p.especialidadIds.map((e) => ESPECIALIDADES.find((x) => x.id === e).nombre).join(", ")}${p.esTutor ? " · tutor" : ""}`,
  })),
  {
    uid: "u-alumno-alejandro",
    email: "alumno@educa360.test",
    nombre: "Alejandro",
    apellidos: "Navas Pino",
    telefono: "+34 600 111 005",
    rol: "alumno",
    nota: "1 caso vigente y 1 caducado.",
  },
  {
    uid: "u-alumno-lucia",
    email: "alumno2@educa360.test",
    nombre: "Lucía",
    apellidos: "Ferrer Gil",
    telefono: "+34 600 111 017",
    rol: "alumno",
    nota: "1 caso vigente (pediatría) y 1 retirado.",
  },
  {
    uid: "u-editor",
    email: "editor@educa360.test",
    nombre: "Sofía",
    apellidos: "Llorente Marín",
    telefono: "+34 600 111 006",
    rol: "editor",
    nota: "Contenidos del portal.",
  },
  ...PACIENTES.filter((p) => p.uid).map((p) => ({
    uid: p.uid,
    email: p.email,
    nombre: p.nombre,
    apellidos: p.apellidos,
    telefono: p.telefono,
    rol: "paciente",
    pacienteId: p.id,
    nota: p.nota,
  })),
];

export function generar(hoyDate = new Date()) {
  const hoy = diaLocal(hoyDate);
  const ahora = hoyDate.getTime();
  const docs = [];
  const poner = (ruta, datos) => docs.push({ ruta, datos });
  const r = aleatorio(360);
  const elegir = (l) => l[Math.floor(r() * l.length)];

  // Catálogo
  SEDES.forEach(({ id, ...d }) => poner(`sedes/${id}`, d));
  ESPECIALIDADES.forEach(({ id, ...d }) => poner(`especialidades/${id}`, d));
  SERVICIOS.forEach(({ id, ...d }) => poner(`servicios/${id}`, d));

  // Profesionales: ficha pública, interna y agendas
  for (const p of PROFESIONALES) {
    poner(`profesionales/${p.uid}`, {
      titulo: p.titulo,
      nombre: p.nombre,
      apellidos: p.apellidos,
      especialidadIds: p.especialidadIds,
      sedeIds: p.sedeIds,
      presentacion: p.presentacion,
      activo: true,
      esTutor: p.esTutor,
    });
    poner(`profesionales_internos/${p.uid}`, {
      numeroColegiado: p.colegiado,
      telefonoInterno: `Ext. ${100 + PROFESIONALES.indexOf(p)}`,
      notas: p.esTutor ? "Tutor de prácticas este curso." : "",
    });
    p.agendas.forEach((a, i) =>
      poner(`agendas/${p.uid}-${i}`, {
        profesionalId: p.uid,
        sedeId: a.sede,
        diaSemana: a.dia,
        inicio: a.inicio,
        fin: a.fin,
        duracionMin: a.dur,
        activa: true,
        ...ORIGEN,
      }),
    );
  }

  // Bloqueos relativos a hoy
  const bloqueos = [
    {
      id: "blq-festivo",
      tipo: "festivo",
      alcance: "global",
      desde: sumarDias(hoy, 12),
      hasta: sumarDias(hoy, 12),
      motivo: "Festivo local",
    },
    {
      id: "blq-vacaciones-mario",
      tipo: "vacaciones",
      alcance: "profesional",
      profesionalId: "prof-mario",
      desde: sumarDias(hoy, 20),
      hasta: sumarDias(hoy, 24),
      motivo: "Vacaciones",
    },
    {
      id: "blq-sesion-laura",
      tipo: "bloqueo",
      alcance: "profesional",
      profesionalId: "prof-laura",
      desde: sumarDias(hoy, 1),
      hasta: sumarDias(hoy, 1),
      horaInicio: "09:00",
      horaFin: "11:00",
      motivo: "Sesión clínica del servicio",
    },
    {
      id: "blq-sede-sur",
      tipo: "bloqueo",
      alcance: "sede",
      sedeId: "sede-sur",
      desde: sumarDias(hoy, 7),
      hasta: sumarDias(hoy, 7),
      motivo: "Mantenimiento de equipos",
    },
  ];
  bloqueos.forEach(({ id, ...b }) =>
    poner(`bloqueos/${id}`, { sedeId: null, profesionalId: null, horaInicio: null, horaFin: null, ...b, ...ORIGEN }),
  );
  const bloqueado = (profId, sede, dia, ini, fin) =>
    bloqueos.some((b) => {
      const afecta =
        b.alcance === "global" ||
        (b.alcance === "sede" && b.sedeId === sede) ||
        (b.alcance === "profesional" && b.profesionalId === profId);
      if (!afecta || dia < b.desde || dia > b.hasta) return false;
      return !b.horaInicio || (ini < minutos(b.horaFin) && fin > minutos(b.horaInicio));
    });

  // Pacientes
  for (const p of PACIENTES) {
    poner(`pacientes/${p.id}`, {
      uid: p.uid,
      nombre: p.nombre,
      apellidos: p.apellidos,
      documento: dni(p.dni),
      fechaNacimiento: p.nacimiento,
      busqueda: clavesBusqueda({ nombre: p.nombre, apellidos: p.apellidos, documento: dni(p.dni) }),
      email: p.email,
      telefono: p.telefono,
      direccion: p.direccion,
      contactoEmergencia: p.infantil ? "Madre: Ana Rey (+34 600 222 099)" : null,
      estado: p.estado ?? "activo",
      identidadVerificada: p.verificada ?? false,
      creadoEn: fechaLocal(sumarDias(hoy, -400), "10:00"),
    });
  }

  // Huecos válidos por profesional (para que las citas encajen en sus agendas)
  const huecosDe = (profId, dia) => {
    const p = PROFESIONALES.find((x) => x.uid === profId);
    return p.agendas
      .filter((a) => a.dia === diaSemana(dia))
      .flatMap((a) => {
        const l = [];
        for (let t = minutos(a.inicio); t + a.dur <= minutos(a.fin); t += a.dur) {
          if (!bloqueado(profId, a.sede, dia, t, t + a.dur)) l.push({ sede: a.sede, ini: t, fin: t + a.dur });
        }
        return l;
      });
  };

  const citas = [];
  const ocupado = new Set();
  // Agenda de cada paciente: nadie tiene dos citas el mismo día y, como en la
  // vida real, cada paciente tiene solo unas pocas citas pendientes.
  const diasPaciente = new Set();
  const futurasPaciente = new Map();
  const apuntarPaciente = (pacienteId, dia, futuro) => {
    diasPaciente.add(`${pacienteId}|${dia}`);
    if (futuro) futurasPaciente.set(pacienteId, (futurasPaciente.get(pacienteId) ?? 0) + 1);
  };
  const MAX_FUTURAS_RELLENO = 3;
  const servicioDe = (profId) =>
    SERVICIOS.find((s) => s.activo && PROFESIONALES.find((p) => p.uid === profId).especialidadIds.includes(s.especialidadId)).id;
  const estadoPara = (inicio) => {
    const x = r();
    if (inicio.getTime() < ahora) return x < 0.78 ? "atendida" : x < 0.9 ? "no_presentado" : "cancelada";
    return x < 0.62 ? "confirmada" : x < 0.92 ? "pendiente" : "cancelada";
  };

  /** Reserva el n-ésimo hueco libre de un profesional a partir de un día (para el guion). */
  const guion = (id, profId, pacienteId, desdeDia, n, motivo, estado, servicioId) => {
    let visto = 0;
    for (let k = 0; k < 60; k++) {
      const dia = sumarDias(hoy, desdeDia + k);
      for (const h of huecosDe(profId, dia)) {
        const inicio = fechaLocal(dia, hhmm(h.ini));
        const clave = `${profId}|${inicio.toISOString()}`;
        if (ocupado.has(clave)) continue;
        if (desdeDia >= 0 && inicio.getTime() < ahora + 3600_000) continue;
        if (diasPaciente.has(`${pacienteId}|${dia}`)) continue;
        if (visto++ < n) continue;
        ocupado.add(clave);
        apuntarPaciente(pacienteId, dia, inicio.getTime() >= ahora);
        const c = {
          id,
          pacienteId,
          profesionalId: profId,
          sedeId: h.sede,
          servicioId: servicioId ?? servicioDe(profId),
          inicio,
          fin: fechaLocal(dia, hhmm(h.fin)),
          estado: estado ?? (inicio.getTime() < ahora ? "atendida" : "confirmada"),
          motivo,
        };
        citas.push(c);
        return c;
      }
    }
    throw new Error(`No hay hueco para el guion ${id}`);
  };

  // Guion: historias coherentes para probar cada módulo
  const cMaria1 = guion("cita-maria-hta", "prof-laura", "pac-maria", -60, 2, "Control de tensión arterial");
  const cMaria2 = guion("cita-maria-revision", "prof-laura", "pac-maria", -21, 0, "Revisión de resultados de la analítica");
  const cMariaCard = guion("cita-maria-card", "prof-fernando", "pac-maria", -45, 1, "Palpitaciones ocasionales");
  guion("cita-maria-proxima", "prof-laura", "pac-maria", 2, 1, "Seguimiento de la tensión", "confirmada");
  guion("cita-maria-derm", "prof-elena", "pac-maria", 9, 0, "Revisión de un lunar", "pendiente");
  const cJose = guion(
    "cita-jose-hoy",
    "prof-laura",
    "pac-joseantonio",
    0,
    0,
    "Dolor en la rodilla derecha al subir escaleras",
    "confirmada",
  );
  const cJosePasada = guion("cita-jose-pasada", "prof-laura", "pac-joseantonio", -30, 3, "Tos persistente");
  const cAeroldo = guion("cita-aeroldo-card", "prof-fernando", "pac-aeroldo", -10, 0, "Revisión tras episodio de mareo");
  const cBeatriz = guion("cita-beatriz-derm", "prof-elena", "pac-beatriz", -14, 0, "Mancha en la espalda que ha cambiado de color");
  const cHugoNino = guion("cita-hugo-ped", "prof-mario", "pac-hugo-nino", -8, 0, "Tos y dificultad para respirar desde hace 3 días");
  guion("cita-francisco-fisio", "prof-hugo", "pac-francisco", 3, 0, "Dolor lumbar", "confirmada");
  guion("cita-diego-gine", "prof-isabel", "pac-diego", 5, 0, "Consulta general", "pendiente", "srv-mg-consulta");

  // Relleno realista: últimos 5 meses y próximas 3 semanas
  const adultos = PACIENTES.filter((p) => !p.infantil && p.estado !== "inactivo" && p.id !== "pac-inmaculada").map((p) => p.id);
  for (const p of PROFESIONALES) {
    for (const dia of diasEntre(sumarDias(hoy, -150), sumarDias(hoy, 21))) {
      const futuro = dia >= hoy;
      // Ocupación realista: más citas cerca de hoy; pediatría con un solo paciente de prueba, muy pocas.
      const factor = p.uid === "prof-mario" ? 0.08 : 1;
      const prob = factor * (futuro ? (dia <= sumarDias(hoy, 7) ? 0.3 : 0.12) : 0.07);
      for (const h of huecosDe(p.uid, dia)) {
        const inicio = fechaLocal(dia, hhmm(h.ini));
        const clave = `${p.uid}|${inicio.toISOString()}`;
        if (ocupado.has(clave) || r() > prob) continue;
        const candidatos = (p.uid === "prof-mario" ? ["pac-hugo-nino"] : adultos).filter(
          (id) => !diasPaciente.has(`${id}|${dia}`) && (!futuro || (futurasPaciente.get(id) ?? 0) < MAX_FUTURAS_RELLENO),
        );
        if (!candidatos.length) continue;
        ocupado.add(clave);
        const pacienteId = elegir(candidatos);
        apuntarPaciente(pacienteId, dia, futuro);
        citas.push({
          id: `cita-${p.uid.slice(5)}-${dia}-${hhmm(h.ini).replace(":", "")}`,
          pacienteId,
          profesionalId: p.uid,
          sedeId: h.sede,
          servicioId: servicioDe(p.uid),
          inicio,
          fin: fechaLocal(dia, hhmm(h.fin)),
          estado: estadoPara(inicio),
          motivo: elegir(["Revisión", "Seguimiento", "Consulta por dolor", "Resultados", "Primera visita", ""]),
        });
      }
    }
  }

  const uidDe = (pacienteId) => PACIENTES.find((p) => p.id === pacienteId)?.uid ?? null;
  const especialidadDe = (servicioId) => SERVICIOS.find((s) => s.id === servicioId).especialidadId;
  const relaciones = new Map();
  for (const c of citas) {
    poner(`citas/${c.id}`, {
      pacienteId: c.pacienteId,
      pacienteUid: uidDe(c.pacienteId),
      profesionalId: c.profesionalId,
      sedeId: c.sedeId,
      servicioId: c.servicioId,
      especialidadId: especialidadDe(c.servicioId),
      inicio: c.inicio,
      fin: c.fin,
      estado: c.estado,
      motivo: c.motivo,
      creadaPor: uidDe(c.pacienteId) ?? "u-admin-javier",
      creadoEn: new Date(c.inicio.getTime() - 7 * 86_400_000),
      ...ORIGEN,
    });
    if (c.estado !== "cancelada" && c.inicio.getTime() > ahora) {
      poner(`huecos/${idCerrojo(c.profesionalId, c.inicio.toISOString())}`, {
        citaId: c.id,
        profesionalId: c.profesionalId,
        inicio: c.inicio,
        ...ORIGEN,
      });
    }
    if (c.estado === "cancelada") continue;
    const k = `${c.profesionalId}_${c.pacienteId}`;
    const hasta = new Date(c.fin);
    hasta.setFullYear(hasta.getFullYear() + 2);
    const prev = relaciones.get(k);
    relaciones.set(k, {
      profesionalId: c.profesionalId,
      pacienteId: c.pacienteId,
      desde: prev && prev.desde < c.inicio ? prev.desde : c.inicio,
      hasta: prev && prev.hasta > hasta ? prev.hasta : hasta,
    });
  }
  for (const [id, rel] of relaciones) poner(`relaciones/${id}`, { ...rel, origen: "cita", ...ORIGEN });

  // Historia clínica
  const acto = (id, c, d, estado = "firmado") =>
    poner(`actos/${id}`, {
      pacienteId: c.pacienteId,
      profesionalId: c.profesionalId,
      citaId: c.id,
      estado,
      ...d,
      firmadoEn: estado === "firmado" ? new Date(c.fin.getTime() + 15 * 60_000) : null,
      creadoEn: c.inicio,
      actualizadoEn: new Date(c.fin.getTime() + 10 * 60_000),
      ...ORIGEN,
    });

  acto("acto-maria-hta", cMaria1, {
    motivo: "Control de tensión arterial. Refiere cefaleas matutinas ocasionales.",
    exploracion: "TA 152/94 mmHg. FC 78 lpm. Auscultación cardiopulmonar normal. IMC 27,4.",
    valoracion:
      "María presenta hipertensión arterial grado 1 no controlada con medidas higiénico-dietéticas. Teléfono de contacto 600 111 004 confirmado.",
    plan: "Inicio de enalapril 10 mg/24 h. Dieta baja en sal y ejercicio. Analítica general. Nuevo control en 4 semanas.",
    diagnosticos: [{ codigo: "I10", descripcion: "Hipertensión esencial" }],
  });
  poner("actos/acto-maria-hta/adendas/adenda-1", {
    texto: "Corrección: la paciente indica que la cefalea es vespertina, no matutina. Sin cambios en el plan.",
    autorId: "prof-laura",
    pacienteId: "pac-maria",
    creadoEn: new Date(cMaria1.fin.getTime() + 2 * 86_400_000),
    ...ORIGEN,
  });
  acto("acto-maria-revision", cMaria2, {
    motivo: "Revisión de analítica y control de TA.",
    exploracion: "TA 134/84 mmHg. Buena tolerancia al tratamiento.",
    valoracion: "Buen control tensional. Colesterol LDL ligeramente elevado.",
    plan: "Mantener tratamiento. Dieta mediterránea. Control en 3 meses.",
    diagnosticos: [
      { codigo: "I10", descripcion: "Hipertensión esencial, controlada" },
      { codigo: "E78.0", descripcion: "Hipercolesterolemia leve" },
    ],
  });
  acto("acto-maria-card", cMariaCard, {
    motivo: "Palpitaciones ocasionales en reposo.",
    exploracion: "ECG en ritmo sinusal a 72 lpm, sin alteraciones.",
    valoracion: "Extrasístoles benignas probables.",
    plan: "Holter de 24 h. Reducir café.",
    diagnosticos: [{ codigo: "R00.2", descripcion: "Palpitaciones" }],
  });
  acto("acto-jose-tos", cJosePasada, {
    motivo: "Tos seca de 3 semanas.",
    exploracion: "Auscultación con roncus aislados. Sat O2 97 %.",
    valoracion: "Bronquitis aguda en resolución. Exfumador.",
    plan: "Radiografía de tórax. Control si fiebre.",
    diagnosticos: [{ codigo: "J20.9", descripcion: "Bronquitis aguda" }],
  });
  acto(
    "acto-jose-borrador",
    cJose,
    {
      motivo: "Dolor en rodilla derecha al subir escaleras.",
      exploracion: "",
      valoracion: "",
      plan: "",
      diagnosticos: [],
    },
    "borrador",
  );
  acto("acto-aeroldo-card", cAeroldo, {
    motivo: "Episodio de mareo hace una semana.",
    exploracion: "TA 118/76. ECG normal.",
    valoracion: "Probable síncope vasovagal.",
    plan: "Holter. Hidratación adecuada.",
    diagnosticos: [{ codigo: "R55", descripcion: "Síncope y colapso" }],
  });
  acto("acto-beatriz-derm", cBeatriz, {
    motivo: "Lesión pigmentada en espalda con cambios recientes.",
    exploracion: "Lesión de 7 mm asimétrica con bordes irregulares. Dermatoscopia: red atípica.",
    valoracion: "Lesión melanocítica atípica. Se indica extirpación y estudio.",
    plan: "Biopsia escisional. Revisión con resultado.",
    diagnosticos: [{ codigo: "D48.5", descripcion: "Lesión pigmentada de comportamiento incierto" }],
  });
  acto("acto-hugo-bronquiolitis", cHugoNino, {
    motivo:
      "Lactante de 13 meses con tos, mocos y dificultad respiratoria de 3 días. La madre, Ana Rey (600 222 099), refiere rechazo parcial de tomas.",
    exploracion: "Sat O2 94 %. Tiraje subcostal leve. Sibilancias espiratorias bilaterales. Afebril.",
    valoracion: "Bronquiolitis aguda leve-moderada.",
    plan: "Lavados nasales, fraccionar tomas, signos de alarma explicados. Control en 48 h.",
    diagnosticos: [{ codigo: "J21.9", descripcion: "Bronquiolitis aguda" }],
  });

  const sol = (id, actoId, c, tipo, estado, extra = {}) =>
    poner(`solicitudes/${id}`, {
      pacienteId: c.pacienteId,
      profesionalId: c.profesionalId,
      actoId,
      tipo,
      indicaciones: "Preferente.",
      estado,
      resultado: null,
      informe: null,
      informeFirmadoEn: null,
      publicadoEn: null,
      creadoEn: new Date(c.fin.getTime() + 20 * 60_000),
      actualizadoEn: new Date(c.fin.getTime() + 86_400_000),
      ...extra,
      ...ORIGEN,
    });
  sol("sol-maria-analitica", "acto-maria-hta", cMaria1, "Analítica general con perfil lipídico", "informada", {
    resultado: "Glucosa 94 mg/dL. Colesterol total 228 mg/dL. LDL 148 mg/dL. HDL 52 mg/dL. Creatinina 0,8 mg/dL. Resto normal.",
    informe: "Analítica sin alteraciones relevantes salvo colesterol LDL ligeramente elevado. Se recomienda dieta y control en 3 meses.",
    informeFirmadoEn: new Date(cMaria2.inicio.getTime() - 2 * 86_400_000),
    publicadoEn: new Date(cMaria2.inicio.getTime() - 86_400_000),
  });
  sol("sol-maria-holter", "acto-maria-card", cMariaCard, "Holter de 24 horas", "con_resultado", {
    resultado: "Ritmo sinusal. 340 extrasístoles supraventriculares aisladas. Sin pausas.",
  });
  sol("sol-jose-rx", "acto-jose-tos", cJosePasada, "Radiografía de tórax", "solicitada");
  sol("sol-aeroldo-holter", "acto-aeroldo-card", cAeroldo, "Holter de 24 horas", "en_curso");
  sol("sol-beatriz-biopsia", "acto-beatriz-derm", cBeatriz, "Biopsia escisional y estudio anatomopatológico", "informada", {
    resultado: "Nevus displásico con atipia leve. Márgenes libres.",
    informe: "Lesión benigna extirpada por completo. No precisa más tratamiento. Revisión dermatológica anual.",
    informeFirmadoEn: new Date(ahora - 2 * 86_400_000),
  });

  // Acceso excepcional (ya caducado) y un intento denegado
  const hace = (dias, hora = "10:30") => fechaLocal(sumarDias(hoy, -dias), hora);
  poner("accesos_excepcionales/exc-isabel-maria", {
    profesionalId: "prof-isabel",
    pacienteId: "pac-maria",
    motivo: "Sustitución de la Dra. Martínez por baja. La paciente acude con dolor torácico y necesito sus antecedentes.",
    creadoEn: hace(6, "17:05"),
    caducaEn: new Date(hace(6, "17:05").getTime() + 12 * 3_600_000),
    ...ORIGEN,
  });

  // Auditoría coherente con lo anterior
  const nombre = (uid) => {
    const c = CUENTAS.find((x) => x.uid === uid);
    const p = PROFESIONALES.find((x) => x.uid === uid);
    return p ? `${p.titulo} ${p.nombre} ${p.apellidos}` : c ? `${c.nombre} ${c.apellidos}` : uid;
  };
  const rolDe = (uid) => CUENTAS.find((x) => x.uid === uid)?.rol ?? "sistema";
  let n = 0;
  const audit = (fecha, actorUid, accion, recurso, extra = {}) =>
    poner(`auditoria/seed-${String(++n).padStart(4, "0")}`, {
      fecha,
      actorUid,
      actorNombre: nombre(actorUid),
      actorRol: rolDe(actorUid),
      accion,
      recurso,
      recursoId: null,
      pacienteId: null,
      resultado: "permitido",
      excepcional: false,
      motivo: null,
      ...extra,
      ...ORIGEN,
    });
  for (let d = 20; d >= 0; d -= 2) {
    audit(hace(d, "08:55"), "prof-laura", "inicio_sesion", "sesion");
    audit(hace(d, "09:02"), "u-admin-javier", "inicio_sesion", "sesion");
  }
  audit(cMaria1.inicio, "prof-laura", "lectura_expediente", "expediente", { recursoId: "pac-maria", pacienteId: "pac-maria" });
  audit(new Date(cMaria1.fin.getTime() + 15 * 60_000), "prof-laura", "acto_firmado", "acto", {
    recursoId: "acto-maria-hta",
    pacienteId: "pac-maria",
  });
  audit(cMaria2.inicio, "prof-laura", "lectura_expediente", "expediente", { recursoId: "pac-maria", pacienteId: "pac-maria" });
  audit(new Date(cMaria2.inicio.getTime() - 86_400_000), "prof-laura", "resultado_publicado", "solicitud", {
    recursoId: "sol-maria-analitica",
    pacienteId: "pac-maria",
  });
  audit(cMariaCard.inicio, "prof-fernando", "lectura_expediente", "expediente", { recursoId: "pac-maria", pacienteId: "pac-maria" });
  audit(hace(6, "17:05"), "prof-isabel", "acceso_excepcional", "expediente", {
    recursoId: "pac-maria",
    pacienteId: "pac-maria",
    excepcional: true,
    motivo: "Sustitución de la Dra. Martínez por baja. La paciente acude con dolor torácico y necesito sus antecedentes.",
  });
  audit(hace(6, "17:06"), "prof-isabel", "lectura_expediente", "expediente", {
    recursoId: "pac-maria",
    pacienteId: "pac-maria",
    excepcional: true,
  });
  audit(hace(3, "12:40"), "prof-hugo", "acceso_denegado", "expediente", {
    recursoId: "pac-beatriz",
    pacienteId: "pac-beatriz",
    resultado: "denegado",
  });
  audit(hace(2, "18:20"), "u-paciente-maria", "lectura_historia_propia", "historia", { recursoId: "pac-maria", pacienteId: "pac-maria" });
  audit(hace(1, "11:00"), "u-alumno-alejandro", "lectura_caso_formativo", "caso", { recursoId: "caso-maria-hta", pacienteId: "pac-maria" });
  audit(hace(15, "10:00"), "u-admin-javier", "rol_cambiado", "usuario", {
    recursoId: "u-editor",
    motivo: "Administración → Editor de contenidos",
  });
  audit(hace(30, "09:30"), "u-admin-javier", "usuario_desactivado", "usuario", { recursoId: "u-admin-pedro" });

  // Formación
  poner("casos/caso-maria-hta", {
    titulo: "Hipertensión arterial en mujer de mediana edad",
    pacienteId: "pac-maria",
    tutorId: "prof-laura",
    creadoEn: hace(10),
    ...ORIGEN,
  });
  poner("casos/caso-hugo-bronquiolitis", {
    titulo: "Bronquiolitis aguda en lactante",
    pacienteId: "pac-hugo-nino",
    tutorId: "prof-mario",
    creadoEn: hace(5),
    ...ORIGEN,
  });
  const asig = (id, casoId, alumnoUid, tutorUid, hasta, alcance, revocada = false) =>
    poner(`asignaciones/${id}`, { casoId, alumnoUid, tutorUid, alcance, desde: hace(9), hasta, revocada, ...ORIGEN });
  const todo = { historia: true, diagnosticos: true, pruebas: true };
  asig("asig-alejandro-vigente", "caso-maria-hta", "u-alumno-alejandro", "prof-laura", fechaLocal(sumarDias(hoy, 20), "23:59"), todo);
  asig("asig-alejandro-caducada", "caso-maria-hta", "u-alumno-alejandro", "prof-laura", fechaLocal(sumarDias(hoy, -3), "23:59"), {
    historia: true,
    diagnosticos: false,
    pruebas: false,
  });
  asig("asig-lucia-vigente", "caso-hugo-bronquiolitis", "u-alumno-lucia", "prof-mario", fechaLocal(sumarDias(hoy, 14), "23:59"), {
    historia: true,
    diagnosticos: true,
    pruebas: false,
  });
  asig("asig-lucia-retirada", "caso-maria-hta", "u-alumno-lucia", "prof-laura", fechaLocal(sumarDias(hoy, 10), "23:59"), todo, true);

  // Mensajería
  const conv = (id, profesionalId, pacienteId, estado, mensajes, noLeidosPaciente) => {
    poner(`conversaciones/${id}`, {
      profesionalId,
      pacienteId,
      pacienteUid: uidDe(pacienteId),
      estado,
      ultimoMensajeEn: hace(mensajes[mensajes.length - 1][2], "12:00"),
      ultimoMensaje: mensajes[mensajes.length - 1][1].slice(0, 120),
      noLeidosPaciente,
      noLeidosProfesional: 0,
      ...ORIGEN,
    });
    mensajes.forEach(([autor, texto, dias], i) =>
      poner(`conversaciones/${id}/mensajes/m${i + 1}`, {
        autorUid: autor,
        autorRol: autor.startsWith("prof") ? "profesional" : "paciente",
        texto,
        creadoEn: new Date(hace(dias, "12:00").getTime() + i * 60_000),
        ...ORIGEN,
      }),
    );
  };
  conv(
    "prof-laura_pac-maria",
    "prof-laura",
    "pac-maria",
    "abierta",
    [
      ["u-paciente-maria", "Buenos días, doctora. Desde que tomo la pastilla de la tensión tengo algo de tos seca. ¿Es normal?", 3],
      [
        "prof-laura",
        "Buenos días, María. Puede ser un efecto del enalapril. Si te molesta, lo cambiamos en la próxima cita; no lo dejes por tu cuenta.",
        2,
      ],
      ["prof-laura", "Te he dejado publicado el resultado de la analítica. Lo comentamos en la cita.", 1],
    ],
    1,
  );
  conv(
    "prof-laura_pac-joseantonio",
    "prof-laura",
    "pac-joseantonio",
    "cerrada",
    [
      ["u-paciente-joseantonio", "¿Tengo que ir en ayunas a hacerme la radiografía?", 12],
      ["prof-laura", "No hace falta ayuno para la radiografía de tórax. Un saludo.", 11],
    ],
    0,
  );

  // Contenidos del portal
  const contenido = (id, tipo, slug, b, publicado) => {
    const borrador = { imagenUrl: null, imagenAlt: null, ...b };
    poner(`contenidos/${id}`, {
      tipo,
      slug,
      borrador,
      publicado,
      publicadoEn: publicado ? hace(4) : null,
      actualizadoEn: hace(1),
      actualizadoPor: "u-editor",
      ...ORIGEN,
    });
    if (publicado) poner(`contenidos_publicados/${slug}`, { tipo, slug, ...publicado, publicadoEn: hace(4), ...ORIGEN });
  };
  const gripe = {
    titulo: "Campaña de vacunación de la gripe",
    resumen: "Ya puedes pedir cita para vacunarte en cualquiera de nuestras sedes.",
    cuerpo:
      "La vacuna está recomendada para mayores de 60 años, embarazadas y personas con enfermedades crónicas.\n\nPide cita en Medicina general desde el portal o llamando a tu sede. La vacunación dura unos minutos.",
    imagenUrl: null,
    imagenAlt: null,
  };
  contenido("cont-gripe", "portada", "vacunacion-gripe", gripe, gripe);
  const comoPedir = {
    titulo: "Cómo pedir cita",
    resumen: "Paso a paso para reservar, cambiar o cancelar tus citas.",
    cuerpo:
      "1. Crea tu cuenta de paciente y confirma tu correo.\n\n2. Entra, pulsa «Pedir cita», elige el servicio, el profesional y la hora.\n\n3. Puedes cambiar o cancelar la cita hasta 24 horas antes.",
    imagenUrl: null,
    imagenAlt: null,
  };
  contenido("cont-como-pedir", "pagina", "como-pedir-cita", comoPedir, comoPedir);
  const fisio = {
    titulo: "Fisioterapia en la sede Sur",
    resumen: "Sesiones individuales de 45 minutos.",
    cuerpo: "Tratamos dolor lumbar, cervical y lesiones deportivas.",
    imagenUrl: null,
    imagenAlt: null,
  };
  contenido(
    "cont-fisio",
    "servicio",
    "fisioterapia",
    { ...fisio, resumen: "Sesiones individuales de 45 minutos. Nuevo horario de tarde." },
    fisio,
  );
  contenido(
    "cont-borrador",
    "servicio",
    "dermatologia-infantil",
    { titulo: "Dermatología infantil", resumen: "Próximamente.", cuerpo: "Borrador sin publicar." },
    null,
  );

  // Notificaciones de María
  poner("notificaciones/seed-maria-1", {
    uid: "u-paciente-maria",
    titulo: "Tienes un resultado nuevo",
    texto: "Tu profesional ha publicado información en tu historia.",
    enlace: "/paciente/historia",
    leida: false,
    creadoEn: new Date(cMaria2.inicio.getTime() - 86_400_000),
    ...ORIGEN,
  });
  poner("notificaciones/seed-maria-2", {
    uid: "u-paciente-maria",
    titulo: "Mensaje nuevo",
    texto: "Tu profesional te ha respondido.",
    enlace: "/mensajes",
    leida: false,
    creadoEn: hace(1, "12:00"),
    ...ORIGEN,
  });
  poner("notificaciones/seed-maria-3", {
    uid: "u-paciente-maria",
    titulo: "Acceso excepcional a tu historia",
    texto: "Un profesional ha accedido indicando un motivo. Puedes verlo.",
    enlace: "/paciente/accesos",
    leida: true,
    creadoEn: hace(6, "17:06"),
    ...ORIGEN,
  });

  // Segundo factor ya configurado en las cuentas de prueba que lo necesitan
  for (const c of CUENTAS.filter((x) => x.rol === "profesional" || x.rol === "alumno")) {
    poner(`segundo_factor/${c.uid}`, { secreto: SECRETO_TOTP_PRUEBAS, activo: true, creadoEn: hace(30), ...ORIGEN });
  }

  // Perfiles de usuario (rol: lo escribe el seed, como haría el servidor)
  for (const c of CUENTAS) {
    poner(`usuarios/${c.uid}`, {
      nombre: c.nombre,
      apellidos: c.apellidos,
      email: c.email,
      telefono: c.telefono,
      rol: c.rol,
      activo: c.activo !== false,
      pacienteId: c.pacienteId ?? null,
      creadoEn: hace(400),
      ...ORIGEN,
    });
  }

  return docs;
}

/** Colecciones con datos que dependen de la fecha: se limpian antes de recargar. */
export const COLECCIONES_TEMPORALES = [
  "citas",
  "huecos",
  "relaciones",
  "actos",
  "solicitudes",
  "accesos_excepcionales",
  "auditoria",
  "casos",
  "asignaciones",
  "conversaciones",
  "notificaciones",
  "bloqueos",
  "agendas",
  "contenidos",
  "contenidos_publicados",
];
