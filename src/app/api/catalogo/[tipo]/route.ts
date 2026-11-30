import { ruta, cuerpo, noEncontrado } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { invalidarCatalogo } from "@/servidor/catalogo";
import { ahora } from "@/servidor/utilidades";
import { ESQUEMAS_CATALOGO as ESQUEMAS, esTipoCatalogo as esTipo } from "@/servidor/tipos-catalogo";

/** Alta de sede, especialidad o servicio (Sprint 9), sin tocar la base de datos a mano. */
export const POST = ruta(async (req, { params }: { params: Promise<{ tipo: string }> }) => {
  await exigir(req, { roles: ["administracion"] });
  const { tipo } = await params;
  if (!esTipo(tipo)) throw noEncontrado();
  const datos = await cuerpo(req, ESQUEMAS[tipo]);
  const ref = await db.collection(tipo).add({ ...datos, creadoEn: ahora() });
  invalidarCatalogo();
  return { id: ref.id };
});
