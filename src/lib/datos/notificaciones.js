"use client";

import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc, where, writeBatch } from "firebase/firestore";
import { db } from "../firebase";

/**
 * Las notificaciones se leen en tiempo real desde Firestore: las reglas solo dejan
 * leer las propias y cambiar el campo `leida`.
 */
export function escucharNotificaciones(uid, alCambiar, alError) {
  const q = query(collection(db, "notificaciones"), where("uid", "==", uid), orderBy("creadoEn", "desc"), limit(30));
  return onSnapshot(
    q,
    (snap) =>
      alCambiar(
        snap.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            uid: x.uid,
            titulo: x.titulo,
            texto: x.texto,
            enlace: x.enlace ?? null,
            leida: !!x.leida,
            creadoEn: x.creadoEn?.toDate?.().toISOString() ?? new Date().toISOString(),
          };
        }),
      ),
    () => alError?.(),
  );
}

export const marcarLeida = (id) => updateDoc(doc(db, "notificaciones", id), { leida: true });

export async function marcarTodasLeidas(ids) {
  const lote = writeBatch(db);
  ids.forEach((id) => lote.update(doc(db, "notificaciones", id), { leida: true }));
  await lote.commit();
}
