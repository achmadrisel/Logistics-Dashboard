import { CodExtractionError, CodSyncError } from "./errors";

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export type CodScriptRecord = {
  bulan: string;
  mitra: string;
  kodeDp: string;
  nik: string;
  nama: string;
  tanggal: string;
  nominalCod: number;
  angsuranAwal: number;
};

export type CodCase = {
  row?: number | string;
  bulan?: unknown;
  kodeDp?: unknown;
  nik?: unknown;
  nama?: unknown;
  nominalCod?: unknown;
  totalAngsuran?: unknown;
  status?: unknown;
  tanggal?: unknown;
};

export type CodCasesResponse = {
  ok: true;
  sheet: string;
  count: number;
  data: CodCase[];
};

export function monthName(documentDate: string): string {
  const match = /^\d{4}-(\d{2})-\d{2}$/.exec(documentDate);
  const index = match === null ? NaN : Number(match[1]) - 1;
  if (!Number.isInteger(index) || index < 0 || index > 11) {
    throw new CodExtractionError(`Invalid documentDate "${documentDate}"`, 502);
  }
  return MONTHS_ID[index];
}

export async function fetchCodCases(year?: number): Promise<CodCasesResponse> {
  const rawUrl = process.env.COD_SCRIPT_URL?.trim();
  const apiKey = process.env.COD_SCRIPT_API_KEY?.trim();
  if (!rawUrl || !apiKey) {
    throw new CodSyncError("COD_SCRIPT_URL and COD_SCRIPT_API_KEY must be set", 503);
  }

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new CodSyncError("COD_SCRIPT_URL is not a valid URL", 503);
  }
  url.searchParams.set("apiKey", apiKey);
  if (year !== undefined) url.searchParams.set("year", String(year));

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new CodSyncError("Script GET timed out", 504);
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new CodSyncError(`Script GET failed: ${message.slice(0, 300)}`, 502);
  }

  const body = await response.text();
  if (!response.ok) {
    throw new CodSyncError(
      `Script GET failed with HTTP ${response.status}: ${body.slice(0, 300)}`,
      502,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new CodSyncError("Script GET returned invalid JSON", 502);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new CodSyncError("Script GET returned an unexpected payload", 502);
  }

  const result = parsed as {
    ok?: unknown;
    sheet?: unknown;
    count?: unknown;
    data?: unknown;
    error?: unknown;
  };
  if (result.ok === false) {
    const detail = typeof result.error === "string" ? result.error : JSON.stringify(parsed);
    throw new CodSyncError(`Script GET rejected: ${detail.slice(0, 300)}`, 502);
  }
  if (typeof result.error === "string" && result.error.trim() !== "") {
    throw new CodSyncError(`Script GET rejected: ${result.error.slice(0, 300)}`, 502);
  }
  if (!Array.isArray(result.data)) {
    throw new CodSyncError("Script GET response is missing the data array", 502);
  }

  const data = result.data.filter(
    (item): item is CodCase => typeof item === "object" && item !== null && !Array.isArray(item),
  );

  return {
    ok: true,
    sheet: typeof result.sheet === "string" ? result.sheet : "",
    count: typeof result.count === "number" ? result.count : data.length,
    data,
  };
}

export async function postCodRecord(record: CodScriptRecord): Promise<void> {
  const url = process.env.COD_SCRIPT_URL?.trim();
  const apiKey = process.env.COD_SCRIPT_API_KEY?.trim();
  if (!url || !apiKey) {
    throw new CodExtractionError("COD_SCRIPT_URL and COD_SCRIPT_API_KEY must be set", 503);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ apiKey, records: [record] }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new CodExtractionError("Script POST timed out", 504);
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new CodExtractionError(`Script POST failed: ${message.slice(0, 300)}`, 502);
  }

  const body = await response.text();
  if (!response.ok) {
    throw new CodExtractionError(
      `Script POST failed with HTTP ${response.status}: ${body.slice(0, 300)}`,
      502,
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return;

  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return;
  }
  if (typeof parsed !== "object" || parsed === null) return;

  const result = parsed as { ok?: unknown; error?: unknown };
  if (result.ok === false) {
    const detail = typeof result.error === "string" ? result.error : JSON.stringify(parsed);
    throw new CodExtractionError(`Script POST rejected: ${detail.slice(0, 300)}`, 502);
  }
  if (typeof result.error === "string" && result.error.trim() !== "") {
    throw new CodExtractionError(`Script POST rejected: ${result.error.slice(0, 300)}`, 502);
  }
}
