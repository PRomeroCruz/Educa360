import { test, expect } from "@playwright/test";
import { entrar } from "./ayudas.js";

/**
 * Recorridos principales del portal con las cuentas de prueba.
 * Antes: `npm run seed` (o `npm run dev`, que carga los datos si están vacíos).
 */

test("la portada carga y lleva al acceso", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Educa360/);
  await page.goto("/acceso");
  await expect(page.getByLabel("Correo electrónico")).toBeVisible();
});

test("credenciales incorrectas: mismo mensaje exista o no la cuenta", async ({ page }) => {
  await page.goto("/acceso");
  await page.getByLabel("Correo electrónico").fill("paciente@educa360.test");
  await page.getByLabel("Contraseña", { exact: true }).fill("contraseña-mala");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("El correo o la contraseña no son correctos.")).toBeVisible();
  await expect(page).toHaveURL(/\/acceso/);
});

test("paciente: entra, ve su panel, su historia y su informe", async ({ page }) => {
  await entrar(page, "paciente@educa360.test");
  await expect(page).toHaveURL(/\/panel/);
  await expect(page.getByText("Tus próximas citas")).toBeVisible();

  await page.goto("/paciente/historia");
  await expect(page.getByRole("heading", { name: "Mi historia" })).toBeVisible();

  await page.goto("/informe/historia");
  await expect(page.getByText("Informe de historia clínica")).toBeVisible();
});

test("paciente: no puede entrar en zonas de otros perfiles", async ({ page }) => {
  await entrar(page, "paciente@educa360.test");
  await page.goto("/administracion/usuarios");
  await expect(page.getByText("No tienes permiso para ver esta página")).toBeVisible();
});

test("paciente: la API no le deja leer la lista de pacientes", async ({ page }) => {
  // Se toma el token de una petición real de la app y se usa para llamar a la API
  // directamente: el servidor debe negarlo aunque en pantalla no haya ningún botón.
  let token = null;
  page.on("request", (r) => {
    const h = r.headers().authorization;
    if (h && r.url().includes("/api/")) token = h;
  });
  await entrar(page, "paciente@educa360.test");
  await expect.poll(() => token).not.toBeNull();
  const r = await page.request.get("/api/pacientes", { headers: { Authorization: token } });
  expect(r.status()).toBe(403);
});

test("profesional: pasa el segundo factor y ve su agenda", async ({ page }) => {
  await entrar(page, "medico@educa360.test");
  await expect(page).toHaveURL(/\/panel/);
  await page.goto("/profesional/agenda");
  await expect(page.getByRole("heading", { name: "Mi agenda" })).toBeVisible();
});

test("administrador de sistema: llega a la auditoría", async ({ page }) => {
  await entrar(page, "sistema@educa360.test");
  await expect(page).toHaveURL(/\/sistema\/auditoria/);
});
