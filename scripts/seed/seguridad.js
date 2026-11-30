/**
 * Barreras para que los datos de prueba NUNCA lleguen a producción.
 * El seed solo se ejecuta si todo apunta a los emuladores locales y responden.
 */

export const PROYECTO = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "educa360-dev";
export const HOST_FIRESTORE = "127.0.0.1:8080";
export const HOST_AUTH = "127.0.0.1:9099";

const esLocal = (host) => /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host);

export async function comprobarEntorno() {
  const errores = [];

  if (process.env.NODE_ENV === "production") errores.push("NODE_ENV=production.");
  if (process.env.NEXT_PUBLIC_USAR_EMULADORES === "false") errores.push("NEXT_PUBLIC_USAR_EMULADORES=false (configuración de producción).");
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) errores.push("Hay credenciales de Google configuradas (GOOGLE_APPLICATION_CREDENTIALS).");
  if (process.env.FIREBASE_PRIVATE_KEY) errores.push("Hay una clave de cuenta de servicio configurada (FIREBASE_PRIVATE_KEY).");
  if (process.env.FIRESTORE_EMULATOR_HOST && !esLocal(process.env.FIRESTORE_EMULATOR_HOST))
    errores.push("FIRESTORE_EMULATOR_HOST no apunta a esta máquina.");
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST && !esLocal(process.env.FIREBASE_AUTH_EMULATOR_HOST))
    errores.push("FIREBASE_AUTH_EMULATOR_HOST no apunta a esta máquina.");
  if (!/^(educa360-dev|demo-[a-z0-9-]+)$/.test(PROYECTO)) errores.push(`El proyecto "${PROYECTO}" no es el de desarrollo.`);

  if (errores.length) {
    throw new Error(`Seed BLOQUEADO por seguridad:\n  - ${errores.join("\n  - ")}`);
  }

  // A partir de aquí el Admin SDK solo puede hablar con los emuladores.
  process.env.FIRESTORE_EMULATOR_HOST = HOST_FIRESTORE;
  process.env.FIREBASE_AUTH_EMULATOR_HOST = HOST_AUTH;

  for (const [nombre, url] of [
    ["Firestore", `http://${HOST_FIRESTORE}/`],
    ["Authentication", `http://${HOST_AUTH}/`],
  ]) {
    try {
      await fetch(url, { signal: AbortSignal.timeout(3000) });
    } catch {
      throw new Error(`El emulador de ${nombre} no responde en ${url}. Arráncalo antes con: firebase emulators:start`);
    }
  }
}

/** Vacía por completo los emuladores (Firestore y Authentication). */
export async function vaciarEmuladores() {
  const rutas = [
    `http://${HOST_FIRESTORE}/emulator/v1/projects/${PROYECTO}/databases/(default)/documents`,
    `http://${HOST_AUTH}/emulator/v1/projects/${PROYECTO}/accounts`,
  ];
  for (const url of rutas) {
    const r = await fetch(url, { method: "DELETE" });
    if (!r.ok) throw new Error(`No se pudo vaciar ${url} (${r.status}).`);
  }
}
