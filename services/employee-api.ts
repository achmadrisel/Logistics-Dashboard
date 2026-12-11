import type { EmployeeDetail, MasterSyncSummary } from "@/types/api";
import { NETWORK_MESSAGE, errorMessage, readJson } from "@/services/api-client";

export type LookupKey = "nikKtp" | "nikKaryawan";

export type LookupResult = { ok: true; detail: EmployeeDetail } | { ok: false; message: string };

export type SyncResult = { ok: true; summary: MasterSyncSummary } | { ok: false; message: string };

export const LOOKUP_LABELS: Record<LookupKey, string> = {
  nikKtp: "NIK KTP",
  nikKaryawan: "NIK Karyawan",
};

export async function lookupEmployee(key: LookupKey, value: string): Promise<LookupResult> {
  let response: Response;
  try {
    response = await fetch(`/api/employees?${new URLSearchParams({ [key]: value })}`);
  } catch {
    return { ok: false, message: NETWORK_MESSAGE };
  }

  const body = await readJson(response);

  if (response.ok && body?.employee) {
    return { ok: true, detail: body as unknown as EmployeeDetail };
  }

  if (response.status === 404) {
    return { ok: false, message: `Tidak ada karyawan dengan ${LOOKUP_LABELS[key]} "${value}".` };
  }

  return { ok: false, message: errorMessage(body, response.status, "Permintaan gagal") };
}

export async function syncEmployees(): Promise<SyncResult> {
  let response: Response;
  try {
    response = await fetch("/api/employees/sync", { method: "POST" });
  } catch {
    return { ok: false, message: NETWORK_MESSAGE };
  }

  const payload = await readJson(response);
  const summary = payload?.summary;

  if (response.ok && summary !== null && typeof summary === "object") {
    return { ok: true, summary: summary as unknown as MasterSyncSummary };
  }

  return { ok: false, message: errorMessage(payload, response.status, "Sinkronisasi data karyawan gagal") };
}
