import { ruta, cuerpo, conflicto } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { ahora, doc, leerVarios } from "@/servidor/utilidades";
import { esquemaAltaPaciente } from "@/dominio/esquemas";
import { clavesBusqueda, encaja, palabras } from "@/dominio/busqueda";

/** Datos de contacto: lo que pueden ver administración y el profesional en listados. */
const contacto = (p) => ({
  id: p.id,
  nombre: p.nombre,
  apellidos: p.apellidos,
  documento: p.documento,
  fechaNacimiento: p.fechaNacimiento,
  email: p.email,
  telefono: p.telefono,
  estado: p.estado,
  identidadVerificada: p.identidadVerificada,
  tieneCuenta: !!p.uid,
});

/**
 * - Profesional: SOLO las personas con las que tiene relación asistencial vigente.
 * - Administración: todas las fichas (datos de contacto, nunca clínicos).
 */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["profesional", "administracion"] });
  if (s.rol === "profesional") {
    const rel = await db.collection("relaciones").where("profesionalId", "==", s.uid).get();
    const vigentes = rel.docs.filter((r) => {
      const hasta = r.get("hasta");
      return !hasta || hasta.toMillis() > Date.now();
    });
    const pacientes = await leerVarios(
      "pacientes",
      vigentes.map((r) => r.get("pacienteId")),
    );
    const desde = new Map(vigentes.map((r) => [r.get("pacienteId"), r.get("desde")?.toDate().toISOString() ?? null]));
    return {
      pacientes: [...pacientes.values()]
        .map((p) => ({ ...contacto(p), relacionDesde: desde.get(p.id) ?? null }))
        .sort((a, b) => a.apellidos.localeCompare(b.apellidos)),
    };
  }

  // Administración: búsqueda y paginación EN EL SERVIDOR (25 por página).
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const despues = url.searchParams.get("despues");
  const POR_PAGINA = 25;
  let consulta = db.collection("pacientes");
  const primera = palabras(q)[0];
  if (primera && primera.length >= 2) consulta = consulta.where("busqueda", "array-contains", primera.slice(0, 15));
  consulta = consulta.orderBy("apellidos");
  if (despues) {
    const ultimo = await db.collection("pacientes").doc(despues).get();
    if (ultimo.exists) consulta = consulta.startAfter(ultimo);
  }
  const snap = await consulta.limit(POR_PAGINA + 1).get();
  const lista = snap.docs
    .slice(0, POR_PAGINA)
    .map((d) => doc(d))
    .filter((p) => !q || encaja(p, q));
  return {
    pacientes: lista.map(contacto),
    siguiente: snap.docs.length > POR_PAGINA ? snap.docs[POR_PAGINA - 1].id : null,
  };
});

/** Alta de paciente en la clínica (sin cuenta; podrá registrarse después con su DNI). */
export const POST = ruta(async (req) => {
  await exigir(req, { roles: ["administracion"] });
  const d = await cuerpo(req, esquemaAltaPaciente);
  const existe = await db.collection("pacientes").where("documento", "==", d.documento).limit(1).get();
  if (!existe.empty) throw conflicto("Ya hay una ficha con ese DNI/NIE.");
  const ref = await db.collection("pacientes").add({
    ...d,
    busqueda: clavesBusqueda(d),
    uid: null,
    estado: "activo",
    identidadVerificada: true, // dado de alta en persona en la clínica
    creadoEn: ahora(),
  });
  return { id: ref.id };
});
