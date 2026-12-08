import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { codRecords } from "@/db/schema";
import type {
  CodRecord,
  CodStatus,
  CodSyncChange,
  CodSyncIssue,
  CodSyncSummary,
} from "@/types/api";

import { CodSyncBusyError } from "./errors";
import { normalizeDropPointCode } from "./drop-points";
import {
  findEmployeesByNikKeys,
  listCodRecordsByEmployeeIds,
  type EmployeeNikMatch,
} from "./queries";
import { fetchCodCases, type CodCase } from "./script";

const MAX_REPORTED = 50;

type ResolvedRow = {
  raw: CodCase;
  row: number | null;
  nik: string;
  employee: EmployeeNikMatch;
};

type PendingUpdate = {
  id: string;
  values: {
    nominalCod: string;
    paidAmount: string;
    remainingAmount: string;
    status: CodStatus;
    dropPointCode?: string;
  };
};

function normalizeNik(value: unknown): string | null {
  if (typeof value === "string") {
    const text = value.trim();
    return text === "" ? null : text;
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function rowNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isInteger(parsed) ? parsed : null;
  }
  return null;
}

function toMoney(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed);
}

function nikVariants(value: string): string[] {
  const trimmed = value.trim();
  if (trimmed === "") return [];
  const variants = new Set([trimmed]);
  if (/^\d{15}$/.test(trimmed)) variants.add(`0${trimmed}`);
  if (/[A-Za-z]/.test(trimmed)) variants.add(trimmed.toUpperCase());
  return [...variants];
}

function parseSheetYear(sheet: string): number | null {
  const match = /(\d{4})/.exec(sheet);
  if (match === null) return null;
  const year = Number(match[1]);
  return Number.isInteger(year) ? year : null;
}

function recordYear(record: CodRecord): number | null {
  if (record.recordDate === null) return null;
  const year = Number(record.recordDate.slice(0, 4));
  return Number.isInteger(year) ? year : null;
}

function compareRecords(left: CodRecord, right: CodRecord): number {
  const leftDate = left.recordDate ?? "";
  const rightDate = right.recordDate ?? "";
  if (leftDate !== rightDate) return rightDate.localeCompare(leftDate);
  return left.id.localeCompare(right.id);
}

function selectTarget(
  records: CodRecord[],
  sheetYear: number | null,
): { record: CodRecord; warning: string | null } | null {
  if (records.length === 0) return null;

  if (sheetYear === null) {
    const [record] = [...records].sort(compareRecords);
    return { record, warning: records.length > 1 ? "multiple_records" : null };
  }

  const inYear = records.filter((record) => recordYear(record) === sheetYear);
  if (inYear.length > 0) {
    const [record] = [...inYear].sort(compareRecords);
    return {
      record,
      warning: inYear.length > 1 ? `multiple_records_in_${sheetYear}` : null,
    };
  }

  if (records.length === 1 && records[0].recordDate === null) {
    return { record: records[0], warning: null };
  }

  return null;
}

function normalizeStatus(
  raw: unknown,
  remaining: number,
): { status: CodStatus; warning: string | null } {
  const value = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  const warnings: string[] = [];
  let status: CodStatus;

  if (["lunas", "selesai", "close", "closed"].includes(value)) {
    status = "close";
  } else if (["macet", "lost", "hilang", "gagal"].includes(value)) {
    status = "lost";
  } else if (["proses", "process", "berjalan"].includes(value)) {
    status = "process";
  } else {
    status = remaining === 0 ? "close" : "process";
    warnings.push(`unknown status "${value}" derived as ${status}`);
  }

  if (remaining === 0 && status !== "close") {
    status = "close";
    warnings.push('status overridden to close because remaining is 0');
  }
  if (remaining > 0 && status === "close") {
    status = "process";
    warnings.push(`status overridden to process because remaining is ${remaining}`);
  }

  return { status, warning: warnings.length === 0 ? null : warnings.join("; ") };
}

function sameMoney(current: string | null, next: number): boolean {
  return current !== null && Number(current) === next;
}

