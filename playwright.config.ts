import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  retries: 0,
  reporter: "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // webServer desativado de propósito: os testes de e2e precisam de um
  // PostgreSQL em execução e do banco já populado por `npm run db:seed`.
  // Suba a aplicação separadamente (`npm run dev` ou `npm run build && npm start`)
  // antes de rodar `npm run test:e2e`. Para usar outra URL, defina
  // PLAYWRIGHT_BASE_URL.
  //
  // webServer: {
  //   command: "npm run dev",
  //   url: "http://localhost:3000",
  //   reuseExistingServer: !process.env.CI,
  // },
});
