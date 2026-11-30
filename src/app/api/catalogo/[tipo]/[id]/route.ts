import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, noEncontrado, conflicto } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { invalidarCatalogo } from "@/servidor/catalogo";
import { ESQUEMAS_CATALOGO as ESQUEMAS, esTipoCatalogo as esTipo } from "@/servidor/tipos-catalogo";

/**
 * Edición. Retirar algo en uso tiene una decisión escrita (Sprint 9):
 * no se puede desactivar una sede o un servicio con citas futuras activas,
 * ni una especialidad con servicios activos. Primero hay que reubicar o cancelar.
 */
export const PATCH = ruta(async (req, { params }: { params: Promise<{ tipo: string; id: string }> }) => {
  await exigir(req, { roles: ["administracion"] });
  const { tipo, id } = await params;
  if (!esTipo(tipo)) throw noEncontrado();
  const ref = db.collection(tipo).doc(id);
  const actual = await ref.get();
  if (!actual.exists) throw noEncontrado();
  const datos = await cuerpo(req, ESQUEMAS[tipo]);

  const desactiva =
    ("activa" in datos && datos.activa === false && actual.get("activa") !== false) ||
    ("activo" in datos && datos.activo === false && actual.get("activo") !== false);

  if (desactiva) {
    if (tipo === "especialidades") {
      const servicios = await db.collection("servicios").where("especialidadId", "==", id).where("activo", "==", true).count().get();
      if (servicios.data().count > 0) {
        throw conflicto(`No se puede desactivar: tiene ${servicios.data().count} servicios activos. Desactívalos antes.`);
      }
    } else {
      const campo = tipo === "sedes" ? "sedeId" : "servicioId";
      const futuras = await db
        .collection("citas")
        .where(campo, "==", id)
        .where("inicio", ">", Timestamp.now())
        .where("estado", "in", ["pendiente", "confirmada"])
        .count()
        .get();
      const n = futuras.data().count;
      if (n > 0) {
        throw conflicto(
          `No se puede desactivar: hay ${n} ${n === 1 ? "cita futura" : "citas futuras"}. Muévelas o cancélalas desde Citas y vuelve a intentarlo.`,
        );
      }
    }
  }

  await ref.update({ ...datos, actualizadoEn: Timestamp.now() });
  invalidarCatalogo();
  return { ok: true };
});