export async function runCodSync(
  options: { year?: number; dryRun?: boolean } = {},
): Promise<CodSyncSummary> {
  const startedAt = Date.now();
  const payload = await fetchCodCases(options.year);
  const sheetYear = parseSheetYear(payload.sheet) ?? options.year ?? null;
  const dryRun = options.dryRun === true;

  const issues: CodSyncIssue[] = [];
  const warnings: string[] = [];
  let issueCount = 0;
  let skipped = 0;
  let ambiguous = 0;
  let missingRecords = 0;
  let matched = 0;

  function addIssue(
    row: number | null,
    nik: string,
    reason: string,
    severity: "skip" | "warning",
  ): void {
    issueCount += 1;
    if (severity === "skip") skipped += 1;
    else if (warnings.length < MAX_REPORTED) warnings.push(`${nik === "" ? "?" : nik}: ${reason}`);
    if (issues.length < MAX_REPORTED) issues.push({ row, nik, reason, severity });
  }

  const rowKeys: { raw: CodCase; row: number | null; nik: string; keys: string[] }[] = [];
  const allKeys = new Set<string>();

  for (const raw of payload.data) {
    const row = rowNumber(raw.row);
    const nik = normalizeNik(raw.nik);
    if (nik === null) {
      addIssue(row, "", "invalid_nik", "skip");
      continue;
    }
    const keys = nikVariants(nik);
    for (const key of keys) allKeys.add(key);
    rowKeys.push({ raw, row, nik, keys });
  }

  const employees = await findEmployeesByNikKeys([...allKeys]);
  const employeeById = new Map(employees.map((employee) => [employee.id, employee]));
  const byNikKaryawan = new Map<string, Set<string>>();
  const byNikKtp = new Map<string, Set<string>>();

  for (const employee of employees) {
    for (const [value, index] of [
      [employee.nikKaryawan, byNikKaryawan],
      [employee.nikKtp, byNikKtp],
    ] as const) {
      if (value === null) continue;
      for (const key of nikVariants(value)) {
        let ids = index.get(key);
        if (ids === undefined) {
          ids = new Set();
          index.set(key, ids);
        }
        ids.add(employee.id);
      }
    }
  }

  function resolveIds(index: Map<string, Set<string>>, keys: string[]): Set<string> {
    const ids = new Set<string>();
    for (const key of keys) {
      for (const id of index.get(key) ?? []) ids.add(id);
    }
    return ids;
  }

  const resolved: ResolvedRow[] = [];
  for (const item of rowKeys) {
    let ids = resolveIds(byNikKaryawan, item.keys);
    if (ids.size === 0) ids = resolveIds(byNikKtp, item.keys);

    if (ids.size === 0) {
      addIssue(item.row, item.nik, "employee_not_found", "skip");
      continue;
    }
    if (ids.size > 1) {
      addIssue(item.row, item.nik, "ambiguous_employee", "skip");
      ambiguous += 1;
      continue;
    }
    const employee = employeeById.get([...ids][0]);
    if (employee === undefined) {
      addIssue(item.row, item.nik, "employee_not_found", "skip");
      continue;
    }
    resolved.push({ raw: item.raw, row: item.row, nik: item.nik, employee });
  }

  const byEmployee = new Map<string, ResolvedRow[]>();
  for (const item of resolved) {
    const group = byEmployee.get(item.employee.id);
    if (group === undefined) byEmployee.set(item.employee.id, [item]);
    else group.push(item);
  }

  const singles: ResolvedRow[] = [];
  for (const group of byEmployee.values()) {
    if (group.length > 1) {
      for (const item of group) addIssue(item.row, item.nik, "duplicate_nik", "skip");
    } else {
      singles.push(group[0]);
    }
  }

  const records = await listCodRecordsByEmployeeIds([...byEmployee.keys()]);
  const recordsByEmployee = new Map<string, CodRecord[]>();
  for (const record of records) {
    const group = recordsByEmployee.get(record.employeeId);
    if (group === undefined) recordsByEmployee.set(record.employeeId, [record]);
    else group.push(record);
  }

  const updates: PendingUpdate[] = [];
  const changes: CodSyncChange[] = [];

  for (const item of singles) {
    const nominal = toMoney(item.raw.nominalCod);
    if (nominal === null || nominal <= 0) {
      addIssue(item.row, item.nik, "invalid_nominal", "skip");
      continue;
    }
    const paid = toMoney(item.raw.totalAngsuran);
    if (paid === null) {
      addIssue(item.row, item.nik, "invalid_paid", "skip");
      continue;
    }

    const target = selectTarget(recordsByEmployee.get(item.employee.id) ?? [], sheetYear);
    if (target === null) {
      missingRecords += 1;
      addIssue(
        item.row,
        item.nik,
        sheetYear === null ? "no_record" : `no_record_in_${sheetYear}`,
        "skip",
      );
      continue;
    }
    matched += 1;

    if (target.warning !== null) addIssue(item.row, item.nik, target.warning, "warning");

    const remaining = Math.max(0, nominal - paid);
    if (paid > nominal) addIssue(item.row, item.nik, "paid_exceeds_nominal", "warning");

    const normalized = normalizeStatus(item.raw.status, remaining);
    if (normalized.warning !== null) addIssue(item.row, item.nik, normalized.warning, "warning");

    const before = {
      nominalCod: target.record.nominalCod,
      paidAmount: target.record.paidAmount,
      remainingAmount: target.record.remainingAmount,
      status: target.record.status,
    };
    const after = {
      nominalCod: String(nominal),
      paidAmount: String(paid),
      remainingAmount: String(remaining),
      status: normalized.status,
    };

    const dropPointCode = normalizeDropPointCode(item.raw.kodeDp);
    const dropPointChanged =
      dropPointCode !== null && target.record.dropPointCode !== dropPointCode;

    const changed =
      !sameMoney(before.nominalCod, nominal) ||
      !sameMoney(before.paidAmount, paid) ||
      !sameMoney(before.remainingAmount, remaining) ||
      before.status !== after.status ||
      dropPointChanged;

    if (!changed) continue;

    updates.push({
      id: target.record.id,
      values: dropPointChanged ? { ...after, dropPointCode } : after,
    });
    if (changes.length < MAX_REPORTED) {
      changes.push({
        codRecordId: target.record.id,
        employeeId: item.employee.id,
        nik: item.nik,
        before,
        after,
      });
    }
  }

  if (!dryRun && updates.length > 0) {
    await db.transaction(async (tx) => {
      const lock = (await tx.execute(
        sql`select pg_try_advisory_xact_lock(hashtext('cod_records_sync')) as locked`,
      )) as unknown as { rows?: { locked?: boolean }[] };
      if (lock.rows?.[0]?.locked !== true) throw new CodSyncBusyError();

      for (const update of updates) {
        await tx.update(codRecords).set(update.values).where(eq(codRecords.id, update.id));
      }
    });
  }

  return {
    sheet: payload.sheet === "" ? null : payload.sheet,
    year: sheetYear,
    fetched: payload.data.length,
    matched,
    updated: updates.length,
    unchanged: matched - updates.length,
    skipped,
    missingRecords,
    ambiguous,
    dryRun,
    durationMs: Date.now() - startedAt,
    changes,
    issues,
    issuesTruncated: issueCount > MAX_REPORTED,
  };
}
