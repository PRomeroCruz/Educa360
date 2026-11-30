import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, conflicto } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc } from "@/servidor/utilidades";
import { esquemaContenido } from "@/dominio/esquemas";
import type { Contenido } from "@/dominio/tipos";

/** Contenidos del portal con borrador y publicado (Sprint 9). Solo el editor. */
export const GET = ruta(async (req) => {
  await exigir(req, { roles: ["editor"] });
  const snap = await db.collection("contenidos").orderBy("actualizadoEn", "desc").get();
  return {
    contenidos: snap.docs.map((d) => {
      const c = doc<Contenido>(d);
      return { ...c, tieneCambiosSinPublicar: !c.publicado || JSON.stringify(c.publicado) !== JSON.stringify(c.borrador) };
    }),
  };
});

export const POST = ruta(async (req) => {
  const s = await exigir(req, { roles: ["editor"] });
  const d = await cuerpo(req, esquemaContenido);
  const repetido = await db.collection("contenidos").where("slug", "==", d.slug).limit(1).get();
  if (!repetido.empty) throw conflicto("Ya existe un contenido con esa dirección (slug).");
  const ref = await db.collection("contenidos").add({
    tipo: d.tipo,
    slug: d.slug,
    borrador: { titulo: d.titulo, resumen: d.resumen, cuerpo: d.cuerpo, imagenUrl: d.imagenUrl || null, imagenAlt: d.imagenAlt || null },
    publicado: null,
    publicadoEn: null,
    actualizadoEn: Timestamp.now(),
    actualizadoPor: s.uid,
  });
  return { id: ref.id };
});
