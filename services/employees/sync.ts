import { eq, inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  bankAccounts,
  companies,
  emergencyContacts,
  employees,
  employmentRecords,
} from "@/db/schema";
import { isValidNik, normalizeNik } from "@/services/nik";
import { normalizePhone } from "@/utils/phone";
import type { MasterSyncSummary } from "@/types/api";

const MAX_WARNINGS = 25;
const FETCH_TIMEOUT_MS = 60_000;
const SELECT_CHUNK = 1_000;
const WRITE_CHUNK = 500;

const LIMITS = {
  companyName: 255,
  companyCode: 100,
  fullName: 255,
  phoneNumber: 30,
  nikKaryawan: 50,
  jobTitle: 150,
  employmentStatus: 50,
  kpjNumber: 50,
  uniformSize: 20,
  bankName: 100,
  accountNumber: 100,
  accountHolder: 255,
  relationship: 100,
} as const;

export class MasterSyncError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
    this.name = "MasterSyncError";
  }
}

type RawRecord = Record<string, unknown>;

type MasterRow = {
  nikKtp: string;
  site: string | null;
  kodeDp: string | null;
  nama: string | null;
  nikKaryawan: string | null;
  status: string | null;
  tglJoin: string | null;
  end: string | null;
  jabatan: string | null;
  seragam: string | null;
  bpjs: string | null;
  bank: string | null;
  rekening: string | null;
  pemilik: string | null;
  hp: string | null;
  kontakDarurat: string | null;
  hubungan: string | null;
  alamat: string | null;
};

function text(value: unknown, maxLength?: number): string | null {
  if (value === null || value === undefined) return null;
  let result: string;
  if (typeof value === "string") result = value.trim();
  else if (typeof value === "number" && Number.isFinite(value)) result = String(value);
  else if (typeof value === "boolean") result = value ? "TRUE" : "FALSE";
  else return null;
  if (result.length === 0) return null;
  return maxLength !== undefined && result.length > maxLength ? result.slice(0, maxLength) : result;
}

function dateText(value: unknown): string | null {
  const raw = text(value);
  if (raw === null) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

  const match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(raw);
  if (match === null) return null;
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

/** Phone numbers are stored digits-only, without the leading domestic 0. */
function phoneText(value: unknown): string | null {
  const raw = text(value);
  if (raw === null) return null;
  const normalized = normalizePhone(raw);
  if (normalized === null) return null;
  return normalized.length > LIMITS.phoneNumber ? normalized.slice(0, LIMITS.phoneNumber) : normalized;
}

/** Account numbers may arrive as numbers; expand scientific notation when it is exact. */
function accountNumberText(value: unknown): string | null {
  const raw = text(value);
  if (raw === null) return null;
  if (/^-?\d+(\.\d+)?e\+?\d+$/i.test(raw)) {
    const numeric = Number(raw);
    if (Number.isSafeInteger(numeric)) return String(numeric);
  }
  return raw.length > LIMITS.accountNumber ? raw.slice(0, LIMITS.accountNumber) : raw;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}

function addWarning(summary: MasterSyncSummary, message: string): void {
  if (summary.warnings.length < MAX_WARNINGS) summary.warnings.push(message);
}

type SyncPayload = {
  master: unknown[];
  site: unknown[];
  total: RawRecord | null;
};

async function fetchPayload(): Promise<SyncPayload> {
  const rawUrl = process.env.EMPLOYEE_SYNC_URL?.trim();
  if (!rawUrl) throw new MasterSyncError("EMPLOYEE_SYNC_URL is not set", 503);

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new MasterSyncError("EMPLOYEE_SYNC_URL is not a valid URL", 503);
  }

  const apiKey = process.env.EMPLOYEE_SYNC_KEY?.trim();
  if (apiKey) url.searchParams.set(process.env.EMPLOYEE_SYNC_KEY_PARAM?.trim() || "apiKey", apiKey);

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new MasterSyncError("Sync GET timed out", 504);
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new MasterSyncError(`Sync GET failed: ${message.slice(0, 300)}`, 502);
  }

  const body = await response.text();
  if (!response.ok) {
    throw new MasterSyncError(`Sync GET failed with HTTP ${response.status}: ${body.slice(0, 300)}`, 502);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    const contentType = response.headers.get("content-type") ?? "";
    const looksHtml = /^\s*</.test(body) || contentType.includes("text/html");
    throw new MasterSyncError(
      looksHtml
        ? "Sync GET returned an HTML page instead of JSON. Point EMPLOYEE_SYNC_URL at the JSON endpoint, not the web app UI."
        : "Sync GET returned invalid JSON",
      502,
    );
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new MasterSyncError("Sync GET returned an unexpected payload", 502);
  }
  const bodyRecord = parsed as RawRecord;

  if (bodyRecord.ok === false) {
    const detail =
      typeof bodyRecord.error === "string"
        ? bodyRecord.error
        : typeof bodyRecord.message === "string"
          ? bodyRecord.message
          : JSON.stringify(bodyRecord);
    throw new MasterSyncError(`Sync GET rejected: ${detail.slice(0, 300)}`, 502);
  }
  if (!Array.isArray(bodyRecord.master) || !Array.isArray(bodyRecord.site)) {
    throw new MasterSyncError("Sync response is missing the master or site array", 502);
  }

  const total =
    typeof bodyRecord.total === "object" && bodyRecord.total !== null && !Array.isArray(bodyRecord.total)
      ? (bodyRecord.total as RawRecord)
      : null;

  return {
    master: bodyRecord.master,
    site: bodyRecord.site,
    total,
  };
}

