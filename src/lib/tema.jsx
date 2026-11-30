"use client";

import { useEffect, useState } from "react";

import { CLAVE_TEMA as CLAVE } from "./tema-script";

function aplicar(t) {
  const oscuro = t === "oscuro" || (t === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", oscuro);
}

export function useTema() {
  const [tema, setTema] = useState("sistema");
  useEffect(() => {
    try {
      setTema(localStorage.getItem(CLAVE) || "sistema");
    } catch {
      /* almacenamiento no disponible */
    }
  }, []);
  const cambiar = (t) => {
    setTema(t);
    try {
      localStorage.setItem(CLAVE, t);
    } catch {
      /* preferencia solo para esta visita */
    }
    aplicar(t);
  };
  return [tema, cambiar];
}
