import { eq, inArray, sql } from "drizzle-orm";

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
    recordDate?: string;
    dropPointCode?: string;
  };
};

type PendingInsert = {
  values: typeof codRecords.$inferInsert & { employeeId: string };
  exactDate: string | null;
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

const MONTH_NUMBERS = new Map<string, number>([
  ["januari", 1], ["january", 1], ["jan", 1],
  ["februari", 2], ["february", 2], ["feb", 2],
  ["maret", 3], ["march", 3], ["mar", 3],
  ["april", 4], ["apr", 4],
  ["mei", 5], ["may", 5],
  ["juni", 6], ["june", 6], ["jun", 6],
  ["juli", 7], ["july", 7], ["jul", 7],
  ["agustus", 8], ["august", 8], ["agu", 8], ["aug", 8],
  ["september", 9], ["sep", 9], ["sept", 9],
  ["oktober", 10], ["october", 10], ["okt", 10], ["oct", 10],
  ["november", 11], ["nov", 11],
  ["desember", 12], ["december", 12], ["des", 12], ["dec", 12],
]);

function monthNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 12) return value;
  if (typeof value !== "string") return null;
  const text = value.trim().toLowerCase();
  if (text === "") return null;
  if (/^\d{1,2}$/.test(text)) {
    const parsed = Number(text);
    return parsed >= 1 && parsed <= 12 ? parsed : null;
  }
  return MONTH_NUMBERS.get(text) ?? MONTH_NUMBERS.get(text.slice(0, 3)) ?? null;
}

function isoDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(value.trim());
  if (match === null) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

/**
 * The sheet's tanggal, only when it is a valid date inside the sheet year. Keeping it inside the
 * year matters: selectTarget matches by record year, so a drifted date would be re-inserted on
 * every sync.
 */
function exactDateFor(raw: CodCase, sheetYear: number | null): string | null {
  const exact = isoDate(raw.tanggal);
  if (exact === null) return null;
  if (sheetYear !== null && Number(exact.slice(0, 4)) !== sheetYear) return null;
  return exact;
}

