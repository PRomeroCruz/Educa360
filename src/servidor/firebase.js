import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

/**
 * Único punto de entrada al Admin SDK. Con NEXT_PUBLIC_USAR_EMULADORES=true
 * (o en desarrollo sin configurar) todo apunta a los emuladores locales.
 */
export const PROYECTO = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "educa360-dev";

export const usaEmuladores =
  process.env.NEXT_PUBLIC_USAR_EMULADORES === "true" ||
  (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_USAR_EMULADORES !== "false");

if (usaEmuladores) {
  process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
  process.env.FIREBASE_AUTH_EMULATOR_HOST ||= "127.0.0.1:9099";
}

function iniciar() {
  const existente = getApps()[0];
  if (existente) return existente;

  if (!usaEmuladores && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    return initializeApp({
      credential: cert({
        projectId: PROYECTO,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }),
      projectId: PROYECTO,
    });
  }
  return initializeApp({ projectId: PROYECTO });
}

const app = iniciar();

export const adminAuth = getAuth(app);

const globalDb = globalThis;
export const db =
  globalDb.__educa360Db ??
  (() => {
    const instancia = getFirestore(app);
    instancia.settings({ ignoreUndefinedProperties: true });
    globalDb.__educa360Db = instancia;
    return instancia;
  })();
