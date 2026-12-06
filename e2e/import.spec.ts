import { Buffer } from "node:buffer";
import { expect, test } from "@playwright/test";

// Este teste exige a aplicação rodando e um banco PostgreSQL criado e
// populado com `npm run db:seed` (a conta demo é criada pelo seed).
// Suba a aplicação com `npm run dev` antes de rodar `npm run test:e2e`.
//
// O conteúdo abaixo segue o formato mais comum aceito pelo parser CSV:
// cabeçalho e uma linha com data, descrição e valor. Se o parser mudar de
// delimitador, ajuste o fixture junto com os testes unitários em tests/.

const DEMO_EMAIL = "demo@meubolso.app";
const DEMO_PASSWORD = "demo1234";

const CSV_FIXTURE = [
  "Data,Descrição,Valor",
  "2026-01-05,Supermercado,-150.00",
].join("\n");

test("pré-visualiza a importação de um extrato CSV", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill(DEMO_EMAIL);
  await page.getByLabel("Senha", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/import");

  await page.locator('input[type="file"]').setInputFiles({
    name: "extrato.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(CSV_FIXTURE, "utf-8"),
  });

  // O arquivo só é lido depois de enviar o formulário de análise.
  await page.getByRole("button", { name: "Analisar arquivo" }).click();

  // A pré-visualização deve mostrar a linha lida do arquivo...
  await expect(page.getByRole("table")).toBeVisible();
  await expect(
    page.getByRole("row", { name: /Supermercado/ }),
  ).toBeVisible();

  // ...e o botão de confirmação só aparece depois da leitura.
  await expect(
    page.getByRole("button", { name: "Confirmar importação" }),
  ).toBeVisible();
});
