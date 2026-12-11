import { and, asc, count, eq, ilike, inArray, isNull, or, sql, sum, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { codRecords, dropPoints, employees, regions } from "@/db/schema";
import {
  UNKNOWN_REGION_KEY,
  UNKNOWN_REGION_LABEL,
  type CodRecord,
  type CodRecordDetail,
  type CodRecordList,
  type CodRecordWithEmployee,
  type CodRegionFacet,
  type CodRegionGroup,
  type CodRegionMetrics,
  type CodRegionSummary,
  type CodStatus,
  type CodSummary,
} from "@/types/api";

export const COD_PAGE_SIZE = 25;

const COD_STATUSES: CodStatus[] = ["process", "lost", "close"];

export type CodRecordFilter = {
  q: string;
  status: string;
  page: number;
  regionId: string | null;
  regionUnknown: boolean;
};

const employeeColumns = {
  id: employees.id,
  nikKaryawan: employees.nikKaryawan,
  nikKtp: employees.nikKtp,
  fullName: employees.fullName,
  phoneNumber: employees.phoneNumber,
};

const LOOKUP_CHUNK = 1000;

export type EmployeeNikMatch = {
  id: string;
  nikKaryawan: string | null;
  nikKtp: string | null;
  fullName: string | null;
};

function buildCodConditions(
  filter: { q: string; status: string },
  region: { regionId: string | null; regionUnknown: boolean } | null,
): SQL[] {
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
  if (region?.regionUnknown) conditions.push(isNull(regions.id) as SQL);
  else if (region?.regionId) conditions.push(eq(regions.id, region.regionId));
  return conditions;
}

function whereFrom(conditions: SQL[]): SQL | undefined {
  return conditions.length === 0 ? undefined : and(...conditions);
}

/** `cod_records → drop_points → regions`; unknown DP codes resolve to null region. */
function codRecordsWithRegion() {
  return db
    .select({
      record: codRecords,
      employee: employeeColumns,
      regionSlug: regions.slug,
      regionLabel: regions.label,
    })
    .from(codRecords)
    .innerJoin(employees, eq(codRecords.employeeId, employees.id))
    .leftJoin(dropPoints, eq(codRecords.dropPointCode, dropPoints.code))
    .leftJoin(regions, eq(dropPoints.regionId, regions.id));
}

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

export async function findRegionIdBySlug(slug: string): Promise<string | null> {
  const [row] = await db
    .select({ id: regions.id })
    .from(regions)
    .where(eq(regions.slug, slug))
    .limit(1);

  return row?.id ?? null;
}

export async function listCodRecords(filter: CodRecordFilter): Promise<CodRecordList> {
  const page = Number.isInteger(filter.page) && filter.page > 0 ? filter.page : 1;
  const where = whereFrom(buildCodConditions(filter, filter));
  const facetWhere = whereFrom(buildCodConditions(filter, null));

  const rows = await codRecordsWithRegion()
    .where(where)
    .orderBy(sql`${codRecords.recordDate} desc nulls last`, asc(codRecords.id))
    .limit(COD_PAGE_SIZE)
    .offset((page - 1) * COD_PAGE_SIZE);

  const [aggregate] = await db
    .select({ total: count(), nominal: sum(codRecords.nominalCod) })
    .from(codRecords)
    .innerJoin(employees, eq(codRecords.employeeId, employees.id))
    .leftJoin(dropPoints, eq(codRecords.dropPointCode, dropPoints.code))
    .leftJoin(regions, eq(dropPoints.regionId, regions.id))
    .where(where);

  const facetCounts = await db
    .select({ slug: regions.slug, label: regions.label, recordCount: count() })
    .from(codRecords)
    .innerJoin(employees, eq(codRecords.employeeId, employees.id))
    .leftJoin(dropPoints, eq(codRecords.dropPointCode, dropPoints.code))
    .leftJoin(regions, eq(dropPoints.regionId, regions.id))
    .where(facetWhere)
    .groupBy(regions.id, regions.slug, regions.label);

  const statusFacetWhere = whereFrom(buildCodConditions({ q: filter.q, status: "" }, filter));
  const statusFacetCounts = await db
    .select({ status: codRecords.status, recordCount: count() })
    .from(codRecords)
    .innerJoin(employees, eq(codRecords.employeeId, employees.id))
    .leftJoin(dropPoints, eq(codRecords.dropPointCode, dropPoints.code))
    .leftJoin(regions, eq(dropPoints.regionId, regions.id))
    .where(statusFacetWhere)
    .groupBy(codRecords.status);

  const allRegions = await db
    .select({ slug: regions.slug, label: regions.label })
    .from(regions)
    .orderBy(asc(regions.label));

  const countBySlug = new Map<string, number>();
  let unknownCount = 0;
  for (const row of facetCounts) {
    if (row.slug === null) unknownCount = row.recordCount;
    else countBySlug.set(row.slug, row.recordCount);
  }

  const regionFacets: CodRegionFacet[] = [
    ...allRegions.map((region) => ({
      key: region.slug,
      label: region.label,
      recordCount: countBySlug.get(region.slug) ?? 0,
    })),
    { key: UNKNOWN_REGION_KEY, label: UNKNOWN_REGION_LABEL, recordCount: unknownCount },
  ];

  const countByStatus = new Map<string, number>();
  for (const row of statusFacetCounts) countByStatus.set(row.status, row.recordCount);

  const total = aggregate?.total ?? 0;
  const nominalTotal = aggregate?.nominal == null ? 0 : Number(aggregate.nominal) || 0;

  return {
    records: rows.map((row): CodRecordWithEmployee => ({
      ...row.record,
      employee: row.employee,
      region:
        row.regionSlug !== null && row.regionLabel !== null
          ? { key: row.regionSlug, label: row.regionLabel }
          : null,
    })),
    page,
    pageSize: COD_PAGE_SIZE,
    total,
    pageCount: Math.max(1, Math.ceil(total / COD_PAGE_SIZE)),
    nominalTotal,
    regions: regionFacets,
    statuses: COD_STATUSES.map((status) => ({
      key: status,
      recordCount: countByStatus.get(status) ?? 0,
    })),
  };
}

export async function summarizeCodByRegion(filter: {
  q: string;
  status: string;
}): Promise<CodRegionSummary> {
  const where = whereFrom(buildCodConditions(filter, null));

  const groupRows = await db
    .select({
      slug: regions.slug,
      label: regions.label,
      recordCount: count(),
      nominalTotal: sql<string>`coalesce(sum(${codRecords.nominalCod}), 0)`,
      paidTotal: sql<string>`coalesce(sum(${codRecords.paidAmount}), 0)`,
      remainingTotal: sql<string>`coalesce(sum(${codRecords.remainingAmount}), 0)`,
      processCount: sql<string>`count(*) filter (where ${codRecords.status} = 'process')`,
      lostCount: sql<string>`count(*) filter (where ${codRecords.status} = 'lost')`,
      closeCount: sql<string>`count(*) filter (where ${codRecords.status} = 'close')`,
    })
    .from(codRecords)
    .innerJoin(employees, eq(codRecords.employeeId, employees.id))
    .leftJoin(dropPoints, eq(codRecords.dropPointCode, dropPoints.code))
    .leftJoin(regions, eq(dropPoints.regionId, regions.id))
    .where(where)
    .groupBy(regions.id, regions.slug, regions.label)
    .orderBy(
      sql`(${regions.id} is null) asc`,
      sql`sum(coalesce(${codRecords.remainingAmount}, 0)) desc`,
    );

  const groups = groupRows.map((row): CodRegionGroup => ({
    key: row.slug ?? UNKNOWN_REGION_KEY,
    label: row.label ?? UNKNOWN_REGION_LABEL,
    recordCount: row.recordCount,
    nominalTotal: Number(row.nominalTotal) || 0,
    paidTotal: Number(row.paidTotal) || 0,
    remainingTotal: Number(row.remainingTotal) || 0,
    statusCounts: {
      process: Number(row.processCount) || 0,
      lost: Number(row.lostCount) || 0,
      close: Number(row.closeCount) || 0,
    },
  }));

  const [totalsRow] = await db
    .select({
      recordCount: count(),
      nominalTotal: sql<string>`coalesce(sum(${codRecords.nominalCod}), 0)`,
      paidTotal: sql<string>`coalesce(sum(${codRecords.paidAmount}), 0)`,
      remainingTotal: sql<string>`coalesce(sum(${codRecords.remainingAmount}), 0)`,
      processCount: sql<string>`count(*) filter (where ${codRecords.status} = 'process')`,
      lostCount: sql<string>`count(*) filter (where ${codRecords.status} = 'lost')`,
      closeCount: sql<string>`count(*) filter (where ${codRecords.status} = 'close')`,
    })
    .from(codRecords)
    .innerJoin(employees, eq(codRecords.employeeId, employees.id))
    .leftJoin(dropPoints, eq(codRecords.dropPointCode, dropPoints.code))
    .leftJoin(regions, eq(dropPoints.regionId, regions.id))
    .where(where);

  const totals: CodRegionMetrics = {
    recordCount: totalsRow?.recordCount ?? 0,
    nominalTotal: Number(totalsRow?.nominalTotal ?? 0) || 0,
    paidTotal: Number(totalsRow?.paidTotal ?? 0) || 0,
    remainingTotal: Number(totalsRow?.remainingTotal ?? 0) || 0,
    statusCounts: {
      process: Number(totalsRow?.processCount ?? 0) || 0,
      lost: Number(totalsRow?.lostCount ?? 0) || 0,
      close: Number(totalsRow?.closeCount ?? 0) || 0,
    },
  };

  return { groups, totals };
}

export async function getCodRecord(id: string): Promise<CodRecordDetail | null> {
  const [row] = await codRecordsWithRegion().where(eq(codRecords.id, id)).limit(1);

  return row
    ? {
        codRecord: row.record,
        employee: row.employee,
        region:
          row.regionSlug !== null && row.regionLabel !== null
            ? { key: row.regionSlug, label: row.regionLabel }
            : null,
      }
    : null;
}

export async function updateCodRecord(
  id: string,
  changes: { remainingAmount: string | null; status: CodStatus | null },
): Promise<CodRecord | null> {
  const values: { remainingAmount?: string; paidAmount?: SQL; status?: CodStatus } = {};
  if (changes.remainingAmount !== null) {
    values.remainingAmount = changes.remainingAmount;
    // Keep paid + remaining = nominal for manual edits too; a record with no nominal
    // keeps its existing paid amount.
    values.paidAmount = sql`case
      when ${codRecords.nominalCod} is null then ${codRecords.paidAmount}
      else ${codRecords.nominalCod} - ${Number(changes.remainingAmount)}
    end`;
  }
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
