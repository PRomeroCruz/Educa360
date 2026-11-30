/**
 * Modo demo: se activa SOLO en el despliegue público de demostración con
 * NEXT_PUBLIC_MODO_DEMO=true. Muestra un aviso permanente de datos ficticios,
 * las cuentas de prueba en la pantalla de acceso y el código del segundo factor.
 */
export const MODO_DEMO = process.env.NEXT_PUBLIC_MODO_DEMO === "true";

export const CONTRASENA_DEMO = "Educa360!";

/** Una cuenta por perfil, para enseñar todo el portal. */
export const CUENTAS_DEMO = [
  { perfil: "Paciente", email: "paciente@educa360.test" },
  { perfil: "Profesional sanitario", email: "medico@educa360.test", dosPasos: true },
  { perfil: "Administración", email: "administracion@educa360.test" },
  { perfil: "Administrador de sistema", email: "sistema@educa360.test" },
  { perfil: "Alumno en prácticas", email: "alumno@educa360.test", dosPasos: true },
  { perfil: "Editor de contenidos", email: "editor@educa360.test" },
];
