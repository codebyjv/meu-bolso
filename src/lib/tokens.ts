import { createHash, randomBytes } from "node:crypto";

export const RESET_TOKEN_TTL_MINUTES = 60;

export type ResetToken = {
  token: string;
  tokenHash: string;
  expiresAt: Date;
};

export function hashToken(token: string): string {
  return createHash("sha256").update(token.trim()).digest("hex");
}

export function createResetToken(): ResetToken {
  const token = randomBytes(32).toString("base64url");

  return {
    token,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000),
  };
}

export function isTokenExpired(
  expiresAt: Date,
  now: Date = new Date(),
): boolean {
  return expiresAt.getTime() <= now.getTime();
}
