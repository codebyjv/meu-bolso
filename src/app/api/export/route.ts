import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { ENTRY_KIND_LABEL } from "@/lib/format";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

function cell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function amountToCSV(cents: number, kind: string): string {
  const signed = kind === "EXPENSE" ? -cents : cents;
  return (signed / 100).toFixed(2).replace(".", ",");
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Não autenticado", { status: 401 });
  }

  const entries = await prisma.entry.findMany({
    where: { userId: user.id },
    include: {
      account: { select: { name: true } },
      category: { select: { name: true } },
    },
    orderBy: { date: "desc" },
    take: 5000,
  });

  const header = ["Data", "Descrição", "Categoria", "Conta", "Tipo", "Valor (R$)"];
  const rows = entries.map((entry) => [
    entry.date.toISOString().slice(0, 10),
    entry.description,
    entry.category?.name ?? "",
    entry.account.name,
    ENTRY_KIND_LABEL[entry.kind] ?? entry.kind,
    amountToCSV(entry.amountCents, entry.kind),
  ]);

  // BOM para o Excel reconhecer UTF-8; ; como separador (padrão pt-BR).
  const csv =
    "\uFEFF" +
    [header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n") +
    "\r\n";

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="meu-bolso-lancamentos.csv"',
      "Cache-Control": "no-store",
    },
  });
}