function readSites(payload: SyncPayload): Map<string, string | null> {
  const sites = new Map<string, string | null>();
  for (const item of payload.site) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) continue;
    const record = item as RawRecord;
    const code = text(record.kodeDp, LIMITS.companyCode);
    if (code === null) continue;
    sites.set(code, text(record.namaSite, LIMITS.companyName));
  }
  return sites;
}

function toRow(input: unknown): MasterRow | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
  const record = input as RawRecord;
  const nikKtp = normalizeNik(record.nikKtp);
  if (!isValidNik(nikKtp)) return null;

  return {
    nikKtp,
    site: text(record.site, LIMITS.companyName),
    kodeDp: text(record.kodeDp, LIMITS.companyCode),
    nama: text(record.nama, LIMITS.fullName),
    nikKaryawan: text(record.nikKaryawan, LIMITS.nikKaryawan),
    status: text(record.status, LIMITS.employmentStatus),
    tglJoin: dateText(record.tglJoin),
    end: dateText(record.end),
    jabatan: text(record.jabatan, LIMITS.jobTitle),
    seragam: text(record.seragam, LIMITS.uniformSize),
    bpjs: text(record.bpjs, LIMITS.kpjNumber),
    bank: text(record.bank, LIMITS.bankName),
    rekening: accountNumberText(record.rekening),
    pemilik: text(record.pemilik, LIMITS.accountHolder),
    hp: phoneText(record.hp),
    kontakDarurat: phoneText(record.kontakDarurat),
    hubungan: text(record.hubungan, LIMITS.relationship),
    alamat: text(record.alamat),
  };
}

function differs(existing: Record<string, unknown>, next: Record<string, unknown>): boolean {
  return Object.entries(next).some(([key, value]) => existing[key] !== value);
}

type ExistingEmployee = {
  id: string;
  nikKtp: string | null;
  nikKaryawan: string | null;
  fullName: string | null;
  phoneNumber: string | null;
  ktpAddress: string | null;
};

type EmploymentRow = typeof employmentRecords.$inferSelect;
type BankRow = typeof bankAccounts.$inferSelect;
type ContactRow = typeof emergencyContacts.$inferSelect;

function groupByEmployee<T extends { employeeId: string }>(rows: T[]): Map<string, T[]> {
  const grouped = new Map<string, T[]>();
  for (const row of rows) {
    const list = grouped.get(row.employeeId) ?? [];
    list.push(row);
    grouped.set(row.employeeId, list);
  }
  return grouped;
}

