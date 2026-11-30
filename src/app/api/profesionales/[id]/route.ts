import { ruta, cuerpo, noEncontrado } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { invalidarCatalogo } from "@/servidor/catalogo";
import { esquemaProfesional } from "@/dominio/esquemas";

/** Edición de la ficha pública e interna de un profesional (administración). */
export const PATCH = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  await exigir(req, { roles: ["administracion"] });
  const { id } = await params;
  const ref = db.collection("profesionales").doc(id);
  if (!(await ref.get()).exists) throw noEncontrado();
  const d = await cuerpo(req, esquemaProfesional);
  const lote = db.batch();
  lote.update(ref, {
    titulo: d.titulo,
    nombre: d.nombre,
    apellidos: d.apellidos,
    especialidadIds: d.especialidadIds,
    sedeIds: d.sedeIds,
    presentacion: d.presentacion,
    activo: d.activo,
    esTutor: d.esTutor,
  });
  lote.set(
    db.collection("profesionales_internos").doc(id),
    { numeroColegiado: d.numeroColegiado, telefonoInterno: d.telefonoInterno, notas: d.notas },
    { merge: true },
  );
  lote.update(db.collection("usuarios").doc(id), { nombre: d.nombre, apellidos: d.apellidos });
  await lote.commit();
  invalidarCatalogo();
  return { ok: true };
});
