/** Clave de almacenamiento del tema elegido. */
export const CLAVE_TEMA = "educa360-tema";

/**
 * Script que se ejecuta antes de pintar para evitar el parpadeo de tema.
 * Vive en un módulo normal (no "use client") porque lo usa el layout del servidor.
 */
export const scriptTema = `(function(){try{var t=localStorage.getItem('${CLAVE_TEMA}')||'sistema';var o=t==='oscuro'||(t==='sistema'&&matchMedia('(prefers-color-scheme: dark)').matches);if(o)document.documentElement.classList.add('dark')}catch(e){}})()`;
