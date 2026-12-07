export const DEMO_EMAIL = "demo@meubolso.app";

export function isDemoUser(email: string): boolean {
  return email.trim().toLowerCase() === DEMO_EMAIL;
}

export const DEMO_READ_ONLY_MESSAGE =
  "A conta de demonstração é somente leitura. Crie sua conta gratuita para testar o Meu Bolso.";
