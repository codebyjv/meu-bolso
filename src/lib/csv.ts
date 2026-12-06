import type { ParsedTransaction, ParseResult } from "@/types";
import { normalize } from "./categorize";
import { parseAmountToCents } from "./money";

/**
 * Leitor de extratos CSV de bancos.
 *
 * O formato varia muito entre bancos, então tentamos detectar:
 * - delimitador ";" ou "," pela linha de cabeçalho;
 * - colunas de data, valor, descrição e identificador por nomes conhecidos.
 */

const DATE_ALIASES = ["data", "date", "dt"];
const AMOUNT_ALIASES = ["valor", "value", "montante", "quantia", "amount"];
const DESCRIPTION_ALIASES = [
  "descricao",
  "historico",
  "memo",
  "lancamento",
  "description",
];
const EXTERNAL_ID_ALIASES = ["id", "fitid", "identificador"];

interface CSVOptions {
  delimiter?: string;
  dateFormat?: "br" | "iso";
}

/** Remove o BOM (marca de UTF-8) do início do arquivo. */
function stripBom(value: string): string {
  return value.charCodeAt(0) === 0xfeff ? value.slice(1) : value;
}

/** Detecta o delimitador pela linha de cabeçalho (o que aparecer mais). */
function detectDelimiter(headerLine: string): string {
  const semicolons = (headerLine.match(/;/g) ?? []).length;
  const commas = (headerLine.match(/,/g) ?? []).length;
  return semicolons >= commas ? ";" : ",";
}

/**
 * Divide uma linha CSV respeitando aspas e aspas escapadas ("").
 * Campos entre aspas podem conter o delimitador.
 */
function splitLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(current);
  return cells;
}

/** Normaliza o nome de uma coluna para comparar sem acento/caixa. */
function normalizeHeader(value: string): string {
  return normalize(value)
    .replace(/^["']|["']$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Localiza a primeira coluna cujo nome está na lista de apelidos. */
function findColumn(headers: string[], aliases: string[]): number {
  return headers.findIndex((header) => aliases.includes(header));
}

/** Monta YYYY-MM-DD validando a existência real da data. */
function buildDate(year: number, month: number, day: number): string | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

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
 * Converte datas dd/mm/yyyy, dd-mm-yyyy ou yyyy-mm-dd para YYYY-MM-DD.
 * `preferred` apenas define qual formato é tentado primeiro.
 */
function parseDate(raw: string, preferred?: "br" | "iso"): string | null {
  const text = raw.trim();
  if (!text) return null;

  const brMatch = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(text);
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);

  const tryBR = (): string | null => {
    if (!brMatch) return null;
    return buildDate(Number(brMatch[3]), Number(brMatch[2]), Number(brMatch[1]));
  };

  const tryISO = (): string | null => {
    if (!isoMatch) return null;
    return buildDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  };

  if (preferred === "iso") return tryISO() ?? tryBR();
  return tryBR() ?? tryISO();
}

/**
 * Interpreta o conteúdo de um arquivo CSV.
 * Linhas em branco, cabeçalho e linhas incompletas são contabilizadas em `skipped`;
 * linhas inválidas geram erro com o número da linha.
 */
export function parseCSV(content: string, options: CSVOptions = {}): ParseResult {
  const transactions: ParsedTransaction[] = [];
  const errors: string[] = [];
  let skipped = 0;

  if (typeof content !== "string" || content.trim() === "") {
    return { transactions, errors: ["Arquivo CSV vazio"], skipped };
  }

  // Normaliza quebras de linha (CRLF/CR) para facilitar a contagem de linhas.
  const lines = stripBom(content).replace(/\r\n?/g, "\n").split("\n");

  const headerIndex = lines.findIndex((line) => line.trim() !== "");
  if (headerIndex === -1) {
    return { transactions, errors: ["Arquivo CSV vazio"], skipped };
  }

  const headerLine = lines[headerIndex] ?? "";

  const delimiter =
    options.delimiter && options.delimiter.length > 0
      ? options.delimiter.charAt(0)
      : detectDelimiter(headerLine);

  const headers = splitLine(headerLine, delimiter).map(normalizeHeader);

  const dateColumn = findColumn(headers, DATE_ALIASES);
  const amountColumn = findColumn(headers, AMOUNT_ALIASES);

  if (amountColumn === -1) {
    return { transactions: [], errors: ["Coluna de valor não encontrada"], skipped };
  }

  if (dateColumn === -1) {
    return { transactions: [], errors: ["Coluna de data não encontrada"], skipped };
  }

  const descriptionColumn = findColumn(headers, DESCRIPTION_ALIASES);
  const externalIdColumn = findColumn(headers, EXTERNAL_ID_ALIASES);

  // Linhas em branco antes do cabeçalho e o próprio cabeçalho são ignorados de propósito.
  skipped += headerIndex + 1;

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const rawLine = lines[i] ?? "";

    if (rawLine.trim() === "") {
      skipped++;
      continue;
    }

    const lineNumber = i + 1;
    const cells = splitLine(rawLine, delimiter);

    if (cells.length < headers.length) {
      errors.push(
        `Linha ${lineNumber}: colunas insuficientes (esperado ${headers.length}, encontrado ${cells.length})`,
      );
      skipped++;
      continue;
    }

    const rawDate = (cells[dateColumn] ?? "").trim();
    const rawAmount = (cells[amountColumn] ?? "").trim();

    const date = parseDate(rawDate, options.dateFormat);
    if (!date) {
      errors.push(`Linha ${lineNumber}: data inválida "${rawDate}"`);
      skipped++;
      continue;
    }

    const amountCents = parseAmountToCents(rawAmount);
    if (amountCents === null) {
      errors.push(`Linha ${lineNumber}: valor inválido "${rawAmount}"`);
      skipped++;
      continue;
    }

    const description =
      descriptionColumn >= 0 ? (cells[descriptionColumn] ?? "").trim() : "";

    const externalId =
      externalIdColumn >= 0 ? (cells[externalIdColumn] ?? "").trim() : "";

    const transaction: ParsedTransaction = {
      date,
      amountCents,
      description,
    };

    if (externalId) transaction.externalId = externalId;

    transactions.push(transaction);
  }

  return { transactions, errors, skipped };
}
