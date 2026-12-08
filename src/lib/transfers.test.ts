import { describe, expect, it } from "vitest";

import {
  goalProgress,
  transferLabel,
  validateTransfer,
} from "@/lib/transfers";

describe("validateTransfer", () => {
  it("aceita uma transferência válida", () => {
    expect(
      validateTransfer({
        amountCents: 10000,
        fromAccountId: "conta-corrente",
        toAccountId: "caixinha-viagem",
        fromBalanceCents: 50000,
      }),
    ).toEqual({ ok: true });
  });

  it("exige a conta de origem", () => {
    const result = validateTransfer({
      amountCents: 10000,
      fromAccountId: "",
      toAccountId: "caixinha",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/origem/i);
  });

  it("exige a conta de destino", () => {
    const result = validateTransfer({
      amountCents: 10000,
      fromAccountId: "conta-corrente",
      toAccountId: null,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/destino/i);
  });

  it("recusa origem igual ao destino", () => {
    const result = validateTransfer({
      amountCents: 10000,
      fromAccountId: "caixinha",
      toAccountId: "caixinha",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/diferentes/i);
  });

  it("recusa valores zerados, negativos ou fracionários", () => {
    for (const amountCents of [0, -100, 10.5]) {
      expect(
        validateTransfer({
          amountCents,
          fromAccountId: "conta-corrente",
          toAccountId: "caixinha",
        }).ok,
      ).toBe(false);
    }
  });

  it("recusa valor acima do saldo de origem", () => {
    const result = validateTransfer({
      amountCents: 60000,
      fromAccountId: "conta-corrente",
      toAccountId: "caixinha",
      fromBalanceCents: 50000,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/saldo insuficiente/i);
  });

  it("aceita valor exatamente igual ao saldo", () => {
    expect(
      validateTransfer({
        amountCents: 50000,
        fromAccountId: "conta-corrente",
        toAccountId: "caixinha",
        fromBalanceCents: 50000,
      }).ok,
    ).toBe(true);
  });
});

describe("transferLabel", () => {
  it("monta o rótulo com origem e destino", () => {
    expect(transferLabel("Conta corrente", "Caixinha viagem")).toBe(
      "Conta corrente -> Caixinha viagem",
    );
  });

  it("usa fora do app quando não há destino", () => {
    expect(transferLabel("Conta corrente")).toBe(
      "Conta corrente -> Fora do app",
    );
    expect(transferLabel("Conta corrente", "  ")).toBe(
      "Conta corrente -> Fora do app",
    );
  });
});

describe("goalProgress", () => {
  it("indica ausência de meta", () => {
    expect(goalProgress(50000, null)).toEqual({
      hasGoal: false,
      percentage: 0,
      remainingCents: 0,
      reached: false,
    });
    expect(goalProgress(50000, 0).hasGoal).toBe(false);
  });

  it("calcula o percentual e o valor restante", () => {
    expect(goalProgress(25000, 100000)).toEqual({
      hasGoal: true,
      percentage: 25,
      remainingCents: 75000,
      reached: false,
    });
  });

  it("arredonda o percentual", () => {
    expect(goalProgress(33333, 100000).percentage).toBe(33);
  });

  it("limita o percentual a 100 e zera o restante ao passar da meta", () => {
    expect(goalProgress(150000, 100000)).toEqual({
      hasGoal: true,
      percentage: 100,
      remainingCents: 0,
      reached: true,
    });
  });

  it("trata saldo zero ou negativo como progresso zero", () => {
    expect(goalProgress(0, 100000)).toEqual({
      hasGoal: true,
      percentage: 0,
      remainingCents: 100000,
      reached: false,
    });
    expect(goalProgress(-5000, 100000).percentage).toBe(0);
  });
});
