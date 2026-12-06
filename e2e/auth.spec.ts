import { expect, test } from "@playwright/test";

// Estes testes exigem a aplicação rodando e um banco PostgreSQL criado e
// populado com `npm run db:seed` (a conta demo é criada pelo seed).
// Suba a aplicação com `npm run dev` antes de rodar `npm run test:e2e`.

const DEMO_EMAIL = "demo@meubolso.app";
const DEMO_PASSWORD = "demo1234";

async function loginAsDemo(page: import("@playwright/test").Page) {
  await page.getByLabel("E-mail", { exact: true }).fill(DEMO_EMAIL);
  await page.getByLabel("Senha", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test.describe("Autenticação", () => {
  test("a página de registro carrega", async ({ page }) => {
    await page.goto("/register");

    await expect(page).toHaveURL(/\/register/);
    await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Senha", { exact: true })).toBeVisible();
  });

  test("login com a conta demo leva ao dashboard", async ({ page }) => {
    await page.goto("/login");
    await loginAsDemo(page);

    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("logout volta para a tela de login", async ({ page }) => {
    await page.goto("/login");
    await loginAsDemo(page);
    await expect(page).toHaveURL(/\/dashboard/);

    // O layout renderiza o botão "Sair" no menu desktop e no topo mobile.
    // Filtramos pelo visível para não esbarrar no modo estrito do Playwright.
    await page
      .getByRole("button", { name: "Sair" })
      .filter({ visible: true })
      .click();

    await expect(page).toHaveURL(/\/login/);
  });
});
