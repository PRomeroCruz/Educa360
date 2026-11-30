/**
 * Carga de datos de prueba de Educa360 (Sprint 6: "carga repetible de datos de prueba").
 *
 *   npm run seed         → crea o actualiza cuentas y datos (no duplica nada)
 *   npm run seed:reset   → vacía los emuladores y carga todo de cero
 *
 * Solo funciona contra los emuladores locales: ver seguridad.js.
 */
import { comprobarEntorno, PROYECTO, vaciarEmuladores } from "./seguridad.js";
import { cargarCuentasYDatos, quitarTemporales } from "./cargar.js";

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
    const borrados = await quitarTemporales(db, COLECCIONES_TEMPORALES);
    if (borrados) console.log(`· Retirados ${borrados} documentos de la carga anterior.`);
  }

  const porColeccion = await cargarCuentasYDatos({ auth, db, CUENTAS, CONTRASENA, docs: generar() });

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
