import type { EmployeeDetail, ImportSummary } from "@/types/api";
import { NETWORK_MESSAGE, errorMessage, readJson } from "@/services/api-client";

export type LookupKey = "nikKtp" | "nikKaryawan";

export type LookupResult = { ok: true; detail: EmployeeDetail } | { ok: false; message: string };

export type ImportResult = { ok: true; summary: ImportSummary } | { ok: false; message: string };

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

export async function importWorkbook(file: File): Promise<ImportResult> {
  const body = new FormData();
  body.append("file", file);

  let response: Response;
  try {
    response = await fetch("/api/employees/import", { method: "POST", body });
  } catch {
    return { ok: false, message: NETWORK_MESSAGE };
  }

  const payload = await readJson(response);

  if (response.ok && payload?.source) {
    return { ok: true, summary: payload as unknown as ImportSummary };
  }

  return { ok: false, message: errorMessage(payload, response.status, "Impor gagal") };
}
