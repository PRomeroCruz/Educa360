import { z } from "zod";
import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, conflicto, noEncontrado, ErrorApi } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { auditar } from "@/servidor/auditoria";
import { doc } from "@/servidor/utilidades";
import { esquemaContenido } from "@/dominio/esquemas";
import type { Contenido } from "@/dominio/tipos";

async function cargar(id: string) {
  const ref = db.collection("contenidos").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw noEncontrado("Ese contenido no existe.");
  return { ref, c: doc<Contenido>(snap) };
}

export const GET = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  await exigir(req, { roles: ["editor"] });
  const { id } = await params;
  return { contenido: (await cargar(id)).c };
});

/** Guarda el borrador. Lo publicado no cambia hasta pulsar «Publicar». */
export const PATCH = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["editor"] });
  const { id } = await params;
  const { ref, c } = await cargar(id);
  const d = await cuerpo(req, esquemaContenido);
  if (d.slug !== c.slug) {
    const repetido = await db.collection("contenidos").where("slug", "==", d.slug).limit(1).get();
    if (!repetido.empty) throw conflicto("Ya existe un contenido con esa dirección (slug).");
  }
  await ref.update({
    tipo: d.tipo,
    slug: d.slug,
    borrador: { titulo: d.titulo, resumen: d.resumen, cuerpo: d.cuerpo, imagenUrl: d.imagenUrl || null, imagenAlt: d.imagenAlt || null },
    actualizadoEn: Timestamp.now(),
    actualizadoPor: s.uid,
  });
  return { ok: true };
});

/** Publicar o retirar. Se copia a `contenidos_publicados`, lo único que lee el público. */
export const POST = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["editor"] });
  const { id } = await params;
  const { accion } = await cuerpo(req, z.object({ accion: z.enum(["publicar", "retirar"]) }));
  const { ref, c } = await cargar(id);
  const publicoRef = db.collection("contenidos_publicados").doc(c.slug);

  if (accion === "publicar") {
    // Ninguna imagen sin texto alternativo (Sprint 9): se comprueba también aquí.
    if (c.borrador.imagenUrl && (c.borrador.imagenAlt ?? "").trim().length < 5) {
      throw new ErrorApi("DATOS_NO_VALIDOS", "No se puede publicar una imagen sin texto alternativo.");
    }
    const ahora = Timestamp.now();
    const lote = db.batch();
    lote.update(ref, { publicado: c.borrador, publicadoEn: ahora });
    lote.set(publicoRef, { tipo: c.tipo, slug: c.slug, ...c.borrador, publicadoEn: ahora });
    await lote.commit();
    await auditar(s, { accion: "contenido_publicado", recurso: "contenido", recursoId: id });
  } else {
    const lote = db.batch();
    lote.update(ref, { publicado: null, publicadoEn: null });
    lote.delete(publicoRef);
    await lote.commit();
  }
  return { ok: true };
});
