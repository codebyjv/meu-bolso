import { afterEach, describe, expect, it, vi } from "vitest";

import { buildPasswordResetEmail, sendMail } from "@/lib/mail";

const RESET_URL = "https://app.exemplo.com/reset-password?token=abc-123";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("buildPasswordResetEmail", () => {
  it("monta assunto, texto e HTML com o link", () => {
    const message = buildPasswordResetEmail("João", RESET_URL);

    expect(message.subject).toContain("senha");
    expect(message.text).toContain("João");
    expect(message.text).toContain(RESET_URL);
    expect(message.text).toContain("60 minutos");
    expect(message.html).toContain(`href="${RESET_URL}"`);
  });

  it("escapa HTML do nome", () => {
    const message = buildPasswordResetEmail("<script>alert(1)</script>", RESET_URL);

    expect(message.html).not.toContain("<script>alert(1)</script>");
    expect(message.html).toContain("&lt;script&gt;");
  });

  it("não preenche o destinatário", () => {
    expect(buildPasswordResetEmail("João", RESET_URL).to).toBe("");
  });
});

describe("sendMail", () => {
  it("usa o console quando não há RESEND_API_KEY", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const info = vi.spyOn(console, "info").mockImplementation(() => {});

    const result = await sendMail({
      to: "pessoa@exemplo.com",
      subject: "Teste",
      text: "corpo",
      html: "<p>corpo</p>",
    });

    expect(result).toEqual({ delivered: false, provider: "console" });
    expect(info).toHaveBeenCalledOnce();
  });

  it("envia pela API do Resend quando a chave existe", async () => {
    vi.stubEnv("RESEND_API_KEY", "teste-chave");
    vi.stubEnv("MAIL_FROM", "Meu Bolso <teste@exemplo.com>");
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    const result = await sendMail({
      to: "pessoa@exemplo.com",
      subject: "Teste",
      text: "corpo",
      html: "<p>corpo</p>",
    });

    expect(result).toEqual({ delivered: true, provider: "resend" });

    const [url, init] = fetchMock.mock.calls[0];
    const body = JSON.parse(String(init?.body));

    expect(url).toBe("https://api.resend.com/emails");
    expect(body.from).toBe("Meu Bolso <teste@exemplo.com>");
    expect(body.to).toBe("pessoa@exemplo.com");
  });

  it("lança erro sem vazar o corpo quando o Resend falha", async () => {
    vi.stubEnv("RESEND_API_KEY", "teste-chave");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("detalhe interno secreto", { status: 422 }),
    );

    await expect(
      sendMail({
        to: "pessoa@exemplo.com",
        subject: "Teste",
        text: "corpo",
        html: "<p>corpo</p>",
      }),
    ).rejects.toThrow("status 422");
  });
});
