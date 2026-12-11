import { and, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import { codRecords, companies, employees, employmentRecords } from "@/db/schema";
import type { CodImportResult } from "@/types/api";

import { CodExtractionError } from "./errors";
import { normalizeDropPointCode } from "./drop-points";
import { extractCodValues } from "./extract";
import { renderPdfPages } from "./pdf";
import { monthName, postCodRecord } from "./script";
import { removeCodPdf, saveCodPdf } from "./storage";

type EmployeeMatch = {
  id: string;
  nikKaryawan: string | null;
  fullName: string | null;
  nikKtp: string | null;
};

/** Scans print `S` as `5` and vice versa; both directions are always tried. */
const CONFUSABLE: Record<string, string> = {
  S: "5",
  "5": "S",
  O: "0",
  "0": "O",
  I: "1",
  "1": "I",
  B: "8",
  "8": "B",
  Z: "2",
  "2": "Z",
};

const MAX_VARIANTS = 64;

function normalizeCode(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function confusableVariants(value: string): string[] {
  const normalized = normalizeCode(value);
  if (normalized.length === 0) return [];

  let expansions = [""];
  for (const char of normalized) {
    const options = CONFUSABLE[char] ? [char, CONFUSABLE[char]] : [char];
    const next: string[] = [];
    for (const prefix of expansions) {
      for (const option of options) next.push(prefix + option);
    }
    expansions = next;
    if (expansions.length > MAX_VARIANTS) return [normalized];
  }

  return [...new Set([normalized, ...expansions])];
}

async function findEmployees(code: string): Promise<EmployeeMatch[]> {
  const variants = confusableVariants(code);
  if (variants.length === 0) return [];

  return db
    .select({
      id: employees.id,
      nikKaryawan: employees.nikKaryawan,
      fullName: employees.fullName,
      nikKtp: employees.nikKtp,
    })
    .from(employees)
    .where(inArray(employees.nikKaryawan, variants));
}

async function resolveEmployee(printed: string, override: string | null): Promise<EmployeeMatch> {
  let matches = await findEmployees(printed);
  if (matches.length === 0 && override !== null) matches = await findEmployees(override);

  if (matches.length === 0) {
    throw new CodExtractionError(`No employee matches NIK Karyawan "${printed}"`, 422);
  }
  if (matches.length > 1) {
    const codes = matches.map((match) => match.nikKaryawan ?? "?").join(", ");
    throw new CodExtractionError(`NIK Karyawan "${printed}" matches ${matches.length} employees: ${codes}`, 422);
  }
  return matches[0];
}

export async function runCodImport(
  buffer: Buffer,
  overrides: { nikKaryawan: string | null },
): Promise<CodImportResult> {
  const pages = await renderPdfPages(buffer);
  const extracted = await extractCodValues(pages);
  const employee = await resolveEmployee(extracted.nikKaryawan, overrides.nikKaryawan);

  const nominalCod = String(extracted.totalCase);
  const [existing] = await db
    .select({ id: codRecords.id })
    .from(codRecords)
    .where(
      and(
        eq(codRecords.employeeId, employee.id),
        eq(codRecords.recordDate, extracted.documentDate),
        eq(codRecords.nominalCod, nominalCod),
      ),
    )
    .limit(1);

  if (existing) {
    throw new CodExtractionError(
      `A COD record for this employee, date and nominal already exists (${existing.id})`,
      409,
    );
  }

  const [company] = await db
    .select({ companyName: companies.companyName, companyCode: companies.companyCode })
    .from(employmentRecords)
    .innerJoin(companies, eq(employmentRecords.companyId, companies.id))
    .where(eq(employmentRecords.employeeId, employee.id))
    .orderBy(sql`${employmentRecords.dateOfJoining} desc nulls last`)
    .limit(1);

  const fileName = await saveCodPdf(buffer);
  try {
    await postCodRecord({
      bulan: monthName(extracted.documentDate),
      mitra: company?.companyName ?? "",
      kodeDp: company?.companyCode ?? "",
      nik: employee.nikKaryawan ?? "",
      nama: employee.fullName ?? "",
      tanggal: extracted.documentDate,
      nominalCod: extracted.totalCase,
      angsuranAwal: extracted.paidAmount,
    });
  } catch (error) {
    await removeCodPdf(fileName);
    throw error;
  }

  let inserted: typeof codRecords.$inferSelect;
  try {
    const dropPointCode =
      normalizeDropPointCode(extracted.dropPoint) ??
      normalizeDropPointCode(company?.companyCode) ??
      null;
    const [codRecord] = await db
      .insert(codRecords)
      .values({
        employeeId: employee.id,
        recordDate: extracted.documentDate,
        nominalCod,
        paidAmount: String(extracted.paidAmount),
        remainingAmount: String(extracted.remainingAmount),
        status: extracted.remainingAmount === 0 ? "close" : "process",
        fileName,
        dropPointCode,
      })
      .returning();
    inserted = codRecord;
  } catch (error) {
    await removeCodPdf(fileName);
    throw error;
  }

  return {
    codRecord: inserted,
    employee,
    extracted: {
      totalCase: extracted.totalCase,
      paidAmount: extracted.paidAmount,
      remainingAmount: extracted.remainingAmount,
      documentDate: extracted.documentDate,
      dropPoint: extracted.dropPoint,
    },
  };
}