/** Creation date: the sheet's tanggal, else the first day of the sheet month, else 1 January. */
function recordDateFor(raw: CodCase, sheetYear: number | null): string | null {
  const exact = exactDateFor(raw, sheetYear);
  if (exact !== null) return exact;
  if (sheetYear === null) return null;
  const month = monthNumber(raw.bulan);
  return month === null
    ? `${sheetYear}-01-01`
    : `${sheetYear}-${String(month).padStart(2, "0")}-01`;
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
  const inserts: PendingInsert[] = [];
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

    const remaining = Math.max(0, nominal - paid);
    if (paid > nominal) addIssue(item.row, item.nik, "paid_exceeds_nominal", "warning");

    const normalized = normalizeStatus(item.raw.status, remaining);
    if (normalized.warning !== null) addIssue(item.row, item.nik, normalized.warning, "warning");

    const dropPointCode = normalizeDropPointCode(item.raw.kodeDp);
    const exactDate = exactDateFor(item.raw, sheetYear);
    const recordDate = recordDateFor(item.raw, sheetYear);
    const after = {
      nominalCod: String(nominal),
      paidAmount: String(paid),
      remainingAmount: String(remaining),
      status: normalized.status,
    };

    const target = selectTarget(recordsByEmployee.get(item.employee.id) ?? [], sheetYear);
    if (target === null) {
      missingRecords += 1;
      matched += 1;
      inserts.push({
        values: {
          employeeId: item.employee.id,
          recordDate,
          ...after,
          dropPointCode: dropPointCode ?? null,
        },
        exactDate,
      });
      continue;
    }
    matched += 1;

    if (target.warning !== null) addIssue(item.row, item.nik, target.warning, "warning");

    const before = {
      nominalCod: target.record.nominalCod,
      paidAmount: target.record.paidAmount,
      remainingAmount: target.record.remainingAmount,
      status: target.record.status,
    };

    const dropPointChanged =
      dropPointCode !== null && target.record.dropPointCode !== dropPointCode;
    // The sheet date wins when present, so corrections (and first-of-month placeholders) are replaced.
    const dateChanged = exactDate !== null && target.record.recordDate !== exactDate;

    const changed =
      !sameMoney(before.nominalCod, nominal) ||
      !sameMoney(before.paidAmount, paid) ||
      !sameMoney(before.remainingAmount, remaining) ||
      before.status !== after.status ||
      dropPointChanged ||
      dateChanged;

    if (!changed) continue;

    const values: PendingUpdate["values"] = { ...after };
    if (dropPointChanged && dropPointCode !== null) values.dropPointCode = dropPointCode;
    if (dateChanged && exactDate !== null) values.recordDate = exactDate;
    updates.push({ id: target.record.id, values });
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

  let created = dryRun ? inserts.length : 0;
  let updated = updates.length;

  if (!dryRun && (updates.length > 0 || inserts.length > 0)) {
    await db.transaction(async (tx) => {
      const lock = (await tx.execute(
        sql`select pg_try_advisory_xact_lock(hashtext('cod_records_sync')) as locked`,
      )) as unknown as { rows?: { locked?: boolean }[] };
      if (lock.rows?.[0]?.locked !== true) throw new CodSyncBusyError();

      if (inserts.length > 0) {
        // Re-check under the lock: another sync may have created the row while this one fetched.
        const employeeIds = [...new Set(inserts.map((insert) => insert.values.employeeId))];
        const existingByEmployee = new Map<string, CodRecord[]>();
        for (let index = 0; index < employeeIds.length; index += 500) {
          const part = employeeIds.slice(index, index + 500);
          const found = await tx
            .select()
            .from(codRecords)
            .where(inArray(codRecords.employeeId, part));
          for (const record of found) {
            const group = existingByEmployee.get(record.employeeId);
            if (group === undefined) existingByEmployee.set(record.employeeId, [record]);
            else group.push(record);
          }
        }

        const pending: PendingInsert[] = [];
        for (const insert of inserts) {
          const target = selectTarget(existingByEmployee.get(insert.values.employeeId) ?? [], sheetYear);
          if (target === null) {
            pending.push(insert);
            continue;
          }
          const values = {
            nominalCod: insert.values.nominalCod,
            paidAmount: insert.values.paidAmount,
            remainingAmount: insert.values.remainingAmount,
            status: insert.values.status,
          } as PendingUpdate["values"];
          const dropPointChanged =
            insert.values.dropPointCode !== null &&
            target.record.dropPointCode !== insert.values.dropPointCode;
          if (dropPointChanged && insert.values.dropPointCode !== null) {
            values.dropPointCode = insert.values.dropPointCode;
          }
          const dateChanged =
            insert.exactDate !== null && target.record.recordDate !== insert.exactDate;
          if (dateChanged && insert.exactDate !== null) values.recordDate = insert.exactDate;
          const changed =
            !sameMoney(target.record.nominalCod, Number(insert.values.nominalCod)) ||
            !sameMoney(target.record.paidAmount, Number(insert.values.paidAmount)) ||
            !sameMoney(target.record.remainingAmount, Number(insert.values.remainingAmount)) ||
            target.record.status !== insert.values.status ||
            dropPointChanged ||
            dateChanged;
          if (!changed) continue;
          await tx.update(codRecords).set(values).where(eq(codRecords.id, target.record.id));
          updated += 1;
        }

        for (let index = 0; index < pending.length; index += 500) {
          const part = pending.slice(index, index + 500);
          const inserted = await tx
            .insert(codRecords)
            .values(part.map((insert) => insert.values))
            .returning({ id: codRecords.id });
          created += inserted.length;
        }
      }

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
    created,
    updated,
    unchanged: matched - updated - created,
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
