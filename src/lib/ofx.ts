import type { ParsedTransaction, ParseResult } from "@/types";
import { parseAmountToCents } from "./money";

/**
 * Leitor de extratos OFX.
 *
 * OFX 1.x é um SGML em que várias tags não têm fechamento (ex.: <STMTTRN>);
 * OFX 2.x é XML com todas as tags fechadas. Para funcionar nos dois casos,
 * localizamos os blocos <STMTTRN> manualmente e extraímos as tags de forma
 * tolerante (o valor termina no próximo "<" ou no fim da linha).
 */

/** Remove entidades XML/SGML comuns de um texto. */
function decodeEntities(value: string): string {
  const entities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    "#39": "'",
  };

  return value.replace(/&(#39|amp|lt|gt|quot|apos);/gi, (match, name: string) => {
    return entities[name.toLowerCase()] ?? match;
  });
}

/**
 * Extrai o valor de uma tag tolerando ausência de fechamento.
 * Ex.: "<MEMO>Padaria" e "<MEMO>Padaria</MEMO>" retornam "Padaria".
 */
function extractTag(block: string, tag: string): string | undefined {
  const regex = new RegExp(`<${tag}\\b[^>]*>\\s*([^<\\r\\n]*)`, "i");
  const match = regex.exec(block);
  if (!match) return undefined;

  const value = decodeEntities((match[1] ?? "").trim());
  return value === "" ? undefined : value;
}

/** Calcula a linha (1-based) de um índice dentro do conteúdo original. */
function lineNumberAt(content: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (content[i] === "\n") line++;
  }
  return line;
}

/**
 * Converte DTPOSTED para YYYY-MM-DD.
 * Aceita "20240115", "20240115120000", "20240115120000.000[-3:BRT]", etc.
 * O sufixo de horário/timezone é ignorado de propósito.
 */
function parseOFXDate(raw: string): string | null {
  const match = /^(\d{4})(\d{2})(\d{2})/.exec(raw.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  // Valida datas reais (ex.: 31/02 não existe).
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  const yyyy = String(year).padStart(4, "0");
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Interpreta o conteúdo de um arquivo OFX (1.x ou 2.x).
 * Entradas inválidas não lançam exceção: retornam lista vazia e um erro.
 */
export function parseOFX(content: string): ParseResult {
  const transactions: ParsedTransaction[] = [];
  const errors: string[] = [];
  let skipped = 0;

  if (typeof content !== "string" || content.trim() === "") {
    return { transactions, errors: ["Arquivo OFX vazio"], skipped };
  }

  // Encontra o início de cada <STMTTRN ...> (mas não <STMTTRNRS>).
  const startRegex = /<STMTTRN\b[^>]*>/gi;
  const starts: Array<{ start: number; contentStart: number; line: number }> = [];

  let match: RegExpExecArray | null;
  while ((match = startRegex.exec(content)) !== null) {
    starts.push({
      start: match.index,
      contentStart: match.index + match[0].length,
      line: lineNumberAt(content, match.index),
    });
  }

  if (starts.length === 0) {
    return {
      transactions,
      errors: ["Nenhuma transação OFX encontrada no arquivo"],
      skipped,
    };
  }

  for (let i = 0; i < starts.length; i++) {
    const current = starts[i];
    if (!current) continue;

    const next = starts[i + 1];
    const limit = next ? next.start : content.length;

    // O bloco vai do fim da tag de abertura até o próximo <STMTTRN> (SGML) ou
    // até o fechamento </STMTTRN> (XML). Também corta no fim da lista.
    let block = content.slice(current.contentStart, limit);
    const closing = block.search(/<\/STMTTRN>|<\/BANKTRANLIST>/i);
    if (closing >= 0) block = block.slice(0, closing);

    const dateRaw = extractTag(block, "DTPOSTED");
    const amountRaw = extractTag(block, "TRNAMT");

    const date = dateRaw ? parseOFXDate(dateRaw) : null;
    const amountCents = amountRaw ? parseAmountToCents(amountRaw) : null;

    if (!date) {
      errors.push(`Transação sem data (linha ${current.line})`);
      skipped++;
      continue;
    }

    if (amountCents === null) {
      errors.push(`Transação sem valor (linha ${current.line})`);
      skipped++;
      continue;
    }

    // Prefere MEMO; usa NAME quando não existe MEMO.
    const memo = extractTag(block, "MEMO");
    const name = extractTag(block, "NAME");
    const description = memo ?? name ?? "";

    const fitid = extractTag(block, "FITID");

    const transaction: ParsedTransaction = {
      date,
      amountCents,
      description,
    };

    if (fitid) transaction.externalId = `ofx:${fitid}`;

    transactions.push(transaction);
  }

  return { transactions, errors, skipped };
}
