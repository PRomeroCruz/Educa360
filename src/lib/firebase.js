"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyDhUm-e6PbVyNRtUatYZKFBVMb-YWc7MIc",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "educa360-dev.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "educa360-dev",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:101009225415:web:4b5c267dfeb857b8d9b0e2",
};

export const usaEmuladores =
  process.env.NEXT_PUBLIC_USAR_EMULADORES === "true" ||
  (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_USAR_EMULADORES !== "false");

const app = getApps().length ? getApp() : initializeApp(config);
export const auth = getAuth(app);
export const db = getFirestore(app);

const marca = globalThis;
if (usaEmuladores && typeof window !== "undefined" && !marca.__educa360Emuladores) {
  marca.__educa360Emuladores = true;
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
