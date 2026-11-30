/** Une clases CSS ignorando las vacías. Módulo normal: sirve en servidor y en cliente. */
export const cx = (...c) => c.filter(Boolean).join(" ");