export async function runEmployeeSync(): Promise<MasterSyncSummary> {
  const payload = await fetchPayload();

  const summary: MasterSyncSummary = {
    fetched: { master: payload.master.length, site: payload.site.length },
    companies: 0,
    created: 0,
    updated: 0,
    employmentInserted: 0,
    employmentUpdated: 0,
    bankInserted: 0,
    bankUpdated: 0,
    contactsInserted: 0,
    contactsUpdated: 0,
    invalidNik: 0,
    duplicateNik: 0,
    nikKaryawanConflicts: 0,
    warnings: [],
  };

  const rowsByNik = new Map<string, MasterRow>();
  payload.master.forEach((item, index) => {
    const nik = typeof item === "object" && item !== null && !Array.isArray(item)
      ? normalizeNik((item as RawRecord).nikKtp)
      : "";
    const row = toRow(item);
    if (row === null) {
      summary.invalidNik += 1;
      addWarning(summary, `baris ${index + 1}: NIK tidak valid "${nik}"`);
      return;
    }
    if (rowsByNik.has(row.nikKtp)) summary.duplicateNik += 1;
    rowsByNik.set(row.nikKtp, row);
  });

  if (payload.total !== null) {
    if (typeof payload.total.master === "number" && payload.total.master !== payload.master.length) {
      addWarning(
        summary,
        `total.master (${payload.total.master}) tidak sama dengan jumlah baris (${payload.master.length})`,
      );
    }
    if (typeof payload.total.site === "number" && payload.total.site !== payload.site.length) {
      addWarning(
        summary,
        `total.site (${payload.total.site}) tidak sama dengan jumlah site (${payload.site.length})`,
      );
    }
  }

  const rows = [...rowsByNik.values()];
  const sites = readSites(payload);

  await db.transaction(async (tx) => {
    // Companies come from the site list; fall back to the row's site name for any code it misses.
    const companyNames = new Map<string, string | null>(sites);
    for (const row of rows) {
      if (row.kodeDp === null) continue;
      const current = companyNames.get(row.kodeDp);
      if (current === undefined || (current === null && row.site !== null)) {
        companyNames.set(row.kodeDp, row.site);
      }
    }

    for (const part of chunk([...companyNames.entries()], WRITE_CHUNK)) {
      const values = part.map(([companyCode, companyName]) => ({ companyCode, companyName }));
      const upserted = await tx
        .insert(companies)
        .values(values)
        .onConflictDoUpdate({
          target: companies.companyCode,
          set: { companyName: sql`excluded.company_name` },
        })
        .returning({ id: companies.id });
      summary.companies += upserted.length;
    }

    const companyIdByCode = new Map<string, string>();
    for (const part of chunk([...companyNames.keys()], SELECT_CHUNK)) {
      const found = await tx
        .select({ id: companies.id, companyCode: companies.companyCode })
        .from(companies)
        .where(inArray(companies.companyCode, part));
      for (const company of found) companyIdByCode.set(company.companyCode, company.id);
    }

    // Employees: upsert by NIK KTP, overwriting the fields this sync owns.
    const existingByNik = new Map<string, ExistingEmployee>();
    for (const part of chunk(
      rows.map((row) => row.nikKtp),
      SELECT_CHUNK,
    )) {
      const found = await tx
        .select({
          id: employees.id,
          nikKtp: employees.nikKtp,
          nikKaryawan: employees.nikKaryawan,
          fullName: employees.fullName,
          phoneNumber: employees.phoneNumber,
          ktpAddress: employees.ktpAddress,
        })
        .from(employees)
        .where(inArray(employees.nikKtp, part));
      for (const record of found) {
        if (record.nikKtp !== null) existingByNik.set(record.nikKtp, record);
      }
    }

    // A NIK Karyawan owned by a different employee would violate its unique index.
    const ownerByKaryawan = new Map<string, string | null>();
    const karyawanValues = [...new Set(rows.map((row) => row.nikKaryawan).filter((value) => value !== null))];
    for (const part of chunk(karyawanValues, SELECT_CHUNK)) {
      const found = await tx
        .select({ nikKaryawan: employees.nikKaryawan, nikKtp: employees.nikKtp })
        .from(employees)
        .where(inArray(employees.nikKaryawan, part));
      for (const record of found) {
        if (record.nikKaryawan !== null) ownerByKaryawan.set(record.nikKaryawan, record.nikKtp);
      }
    }

    const conflictNik = new Set<string>();
    const payloadOwnerByKaryawan = new Map<string, string>();
    for (const row of rows) {
      if (row.nikKaryawan === null) continue;
      const payloadOwner = payloadOwnerByKaryawan.get(row.nikKaryawan);
      payloadOwnerByKaryawan.set(row.nikKaryawan, row.nikKtp);
      if (payloadOwner !== undefined) {
        conflictNik.add(row.nikKtp);
        addWarning(
          summary,
          `NIK ${row.nikKtp}: NIK Karyawan "${row.nikKaryawan}" duplikat di payload (NIK ${payloadOwner})`,
        );
        continue;
      }
      const owner = ownerByKaryawan.get(row.nikKaryawan);
      if (owner !== undefined && owner !== row.nikKtp) {
        conflictNik.add(row.nikKtp);
        addWarning(
          summary,
          `NIK ${row.nikKtp}: NIK Karyawan "${row.nikKaryawan}" sudah dipakai NIK ${owner ?? "(lain)"}`,
        );
      }
    }
    summary.nikKaryawanConflicts = conflictNik.size;

    const idByNik = new Map<string, string>();
    for (const [nik, employee] of existingByNik) idByNik.set(nik, employee.id);

    const newRows = rows.filter((row) => !existingByNik.has(row.nikKtp));
    for (const part of chunk(newRows, WRITE_CHUNK)) {
      const values = part.map((row) => ({
        nikKtp: row.nikKtp,
        nikKaryawan: conflictNik.has(row.nikKtp) ? null : row.nikKaryawan,
        fullName: row.nama,
        phoneNumber: row.hp,
        ktpAddress: row.alamat,
      }));
      const inserted = await tx
        .insert(employees)
        .values(values)
        .returning({ id: employees.id, nikKtp: employees.nikKtp });
      for (const record of inserted) {
        if (record.nikKtp !== null) idByNik.set(record.nikKtp, record.id);
      }
      summary.created += inserted.length;
    }

    for (const row of rows) {
      const current = existingByNik.get(row.nikKtp);
      if (current === undefined) continue;
      const next = {
        nikKaryawan: conflictNik.has(row.nikKtp) ? current.nikKaryawan : row.nikKaryawan,
        fullName: row.nama,
        phoneNumber: row.hp,
        ktpAddress: row.alamat,
      };
      if (!differs(current, next)) continue;
      await tx.update(employees).set(next).where(eq(employees.id, current.id));
      summary.updated += 1;
    }

    const employeeIds = [...idByNik.values()];

    const employmentByEmployee = new Map<string, EmploymentRow[]>();
    const bankByEmployee = new Map<string, BankRow[]>();
    const contactByEmployee = new Map<string, ContactRow[]>();
    for (const part of chunk(employeeIds, SELECT_CHUNK)) {
      const employment = await tx
        .select()
        .from(employmentRecords)
        .where(inArray(employmentRecords.employeeId, part));
      for (const [employeeId, list] of groupByEmployee(employment)) employmentByEmployee.set(employeeId, list);

      const banks = await tx.select().from(bankAccounts).where(inArray(bankAccounts.employeeId, part));
      for (const [employeeId, list] of groupByEmployee(banks)) bankByEmployee.set(employeeId, list);

      const contacts = await tx
        .select()
        .from(emergencyContacts)
        .where(inArray(emergencyContacts.employeeId, part));
      for (const [employeeId, list] of groupByEmployee(contacts)) contactByEmployee.set(employeeId, list);
    }

    const employmentInserts: (typeof employmentRecords.$inferInsert)[] = [];
    const bankInserts: (typeof bankAccounts.$inferInsert)[] = [];
    const contactInserts: (typeof emergencyContacts.$inferInsert)[] = [];

    for (const row of rows) {
      const employeeId = idByNik.get(row.nikKtp);
      if (employeeId === undefined) continue;

      const employmentValues = {
        companyId: row.kodeDp === null ? null : (companyIdByCode.get(row.kodeDp) ?? null),
        employeeCode: row.nikKaryawan,
        jobTitle: row.jabatan,
        employmentStatus: row.status,
        dateOfJoining: row.tglJoin,
        resignationDate: row.end,
        kpjNumber: row.bpjs,
        uniformSize: row.seragam,
      };
      const employmentRows = employmentByEmployee.get(employeeId) ?? [];
      if (employmentRows.length === 0) {
        employmentInserts.push({ employeeId, ...employmentValues });
      } else {
        for (const record of employmentRows) {
          if (!differs(record, employmentValues)) continue;
          await tx.update(employmentRecords).set(employmentValues).where(eq(employmentRecords.id, record.id));
          summary.employmentUpdated += 1;
        }
      }

      const bankValues = {
        bankName: row.bank,
        accountNumber: row.rekening,
        accountHolder: row.pemilik,
      };
      const bankRows = bankByEmployee.get(employeeId) ?? [];
      if (bankRows.length === 0) {
        if (bankValues.bankName !== null || bankValues.accountNumber !== null || bankValues.accountHolder !== null) {
          bankInserts.push({ employeeId, ...bankValues });
        }
      } else {
        for (const record of bankRows) {
          if (!differs(record, bankValues)) continue;
          await tx.update(bankAccounts).set(bankValues).where(eq(bankAccounts.id, record.id));
          summary.bankUpdated += 1;
        }
      }

      const contactValues = {
        phoneNumber: row.kontakDarurat,
        relationship: row.hubungan,
      };
      const contactRows = contactByEmployee.get(employeeId) ?? [];
      if (contactRows.length === 0) {
        if (contactValues.phoneNumber !== null || contactValues.relationship !== null) {
          contactInserts.push({ employeeId, ...contactValues });
        }
      } else {
        for (const record of contactRows) {
          if (!differs(record, contactValues)) continue;
          await tx.update(emergencyContacts).set(contactValues).where(eq(emergencyContacts.id, record.id));
          summary.contactsUpdated += 1;
        }
      }
    }

    for (const part of chunk(employmentInserts, WRITE_CHUNK)) {
      if (part.length === 0) continue;
      await tx.insert(employmentRecords).values(part);
      summary.employmentInserted += part.length;
    }
    for (const part of chunk(bankInserts, WRITE_CHUNK)) {
      if (part.length === 0) continue;
      await tx.insert(bankAccounts).values(part);
      summary.bankInserted += part.length;
    }
    for (const part of chunk(contactInserts, WRITE_CHUNK)) {
      if (part.length === 0) continue;
      await tx.insert(emergencyContacts).values(part);
      summary.contactsInserted += part.length;
    }
  });

  return summary;
}
