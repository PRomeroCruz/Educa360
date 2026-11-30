/**
 * Carga los datos ficticios en el proyecto de Firebase de la DEMO PÚBLICA.
 *
 *   npm run seed:demo -- --proyecto=educa360-demo --confirmo-que-es-demo
 *
 * Lee las credenciales de `.env.demo.local` (nunca se sube a Git).
 * Barreras para no tocar nunca un proyecto real:
 *   1. El nombre del proyecto tiene que contener "demo" y coincidir con el escrito en la orden.
 *   2. La cuenta de servicio tiene que ser de ESE proyecto.
 *   3. Hay que escribir --confirmo-que-es-demo.
 *   4. Si el proyecto ya tiene usuarios y no está marcado como demo (`sistema/demo`), se niega.
 */
import { cargarCuentasYDatos, quitarTemporales } from "./cargar.js";

function fallar(motivo) {
  throw new Error(`Carga de la demo BLOQUEADA:\n  - ${motivo}`);
}

async function principal() {
  const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
  const proyectoOrden = arg("proyecto");
  const proyecto = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const emailServicio = process.env.FIREBASE_CLIENT_EMAIL ?? "";
  const clave = process.env.FIREBASE_PRIVATE_KEY;

  if (!process.argv.includes("--confirmo-que-es-demo")) fallar("Falta --confirmo-que-es-demo.");
  if (!proyectoOrden) fallar("Indica el proyecto: --proyecto=educa360-demo");
  if (proyectoOrden !== proyecto) fallar(`La orden dice "${proyectoOrden}" pero .env.demo.local apunta a "${proyecto}".`);
  if (!/demo/.test(proyecto)) fallar(`"${proyecto}" no parece un proyecto de demo (su nombre debe contener "demo").`);
  if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST)
    fallar("Hay variables de los emuladores activas; para los emuladores usa npm run seed.");
  if (!clave || !emailServicio) fallar("Faltan FIREBASE_CLIENT_EMAIL y FIREBASE_PRIVATE_KEY en .env.demo.local.");
  if (!emailServicio.endsWith(`@${proyecto}.iam.gserviceaccount.com`))
    fallar("La cuenta de servicio no pertenece al proyecto de la demo.");

  const { initializeApp, cert } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const { getFirestore, Timestamp } = await import("firebase-admin/firestore");
  const { CONTRASENA, COLECCIONES_TEMPORALES, CUENTAS, generar } = await import("./datos.js");

  const app = initializeApp({
    credential: cert({ projectId: proyecto, clientEmail: emailServicio, privateKey: clave.replace(/\\n/g, "\n") }),
    projectId: proyecto,
  });
  const auth = getAuth(app);
  const db = getFirestore(app);
  db.settings({ ignoreUndefinedProperties: true });

  // Barrera 4: el proyecto debe estar vacío o ser ya una demo.
  const marca = db.doc("sistema/demo");
  const [marcaSnap, usuarios] = await Promise.all([marca.get(), db.collection("usuarios").limit(1).get()]);
  if (!marcaSnap.exists && !usuarios.empty) fallar("El proyecto tiene usuarios y no está marcado como demo.");
  await marca.set({ demo: true, actualizadoEn: Timestamp.now() }, { merge: true });

  const inicio = Date.now();
  const borrados = await quitarTemporales(db, COLECCIONES_TEMPORALES);
  if (borrados) console.log(`· Retirados ${borrados} documentos de la carga anterior.`);

  // Los códigos del segundo factor de las cuentas demo se pueden mostrar en pantalla (ver /api/demo/codigo).
  const docs = generar().map((d) =>
    d.ruta.startsWith("segundo_factor/") ? { ...d, datos: { ...d.datos, demo: true } } : d,
  );
  const porColeccion = await cargarCuentasYDatos({ auth, db, CUENTAS, CONTRASENA, docs });

  console.log(`\n✔ Demo cargada en ${proyecto} en ${((Date.now() - inicio) / 1000).toFixed(1)} s`);
  console.table([...porColeccion.entries()].map(([coleccion, documentos]) => ({ coleccion, documentos })));
}

principal()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(`\n✖ ${e instanceof Error ? e.message : e}\n`);
    process.exit(1);
  });
