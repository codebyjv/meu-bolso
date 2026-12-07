import { describe, expect, it } from "vitest";

import {
  RESET_TOKEN_TTL_MINUTES,
  createResetToken,
  hashToken,
  isTokenExpired,
} from "@/lib/tokens";

describe("createResetToken", () => {
  it("gera token e hash diferentes e hash de 64 caracteres", () => {
    const { token, tokenHash } = createResetToken();

    expect(token.length).toBeGreaterThanOrEqual(40);
    expect(token).not.toBe(tokenHash);
    expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("gera tokens distintos a cada chamada", () => {
    expect(createResetToken().token).not.toBe(createResetToken().token);
  });

  it("usa a validade de 60 minutos", () => {
    const before = Date.now();
    const { expiresAt } = createResetToken();
    const minutes = (expiresAt.getTime() - before) / 60000;

    expect(RESET_TOKEN_TTL_MINUTES).toBe(60);
    expect(minutes).toBeGreaterThan(59);
    expect(minutes).toBeLessThanOrEqual(60);
  });
});

describe("hashToken", () => {
  it("é determinístico e ignora espaços nas pontas", () => {
    const token = "abc123";

    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(`  ${token}  `)).toBe(hashToken(token));
  });

  it("bate com o hash guardado por createResetToken", () => {
    const { token, tokenHash } = createResetToken();

    expect(hashToken(token)).toBe(tokenHash);
  });
});

describe("isTokenExpired", () => {
  const now = new Date("2026-01-01T12:00:00Z");

  it("considera válido um prazo no futuro", () => {
    expect(isTokenExpired(new Date("2026-01-01T12:00:01Z"), now)).toBe(false);
  });

  it("considera expirado o instante exato do vencimento", () => {
    expect(isTokenExpired(now, now)).toBe(true);
  });

  it("considera expirado um prazo no passado", () => {
    expect(isTokenExpired(new Date("2026-01-01T11:59:59Z"), now)).toBe(true);
  });
});
