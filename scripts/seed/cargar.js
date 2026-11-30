/**
 * Pasos de carga compartidos por el seed local (emuladores) y el de la demo
 * pública. Aquí no hay comprobaciones de seguridad: las hace quien llama.
 */

async function borrarEnLotes(db, docs) {
  for (let i = 0; i < docs.length; i += 400) {
    const lote = db.batch();
    docs.slice(i, i + 400).forEach((d) => lote.delete(d.ref));
    await lote.commit();
  }
}

/** Quita los documentos temporales marcados por una carga anterior y los contadores de intentos. */
export async function quitarTemporales(db, colecciones) {
  let borrados = 0;
  for (const col of colecciones) {
    const snap = await db.collection(col).where("semilla", "==", true).get();
    await borrarEnLotes(db, snap.docs);
    borrados += snap.size;
  }
  // Contadores de intentos: se ponen a cero para no quedarse bloqueado probando.
  await borrarEnLotes(db, (await db.collection("limites").get()).docs);
  return borrados;
}

/** Crea o actualiza las cuentas (UID fijo) y escribe los documentos. Devuelve el recuento por colección. */
export async function cargarCuentasYDatos({ auth, db, CUENTAS, CONTRASENA, docs }) {
  console.log("· Cuentas de prueba…");
  for (const c of CUENTAS) {
    const datos = {
      email: c.email,
      password: CONTRASENA,
      displayName: `${c.nombre} ${c.apellidos}`,
      emailVerified: true,
      disabled: c.activo === false,
    };
    const existe = await auth.getUser(c.uid).catch(() => null);
    if (existe) await auth.updateUser(c.uid, datos);
    else await auth.createUser({ uid: c.uid, ...datos });
    // El rol va en el token (para las reglas) y en usuarios/{uid} (para el servidor).
    await auth.setCustomUserClaims(c.uid, { rol: c.rol });
  }

  console.log("· Datos de Firestore…");
  for (let i = 0; i < docs.length; i += 400) {
    const lote = db.batch();
    for (const d of docs.slice(i, i + 400)) lote.set(db.doc(d.ruta), d.datos);
    await lote.commit();
  }

  const porColeccion = new Map();
  for (const d of docs) {
    const col = d.ruta
      .split("/")
      .slice(0, -1)
      .filter((_, i) => i % 2 === 0)
      .join("/");
    porColeccion.set(col, (porColeccion.get(col) ?? 0) + 1);
  }
  return porColeccion;
}
