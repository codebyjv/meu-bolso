/** Tipos compartilhados entre a server action de importação e o wizard no cliente. */
export interface ImportPreviewRowPayload {
  date: string;
  amountCents: number;
  description: string;
  externalId?: string;
  categoryId: string | null;
  duplicate: boolean;
}

export interface ImportPreviewPayload {
  fileName: string;
  rows: ImportPreviewRowPayload[];
  errors: string[];
  skipped: number;
  totalInCents: number;
  totalOutCents: number;
}

export interface PreviewImportResult {
  error: string | null;
  preview?: ImportPreviewPayload;
}

export interface CommitImportRow {
  date: string;
  amountCents: number;
  description: string;
  externalId?: string;
  categoryId?: string | null;
}

export interface CommitImportResult {
  error: string | null;
  imported?: number;
}
