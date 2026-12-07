export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type MailResult = {
  delivered: boolean;
  provider: "resend" | "console";
};

const DEFAULT_FROM = "Meu Bolso <nao-responda@meubolso.app>";
const RESEND_ENDPOINT = "https://api.resend.com/emails";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildPasswordResetEmail(
  name: string,
  resetUrl: string,
): MailMessage {
  const displayName = name.trim();
  const safeName = escapeHtml(displayName || "tudo bem");
  const safeUrl = escapeHtml(resetUrl);

  const text = [
    `Olá, ${displayName || "tudo bem"}!`,
    "",
    "Recebemos um pedido para redefinir a senha da sua conta no Meu Bolso.",
    "Acesse o link abaixo para criar uma nova senha. Ele é válido por 60 minutos:",
    "",
    resetUrl,
    "",
    "Se não foi você, ignore este e-mail. Sua senha continua a mesma.",
    "",
    "Meu Bolso",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Redefinir sua senha do Meu Bolso</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background-color:#ffffff;border-radius:12px;padding:32px;border:1px solid #e2e8f0;">
            <tr>
              <td style="font-size:20px;font-weight:bold;color:#0f172a;padding-bottom:16px;">Meu Bolso</td>
            </tr>
            <tr>
              <td style="font-size:16px;line-height:1.6;padding-bottom:12px;">Olá, ${safeName}!</td>
            </tr>
            <tr>
              <td style="font-size:16px;line-height:1.6;padding-bottom:12px;">
                Recebemos um pedido para redefinir a senha da sua conta.
                Clique no botão abaixo para criar uma nova senha.
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:16px 0 20px;">
                <a href="${safeUrl}" style="display:inline-block;background-color:#0f766e;color:#ffffff;text-decoration:none;font-size:16px;font-weight:bold;padding:12px 24px;border-radius:8px;">Redefinir senha</a>
              </td>
            </tr>
            <tr>
              <td style="font-size:14px;line-height:1.6;color:#475569;padding-bottom:12px;">
                O link é válido por 60 minutos. Se o botão não funcionar, copie e cole este endereço no navegador:
              </td>
            </tr>
            <tr>
              <td style="font-size:13px;line-height:1.5;color:#0f766e;word-break:break-all;padding-bottom:20px;">
                ${safeUrl}
              </td>
            </tr>
            <tr>
              <td style="font-size:14px;line-height:1.6;color:#475569;padding-bottom:20px;">
                Se não foi você, ignore este e-mail. Sua senha continua a mesma.
              </td>
            </tr>
            <tr>
              <td style="font-size:12px;line-height:1.5;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:16px;">
                Este é um e-mail automático do Meu Bolso. Não responda.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {
    to: "",
    subject: "Redefinir sua senha do Meu Bolso",
    text,
    html,
  };
}

export async function sendMail(message: MailMessage): Promise<MailResult> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.info(
      [
        "[mail] E-mail não enviado (modo console).",
        `[mail] Para: ${message.to}`,
        `[mail] Assunto: ${message.subject}`,
        `[mail] ${message.text}`,
      ].join("\n"),
    );

    return { delivered: false, provider: "console" };
  }

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? DEFAULT_FROM,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    }),
  });

  if (!response.ok) {
    throw new Error(`Falha ao enviar e-mail (status ${response.status})`);
  }

  return { delivered: true, provider: "resend" };
}
