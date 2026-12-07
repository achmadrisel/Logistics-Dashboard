import { and, asc, count, eq, ilike, inArray, or, sql, sum, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { codRecords, employees } from "@/db/schema";
import type { CodRecord, CodRecordDetail, CodRecordList, CodStatus, CodSummary } from "@/types/api";

export const COD_PAGE_SIZE = 25;

const COD_STATUSES: CodStatus[] = ["process", "lost", "close"];

export type CodRecordFilter = { q: string; status: string; page: number };

const employeeColumns = {
  id: employees.id,
  nikKaryawan: employees.nikKaryawan,
  nikKtp: employees.nikKtp,
  fullName: employees.fullName,
};

const LOOKUP_CHUNK = 1000;

export type EmployeeNikMatch = {
  id: string;
  nikKaryawan: string | null;
  nikKtp: string | null;
  fullName: string | null;
};

export async function findEmployeesByNikKeys(keys: string[]): Promise<EmployeeNikMatch[]> {
  const unique = [...new Set(keys)];
  if (unique.length === 0) return [];

  const matches: EmployeeNikMatch[] = [];
  for (let index = 0; index < unique.length; index += LOOKUP_CHUNK) {
    const chunk = unique.slice(index, index + LOOKUP_CHUNK);
    matches.push(
      ...(await db
        .select(employeeColumns)
        .from(employees)
        .where(or(inArray(employees.nikKaryawan, chunk), inArray(employees.nikKtp, chunk)))),
    );
  }
  return matches;
}

export async function listCodRecordsByEmployeeIds(employeeIds: string[]): Promise<CodRecord[]> {
  const unique = [...new Set(employeeIds)];
  if (unique.length === 0) return [];

  const records: CodRecord[] = [];
  for (let index = 0; index < unique.length; index += LOOKUP_CHUNK) {
    const chunk = unique.slice(index, index + LOOKUP_CHUNK);
    records.push(
      ...(await db.select().from(codRecords).where(inArray(codRecords.employeeId, chunk))),
    );
  }
  return records;
}

export async function listCodRecords(filter: CodRecordFilter): Promise<CodRecordList> {
  const term = filter.q.trim().replace(/[%_\\]/g, "");
  const conditions: SQL[] = [];
  if (term !== "") {
    conditions.push(
      or(
        ilike(employees.fullName, `%${term}%`),
        ilike(employees.nikKaryawan, `%${term}%`),
        ilike(employees.nikKtp, `%${term}%`),
      ) as SQL,
    );
  }
  if (filter.status !== "") {
    conditions.push(
      COD_STATUSES.includes(filter.status as CodStatus)
        ? eq(codRecords.status, filter.status as CodStatus)
        : sql`false`,
    );
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const page = Number.isInteger(filter.page) && filter.page > 0 ? filter.page : 1;

  const rows = await db
    .select({ record: codRecords, employee: employeeColumns })
    .from(codRecords)
    .innerJoin(employees, eq(codRecords.employeeId, employees.id))
    .where(where)
    .orderBy(sql`${codRecords.recordDate} desc nulls last`, asc(codRecords.id))
    .limit(COD_PAGE_SIZE)
    .offset((page - 1) * COD_PAGE_SIZE);

  const [aggregate] = await db
    .select({ total: count(), nominal: sum(codRecords.nominalCod) })
    .from(codRecords)
    .innerJoin(employees, eq(codRecords.employeeId, employees.id))
    .where(where);

  const statusRows = await db
    .select({ status: codRecords.status })
    .from(codRecords)
    .groupBy(codRecords.status)
    .orderBy(asc(codRecords.status));

  const total = aggregate?.total ?? 0;
  const nominalTotal = aggregate?.nominal == null ? 0 : Number(aggregate.nominal) || 0;

  return {
    records: rows.map(({ record, employee }) => ({ ...record, employee })),
    page,
    pageSize: COD_PAGE_SIZE,
    total,
    pageCount: Math.max(1, Math.ceil(total / COD_PAGE_SIZE)),
    nominalTotal,
    statuses: statusRows.map((row) => row.status),
  };
}

export async function getCodRecord(id: string): Promise<CodRecordDetail | null> {
  const [row] = await db
    .select({ record: codRecords, employee: employeeColumns })
    .from(codRecords)
    .innerJoin(employees, eq(codRecords.employeeId, employees.id))
    .where(eq(codRecords.id, id))
    .limit(1);

  return row ? { codRecord: row.record, employee: row.employee } : null;
}

export async function updateCodRecord(
  id: string,
  changes: { remainingAmount: string | null; status: CodStatus | null },
): Promise<CodRecord | null> {
  const values: { remainingAmount?: string; status?: CodStatus } = {};
  if (changes.remainingAmount !== null) values.remainingAmount = changes.remainingAmount;
  if (changes.status !== null) values.status = changes.status;

  const [row] = await db.update(codRecords).set(values).where(eq(codRecords.id, id)).returning();
  return row ?? null;
}

export async function getCodSummary(): Promise<CodSummary> {
  const [row] = await db
    .select({
      remainingTotal: sql<string>`coalesce(sum(${codRecords.remainingAmount}), 0)`,
      paidTotal: sql<string>`coalesce(sum(${codRecords.paidAmount}), 0)`,
      lostCount: sql<string>`count(*) filter (where ${codRecords.status} = 'lost')`,
      processCount: sql<string>`count(*) filter (where ${codRecords.status} = 'process')`,
    })
    .from(codRecords);

  return {
    remainingTotal: Number(row?.remainingTotal ?? 0) || 0,
    paidTotal: Number(row?.paidTotal ?? 0) || 0,
    lostCount: Number(row?.lostCount ?? 0) || 0,
    processCount: Number(row?.processCount ?? 0) || 0,
  };
}
