import type {
  CodImportResult,
  CodRecord,
  CodRecordDetail,
  CodRecordList,
  CodRegionSummary,
  CodSyncSummary,
} from "@/types/api";
import { NETWORK_MESSAGE, errorMessage, readJson } from "@/services/api-client";

export type CodExtractResult = { ok: true; result: CodImportResult } | { ok: false; message: string };
export type CodListResult = { ok: true; list: CodRecordList } | { ok: false; message: string };
export type CodDetailResult = { ok: true; detail: CodRecordDetail } | { ok: false; message: string };
export type CodUpdateResult = { ok: true; codRecord: CodRecord } | { ok: false; message: string };
export type CodSyncResult = { ok: true; summary: CodSyncSummary } | { ok: false; message: string };
export type CodRegionSummaryResult =
  | { ok: true; summary: CodRegionSummary }
  | { ok: false; message: string };

const NOT_FOUND = "Catatan COD tidak ditemukan.";

export async function extractCodPdf(file: File, nikKaryawan: string | null): Promise<CodExtractResult> {
  const body = new FormData();
  body.append("file", file);
  if (nikKaryawan !== null) body.append("nikKaryawan", nikKaryawan);

  let response: Response;
  try {
    response = await fetch("/api/cod-records", { method: "POST", body });
  } catch {
    return { ok: false, message: NETWORK_MESSAGE };
  }

  const payload = await readJson(response);

  if (response.ok && payload?.codRecord) {
    return { ok: true, result: payload as unknown as CodImportResult };
  }

  return { ok: false, message: errorMessage(payload, response.status, "Ekstraksi COD gagal") };
}

export async function listCodRecords(filter: {
  q: string;
  status: string;
  region: string;
  page: number;
}): Promise<CodListResult> {
  const query = new URLSearchParams({
    q: filter.q,
    status: filter.status,
    region: filter.region,
    page: String(filter.page),
  });

  let response: Response;
  try {
    response = await fetch(`/api/cod-records?${query}`);
  } catch {
    return { ok: false, message: NETWORK_MESSAGE };
  }

  const payload = await readJson(response);

  if (response.ok && payload?.records) {
    return { ok: true, list: payload as unknown as CodRecordList };
  }

  return { ok: false, message: errorMessage(payload, response.status, "Gagal memuat catatan COD") };
}

export async function getCodRegionSummary(filter: {
  q: string;
  status: string;
}): Promise<CodRegionSummaryResult> {
  const query = new URLSearchParams({ q: filter.q, status: filter.status });

  let response: Response;
  try {
    response = await fetch(`/api/cod-records/summary?${query}`);
  } catch {
    return { ok: false, message: NETWORK_MESSAGE };
  }

  const payload = await readJson(response);

  if (response.ok && Array.isArray(payload?.groups)) {
    return { ok: true, summary: payload as unknown as CodRegionSummary };
  }

  return {
    ok: false,
    message: errorMessage(payload, response.status, "Gagal memuat ringkasan per kota/kabupaten"),
  };
}

export async function getCodRecord(id: string): Promise<CodDetailResult> {
  let response: Response;
  try {
    response = await fetch(`/api/cod-records/${id}`);
  } catch {
    return { ok: false, message: NETWORK_MESSAGE };
  }

  const payload = await readJson(response);

  if (response.ok && payload?.codRecord) {
    return { ok: true, detail: payload as unknown as CodRecordDetail };
  }

  if (response.status === 404) return { ok: false, message: NOT_FOUND };

  return { ok: false, message: errorMessage(payload, response.status, "Gagal memuat catatan COD") };
}

export async function syncCodRecords(): Promise<CodSyncResult> {
  let response: Response;
  try {
    response = await fetch("/api/cod-records/sync", { method: "POST" });
  } catch {
    return { ok: false, message: NETWORK_MESSAGE };
  }

  const payload = await readJson(response);
  const summary = payload?.summary;

  if (response.ok && summary !== null && typeof summary === "object") {
    return { ok: true, summary: summary as unknown as CodSyncSummary };
  }

  return { ok: false, message: errorMessage(payload, response.status, "Sinkronisasi COD gagal") };
}

export async function updateCodRecord(
  id: string,
  changes: { remainingAmount: number; status?: "process" | "lost" },
): Promise<CodUpdateResult> {
  let response: Response;
  try {
    response = await fetch(`/api/cod-records/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(changes),
    });
  } catch {
    return { ok: false, message: NETWORK_MESSAGE };
  }

  const payload = await readJson(response);

  if (response.ok && payload?.codRecord) {
    return { ok: true, codRecord: payload.codRecord as unknown as CodRecord };
  }

  if (response.status === 404) return { ok: false, message: NOT_FOUND };

  return { ok: false, message: errorMessage(payload, response.status, "Gagal menyimpan catatan COD") };
}
