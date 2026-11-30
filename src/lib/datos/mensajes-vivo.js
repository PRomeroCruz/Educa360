"use client";

import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";

/**
 * Mensajes en tiempo real: Firestore avisa solo cuando llega uno nuevo, en lugar
 * de preguntar al servidor cada pocos segundos. Las reglas solo dejan escuchar
 * a las dos partes de la conversación.
 */
export function escucharMensajes(conversacionId, alCambiar, alError) {
  const q = query(collection(db, "conversaciones", conversacionId, "mensajes"), orderBy("creadoEn"), limit(500));
  return onSnapshot(
    q,
    (snap) =>
      alCambiar(
        snap.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            autorUid: x.autorUid,
            autorRol: x.autorRol,
            texto: x.texto,
            creadoEn: x.creadoEn?.toDate?.().toISOString() ?? new Date().toISOString(),
          };
        }),
      ),
    () => alError?.(),
  );
}
