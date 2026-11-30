import { expect } from "@playwright/test";
import { codigoEn } from "../../src/servidor/totp.js";

export const CONTRASENA = "Educa360!";
// Clave común del segundo factor de las cuentas de prueba (scripts/seed/datos.js).
const SECRETO_PRUEBAS = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

/** Inicia sesión desde /acceso y, si el perfil lo pide, pasa el segundo factor. */
export async function entrar(page, email) {
  await page.goto("/acceso");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(CONTRASENA);
  await page.getByRole("button", { name: "Entrar" }).click();

  await page.waitForURL((url) => !url.pathname.startsWith("/acceso"));
  if (new URL(page.url()).pathname.startsWith("/segundo-factor")) {
    await page.getByLabel("Código de verificación").fill(codigoEn(SECRETO_PRUEBAS, Date.now()));
    await page.getByRole("button", { name: "Verificar" }).click();
    // La primera vez se enseñan los códigos de respaldo antes de seguir.
    const continuar = page.getByRole("button", { name: /Ya los he guardado/ });
    await Promise.race([
      continuar.waitFor({ timeout: 10_000 }).then(() => continuar.click()),
      page.waitForURL((url) => !url.pathname.startsWith("/segundo-factor"), { timeout: 10_000 }),
    ]).catch(() => undefined);
    await expect(page).not.toHaveURL(/segundo-factor/);
  }
}
