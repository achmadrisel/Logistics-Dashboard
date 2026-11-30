import ExcelJS from "exceljs";

export type ImportSource = "master" | "form" | "karyawan";

/** Sheet that carries the data for each supported workbook type. */
export const SOURCE_SHEETS: Record<ImportSource, string> = {
  master: "GJE UPDATE FEB 2026",
  form: "Form Responses 1",
  karyawan: "Formresponses",
};

export class ImportError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "ImportError";
  }
}

export async function loadWorkbook(buffer: Buffer): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
  } catch {
    throw new ImportError("File is not a readable .xlsx workbook");
  }
  return workbook;
}

export function detectSource(workbook: ExcelJS.Workbook): ImportSource | null {
  for (const source of Object.keys(SOURCE_SHEETS) as ImportSource[]) {
    if (workbook.getWorksheet(SOURCE_SHEETS[source])) return source;
  }
  return null;
}

export function headerIndex(worksheet: ExcelJS.Worksheet): Map<string, number> {
  const index = new Map<string, number>();
  worksheet.getRow(1).eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const text = cellText(cell);
    if (text === null) return;
    const key = text.replace(/\s+/g, " ").trim().toLowerCase();
    if (!key || index.has(key)) return;
    index.set(key, colNumber);
  });
  return index;
}

export function findColumn(index: Map<string, number>, ...candidates: string[]): number | undefined {
  for (const candidate of candidates) {
    const exact = index.get(candidate);
    if (exact !== undefined) return exact;
  }
  for (const candidate of candidates) {
    for (const [key, column] of index) {
      if (key.startsWith(candidate)) return column;
    }
  }
  return undefined;
}

export function cellText(cell: ExcelJS.Cell | undefined): string | null {
  if (!cell) return null;
  return valueText(cell.value);
}

function valueText(value: ExcelJS.CellValue): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : null;
  }
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    if ("richText" in value) {
      const text = value.richText
        .map((run) => run.text)
        .join("")
        .trim();
      return text.length > 0 ? text : null;
    }
    if ("result" in value) return valueText(value.result);
    if ("hyperlink" in value) return valueText(value.text);
    if ("error" in value) return null;
  }
  return null;
}

export function clip(value: string | null, maxLength: number): string | null {
  if (value === null) return null;
  return value.length > maxLength ? value.slice(0, maxLength) : value;
}

/** Digits only: NIK cells sometimes carry a leading apostrophe or stray separators. */
export function normalizeNik(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/^['‘’]+/, "")
    .replace(/\D/g, "");
}

export function isValidNik(value: string): boolean {
  return /^\d{16}$/.test(value);
}

const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30);
const DAY_MS = 86_400_000;

function serialToIsoDate(serial: number): string | null {
  if (!Number.isFinite(serial)) return null;
  const date = new Date(EXCEL_EPOCH_MS + Math.round(serial * DAY_MS));
  return isoDateInRange(date);
}

function isoDateInRange(date: Date): string | null {
  const time = date.getTime();
  if (!Number.isFinite(time)) return null;
  const year = date.getUTCFullYear();
  if (year < 1900 || year > 2100) return null;
  return date.toISOString().slice(0, 10);
}

/** Excel serial (1900 system) or day-first `dd/mm/yyyy`; `"YYYY-MM-DD"`, else null. */
export function parseDateCell(value: unknown): string | null {
  if (value instanceof Date) return isoDateInRange(value);
  if (typeof value === "number") return serialToIsoDate(value);
  if (typeof value !== "string") return null;

  const text = value.trim();
  if (text.length === 0) return null;
  if (/^\d+(\.\d+)?$/.test(text)) return serialToIsoDate(Number(text));

  const match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || year < 1900 || year > 2100) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

/** Bank columns hold account numbers as text, but some files store them as scientific numbers. */
export function normalizeAccountNumber(value: string | null): string | null {
  if (value === null) return null;
  const text = value.trim();
  if (text.length === 0) return null;
  if (/^-?\d+(\.\d+)?e\+?\d+$/i.test(text)) {
    const numeric = Number(text);
    if (Number.isSafeInteger(numeric)) return String(numeric);
  }
  return text;
}
