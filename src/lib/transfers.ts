/**
 * Regras puras de transferência entre contas e de progresso de meta.
 *
 * Transferência não é receita nem despesa: o dinheiro apenas muda de conta.
 * Usamos `accountId` como origem e `transferAccountId` como destino.
 */

export type TransferValidationInput = {
  /** Valor em centavos, sempre positivo */
  amountCents: number;
  fromAccountId?: string | null;
  toAccountId?: string | null;
  /** Saldo atual da conta de origem, quando conhecido */
  fromBalanceCents?: number;
};

export type TransferValidation =
  | { ok: true }
  | { ok: false; message: string };

/** Valida uma transferência entre duas contas do mesmo usuário. */
export function validateTransfer(
  input: TransferValidationInput,
): TransferValidation {
  const fromAccountId = input.fromAccountId?.trim();
  const toAccountId = input.toAccountId?.trim();

  if (!fromAccountId) {
    return { ok: false, message: "Escolha a conta de origem" };
  }

  if (!toAccountId) {
    return { ok: false, message: "Escolha a conta de destino" };
  }

  if (fromAccountId === toAccountId) {
    return {
      ok: false,
      message: "A conta de origem e a de destino devem ser diferentes",
    };
  }

  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    return { ok: false, message: "Informe um valor maior que zero" };
  }

  if (
    typeof input.fromBalanceCents === "number" &&
    input.amountCents > input.fromBalanceCents
  ) {
    return { ok: false, message: "Saldo insuficiente na conta de origem" };
  }

  return { ok: true };
}

/**
 * Rótulo curto de uma transferência: "Conta A -> Conta B".
 * Sem destino, assume que o dinheiro saiu do app.
 */
export function transferLabel(
  fromName: string,
  toName?: string | null,
): string {
  const destination = toName?.trim() ? toName.trim() : "Fora do app";
  return `${fromName} -> ${destination}`;
}

export type GoalProgress = {
  hasGoal: boolean;
  /** Percentual arredondado, limitado a 100 */
  percentage: number;
  /** Quanto falta para a meta, nunca negativo */
  remainingCents: number;
  reached: boolean;
};

/** Progresso de uma caixinha em relação à meta. */
export function goalProgress(
  balanceCents: number,
  goalCents?: number | null,
): GoalProgress {
  if (!goalCents || goalCents <= 0) {
    return {
      hasGoal: false,
      percentage: 0,
      remainingCents: 0,
      reached: false,
    };
  }

  const balance = Number.isFinite(balanceCents)
    ? Math.max(0, balanceCents)
    : 0;

  return {
    hasGoal: true,
    percentage: Math.min(100, Math.round((balance / goalCents) * 100)),
    remainingCents: Math.max(0, goalCents - balance),
    reached: balance >= goalCents,
  };
}
