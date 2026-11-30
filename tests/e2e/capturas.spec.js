import { test } from "@playwright/test";
import { entrar } from "./ayudas.js";

/**
 * Genera las capturas del README en docs/capturas/ (npm run capturas).
 * No comprueba nada: solo hace fotos de las pantallas principales.
 */
test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: "light" });

const foto = (page, nombre) => page.screenshot({ path: `docs/capturas/${nombre}.png` });
const quieto = async (page) => {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
};

test("@capturas portada y acceso", async ({ page }) => {
  await page.goto("/");
  await quieto(page);
  await foto(page, "portada");
  await page.goto("/acceso");
  await quieto(page);
  await foto(page, "acceso");
});

test("@capturas paciente", async ({ page }) => {
  await entrar(page, "paciente@educa360.test");
  await quieto(page);
  await foto(page, "panel-paciente");
  await page.goto("/paciente/citas/nueva");
  await quieto(page);
  await foto(page, "pedir-cita");
  await page.goto("/paciente/historia");
  await quieto(page);
  await foto(page, "historia-paciente");
});

test("@capturas profesional", async ({ page }) => {
  await entrar(page, "medico@educa360.test");
  await page.goto("/profesional/agenda");
  await quieto(page);
  await foto(page, "agenda-profesional");
});

test("@capturas administración y sistema", async ({ page }) => {
  await entrar(page, "administracion@educa360.test");
  await page.goto("/administracion/calendario");
  await quieto(page);
  await foto(page, "calendario-administracion");
});

test("@capturas auditoría", async ({ page }) => {
  await entrar(page, "sistema@educa360.test");
  await quieto(page);
  await foto(page, "auditoria");
});
