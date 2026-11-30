/**
 * Carga de datos de prueba de Educa360 (Sprint 6: "carga repetible de datos de prueba").
 *
 *   npm run seed         → crea o actualiza cuentas y datos (no duplica nada)
 *   npm run seed:reset   → vacía los emuladores y carga todo de cero
 *
 * Solo funciona contra los emuladores locales: ver seguridad.js.
 */
import { comprobarEntorno, PROYECTO, vaciarEmuladores } from "./seguridad.js";

async function principal() {
  const reiniciar = process.argv.includes("--reset");
  const inicio = Date.now();

  await comprobarEntorno();
  // Importar el Admin SDK DESPUÉS de fijar los emuladores.
  const { initializeApp } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const { getFirestore } = await import("firebase-admin/firestore");
  const { CONTRASENA, COLECCIONES_TEMPORALES, CUENTAS, generar } = await import("./datos.js");

  const app = initializeApp({ projectId: PROYECTO });
  const auth = getAuth(app);
  const db = getFirestore(app);
  db.settings({ ignoreUndefinedProperties: true });

  if (reiniciar) {
    console.log("· Vaciando los emuladores…");
    await vaciarEmuladores();
  } else {
    // Sin reiniciar: se quitan solo los datos temporales que puso el seed anterior,
    // para que las fechas relativas a hoy no dejen citas o cerrojos huérfanos.
    // Lo que hayas creado tú desde la app se conserva.
    let borrados = 0;
    for (const col of COLECCIONES_TEMPORALES) {
      const snap = await db.collection(col).where("semilla", "==", true).get();
      for (let i = 0; i < snap.docs.length; i += 400) {
        const lote = db.batch();
        snap.docs.slice(i, i + 400).forEach((d) => lote.delete(d.ref));
        await lote.commit();
      }
      borrados += snap.size;
    }
    // Contadores de intentos: se ponen a cero para no quedarse bloqueado probando.
    const limites = await db.collection("limites").get();
    for (let i = 0; i < limites.docs.length; i += 400) {
      const lote = db.batch();
      limites.docs.slice(i, i + 400).forEach((d) => lote.delete(d.ref));
      await lote.commit();
    }
    if (borrados) console.log(`· Retirados ${borrados} documentos de la carga anterior.`);
  }

  // 1) Cuentas de Authentication con UID fijo (crear o actualizar)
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

  // 2) Firestore en lotes de 400 escrituras
  console.log("· Datos de Firestore…");
  const docs = generar();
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

  console.log("\n✔ Datos de prueba cargados en", ((Date.now() - inicio) / 1000).toFixed(1), "s");
  console.table([...porColeccion.entries()].map(([coleccion, documentos]) => ({ coleccion, documentos })));
  console.log(`\nContraseña de TODAS las cuentas: ${CONTRASENA}`);
  console.table(CUENTAS.map((c) => ({ correo: c.email, rol: c.rol, nota: c.nota.slice(0, 60) })));
  console.log("Perfiles con segundo factor (profesional, alumno): código actual en http://localhost:3000/dev/correos\n");
}

principal()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(`\n✖ ${e instanceof Error ? e.message : e}\n`);
    process.exit(1);
  });
