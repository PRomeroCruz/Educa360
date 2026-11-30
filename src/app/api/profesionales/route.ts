import { ruta, cuerpo, conflicto } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { adminAuth, db } from "@/servidor/firebase";
import { catalogo, invalidarCatalogo } from "@/servidor/catalogo";
import { auditar } from "@/servidor/auditoria";
import { ahora, doc } from "@/servidor/utilidades";
import { contrasena, email, esquemaProfesional } from "@/dominio/esquemas";
import type { ProfesionalInterno } from "@/dominio/tipos";

/** Administración: fichas públicas + internas de todos los profesionales. */
export const GET = ruta(async (req) => {
  await exigir(req, { roles: ["administracion"] });
  const [c, internos] = await Promise.all([catalogo(), db.collection("profesionales_internos").get()]);
  const mapa = new Map(internos.docs.map((d) => [d.id, doc<ProfesionalInterno>(d)]));
  return { profesionales: c.profesionales.map((p) => ({ ...p, interno: mapa.get(p.id) ?? null })) };
});

/** Alta de profesional: cuenta con rol profesional + ficha pública + ficha interna. */
export const POST = ruta(async (req) => {
  const s = await exigir(req, { roles: ["administracion"] });
  const d = await cuerpo(req, esquemaProfesional.extend({ email, contrasenaTemporal: contrasena }));
  if (await adminAuth.getUserByEmail(d.email).catch(() => null)) throw conflicto("Ya existe una cuenta con ese correo.");

  const u = await adminAuth.createUser({
    email: d.email,
    password: d.contrasenaTemporal,
    displayName: `${d.titulo} ${d.nombre} ${d.apellidos}`,
    emailVerified: true,
  });
  await adminAuth.setCustomUserClaims(u.uid, { rol: "profesional" });
  const lote = db.batch();
  lote.set(db.collection("usuarios").doc(u.uid), {
    nombre: d.nombre,
    apellidos: d.apellidos,
    email: d.email,
    telefono: d.telefonoInterno || null,
    rol: "profesional",
    activo: true,
    pacienteId: null,
    creadoEn: ahora(),
  });
  lote.set(db.collection("profesionales").doc(u.uid), {
    titulo: d.titulo,
    nombre: d.nombre,
    apellidos: d.apellidos,
    especialidadIds: d.especialidadIds,
    sedeIds: d.sedeIds,
    presentacion: d.presentacion,
    activo: d.activo,
    esTutor: d.esTutor,
  });
  lote.set(db.collection("profesionales_internos").doc(u.uid), {
    numeroColegiado: d.numeroColegiado,
    telefonoInterno: d.telefonoInterno,
    notas: d.notas,
  });
  await lote.commit();
  invalidarCatalogo();
  await auditar(s, { accion: "usuario_creado", recurso: "usuario", recursoId: u.uid, motivo: "Alta de profesional" });
  return { id: u.uid };
});
