/**
 * Arranque de desarrollo en UNA sola terminal:
 *   npm run dev
 *
 * 1. Arranca los emuladores de Firebase (si no estaban ya en marcha), recuperando
 *    los datos guardados en emulator-data/.
 * 2. Si la base de datos está vacía, carga los datos de prueba automáticamente.
 * 3. Arranca Next.js.
 *
 * Ctrl + C lo para todo y los emuladores guardan los datos antes de cerrarse.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createInterface } from "node:readline";

const PROYECTO = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "educa360-dev";
const FIRESTORE = "http://127.0.0.1:8080";
const AUTH = "http://127.0.0.1:9099";

const COLOR = { firebase: "\x1b[33m", next: "\x1b[36m", seed: "\x1b[35m", educa360: "\x1b[32m" };
const RESET = "\x1b[0m";
const log = (origen, texto) => console.log(`${COLOR[origen] ?? ""}[${origen}]${RESET} ${texto}`);

const hijos = [];
let cerrando = false;

function lanzar(origen, comando) {
  const hijo = spawn(comando, { shell: true, stdio: ["inherit", "pipe", "pipe"], env: { ...process.env, FORCE_COLOR: "1" } });
  for (const flujo of [hijo.stdout, hijo.stderr]) {
    createInterface({ input: flujo }).on("line", (linea) => log(origen, linea));
  }
  hijos.push(hijo);
  return hijo;
}

const responde = async (url) => {
  try {
    await fetch(url, { signal: AbortSignal.timeout(1500) });
    return true;
  } catch {
    return false;
  }
};

async function esperar(url, segundos) {
  for (let i = 0; i < segundos * 2; i++) {
    if (await responde(url)) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

/** ¿Hay ya usuarios cargados? (el emulador acepta "Bearer owner" para saltarse las reglas) */
async function hayDatos() {
  try {
    const r = await fetch(`${FIRESTORE}/v1/projects/${PROYECTO}/databases/(default)/documents/usuarios?pageSize=1`, {
      headers: { Authorization: "Bearer owner" },
    });
    const j = await r.json();
    return Array.isArray(j.documents) && j.documents.length > 0;
  } catch {
    return false;
  }
}

function ejecutar(origen, comando) {
  return new Promise((resolver) => {
    const hijo = lanzar(origen, comando);
    hijo.on("exit", (codigo) => resolver(codigo ?? 1));
  });
}

function parar(codigo = 0, porCtrlC = false) {
  if (cerrando) return;
  cerrando = true;
  log("educa360", "Parando… (los emuladores guardan los datos, espera unos segundos)");
  // En Windows, Ctrl + C ya llega a todos los procesos de la terminal; matarlos aquí
  // cortaría a los emuladores antes de guardar. En los demás casos, se les avisa.
  if (!(porCtrlC && process.platform === "win32")) {
    for (const h of hijos) if (h.exitCode === null) h.kill("SIGINT");
  }
  const salir = setTimeout(() => process.exit(codigo), 30_000);
  Promise.all(hijos.map((h) => (h.exitCode !== null ? null : new Promise((r) => h.on("exit", r))))).then(() => {
    clearTimeout(salir);
    process.exit(codigo);
  });
}

process.on("SIGINT", () => parar(0, true));
process.on("SIGTERM", () => parar(0));

async function principal() {
  // 1) Emuladores
  if ((await responde(FIRESTORE)) && (await responde(AUTH))) {
    log("educa360", "Los emuladores ya estaban en marcha: los reutilizo.");
  } else {
    const hayCopia = existsSync("emulator-data/firebase-export-metadata.json");
    const importar = hayCopia ? "--import=./emulator-data " : "";
    log(
      "educa360",
      hayCopia ? "Arrancando emuladores con los datos guardados…" : "Arrancando emuladores (primera vez, sin datos guardados)…",
    );
    const emuladores = lanzar("firebase", `firebase emulators:start ${importar}--export-on-exit=./emulator-data`);
    emuladores.on("exit", (codigo) => {
      if (!cerrando) {
        log("educa360", `Los emuladores se han cerrado (código ${codigo}). ¿Está instalado Firebase CLI y Java?`);
        parar(1);
      }
    });
    if (!(await esperar(FIRESTORE, 90)) || !(await esperar(AUTH, 30))) {
      log("educa360", "Los emuladores no han arrancado en 90 s. Revisa los mensajes de [firebase].");
      return parar(1);
    }
  }

  // 2) Datos de prueba si la base de datos está vacía
  if (await hayDatos()) {
    log("educa360", "Datos encontrados. (Para empezar de cero: npm run seed:reset)");
  } else {
    log("educa360", "Base de datos vacía: cargando datos de prueba…");
    const codigo = await ejecutar("seed", "node scripts/seed/index.js");
    if (codigo !== 0) log("educa360", "No se pudieron cargar los datos de prueba; la aplicación arranca igualmente.");
  }

  // 3) Next.js
  const next = lanzar("next", "npx next dev");
  next.on("exit", () => !cerrando && parar(0));

  log("educa360", "Aplicación:  http://localhost:3000");
  log("educa360", "Emuladores:  http://localhost:4000");
  log("educa360", "Correos y códigos 2FA:  http://localhost:3000/dev/correos");
  log("educa360", "Pulsa Ctrl + C para pararlo todo.");
}

principal().catch((e) => {
  console.error(e);
  parar(1);
});
