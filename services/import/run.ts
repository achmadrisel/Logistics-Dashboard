import type ExcelJS from "exceljs";
import { eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { bankAccounts, companies, emergencyContacts, employees, employmentRecords } from "@/db/schema";
import type { ImportSummary } from "@/types/api";

import {
  cellText,
  clip,
  detectSource,
  findColumn,
  headerIndex,
  ImportError,
  isValidNik,
  loadWorkbook,
  normalizeAccountNumber,
  normalizeNik,
  parseDateCell,
  SOURCE_SHEETS,
  type ImportSource,
} from "./excel";
import {
  BANK_LIMITS,
  COMPANY_LIMITS,
  CONTACT_LIMITS,
  EMPLOYEE_LIMITS,
  EMPLOYMENT_LIMITS,
  FORM_BANK,
  FORM_CONTACT,
  FORM_EMPLOYEE,
  KARYAWAN_CONTACT,
  KARYAWAN_EMPLOYEE,
  MASTER_BANK,
  MASTER_COMPANY,
  MASTER_EMPLOYEE,
  MASTER_EMPLOYMENT,
} from "./mappings";

type Candidates = Record<string, readonly string[]>;
type FieldCells = Record<string, ExcelJS.Cell | undefined>;
type EmployeeRow = typeof employees.$inferSelect;
type EmployeeInsert = typeof employees.$inferInsert;
type EmploymentInsert = typeof employmentRecords.$inferInsert;
type CompanyInsert = typeof companies.$inferInsert;
type BankInsert = typeof bankAccounts.$inferInsert;
type ContactInsert = typeof emergencyContacts.$inferInsert;

type KeptRow = { row: number; timestamp: number; cells: FieldCells };

const MAX_WARNINGS = 25;
const NIK_CANDIDATES = ["nik ktp"] as const;

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}

function resolveColumns(index: Map<string, number>, candidates: Candidates): Record<string, number | undefined> {
  const columns: Record<string, number | undefined> = {};
  for (const [field, list] of Object.entries(candidates)) {
    columns[field] = findColumn(index, ...list);
  }
  return columns;
}

function readRow(worksheet: ExcelJS.Worksheet, row: number, columns: Record<string, number | undefined>): FieldCells {
  const sheetRow = worksheet.getRow(row);
  const cells: FieldCells = {};
  for (const [field, column] of Object.entries(columns)) {
    cells[field] = column === undefined ? undefined : sheetRow.getCell(column);
  }
  return cells;
}

function textValue(cell: ExcelJS.Cell | undefined, maxLength: number): string | null {
  return clip(cellText(cell), maxLength);
}

function dateValue(cell: ExcelJS.Cell | undefined): string | null {
  return cell ? parseDateCell(cell.value) : null;
}

function timestampOf(cell: ExcelJS.Cell | undefined): number {
  if (!cell) return Number.NaN;
  if (cell.value instanceof Date) return cell.value.getTime();
  const text = cellText(cell);
  return text === null ? Number.NaN : Number(text);
}

function readingSpec(source: ImportSource): Candidates {
  if (source === "master") {
    return { ...MASTER_EMPLOYEE, ...MASTER_EMPLOYMENT, ...MASTER_BANK, ...MASTER_COMPANY };
  }
  if (source === "form") {
    return { nikKtp: NIK_CANDIDATES, ...FORM_EMPLOYEE, ...FORM_CONTACT, ...FORM_BANK };
  }
  return { nikKtp: NIK_CANDIDATES, ...KARYAWAN_EMPLOYEE, ...KARYAWAN_CONTACT };
}

export async function runImport(buffer: Buffer): Promise<ImportSummary> {
  const workbook = await loadWorkbook(buffer);
  const source = detectSource(workbook);
  if (source === null) {
    throw new ImportError(
      "Unsupported workbook. Expected one of sheets: GJE UPDATE FEB 2026, Form Responses 1, Formresponses",
    );
  }

  const sheet = SOURCE_SHEETS[source];
  const worksheet = workbook.getWorksheet(sheet);
  if (!worksheet) throw new ImportError(`Sheet ${sheet} is missing from the workbook`);

  const index = headerIndex(worksheet);
  if (findColumn(index, ...NIK_CANDIDATES) === undefined) {
    throw new ImportError(`Sheet ${sheet} is missing the NIK KTP column`);
  }

  const columns = resolveColumns(index, readingSpec(source));
  const startRow = source === "master" ? 3 : 2;
  const summary: ImportSummary = {
    source,
    sheet,
    rowsRead: 0,
    created: 0,
    companies: 0,
    employmentRecords: 0,
    bankAccounts: 0,
    matched: 0,
    updated: 0,
    emergencyContacts: 0,
    bankAccountsUpdated: 0,
    skippedExisting: 0,
    skippedUnmatched: 0,
    duplicateInFile: 0,
    invalidNik: 0,
    warnings: [],
  };

  const kept = new Map<string, KeptRow>();
  for (let row = startRow; row <= worksheet.rowCount; row += 1) {
    const cells = readRow(worksheet, row, columns);
    if (Object.values(cells).every((cell) => cellText(cell) === null)) continue;
    summary.rowsRead += 1;

    const rawNik = cellText(cells.nikKtp);
    const nik = normalizeNik(rawNik);
    if (!isValidNik(nik)) {
      summary.invalidNik += 1;
      if (summary.warnings.length < MAX_WARNINGS) {
        summary.warnings.push(`row ${row}: invalid NIK "${rawNik ?? ""}"`);
      }
      continue;
    }

    const timestamp = timestampOf(cells.timestamp);
    const previous = kept.get(nik);
    if (previous !== undefined) {
      summary.duplicateInFile += 1;
      const keepPrevious =
        Number.isFinite(previous.timestamp) && Number.isFinite(timestamp) && previous.timestamp > timestamp;
      if (keepPrevious) continue;
    }
    kept.set(nik, { row, timestamp, cells });
  }

  await db.transaction(async (tx) => {
    if (source === "master") {
      const rows = [...kept.entries()].map(([nik, value]) => ({ nik, ...value }));

      const existingNiks = new Set<string>();
      for (const part of chunk(
        rows.map((row) => row.nik),
        1000,
      )) {
        const found = await tx
          .select({ nikKtp: employees.nikKtp })
          .from(employees)
          .where(inArray(employees.nikKtp, part));
        for (const record of found) if (record.nikKtp !== null) existingNiks.add(record.nikKtp);
      }

      const candidateRows = rows.filter((row) => !existingNiks.has(row.nik));
      summary.skippedExisting = rows.length - candidateRows.length;

      const candidateNikKaryawans = [
        ...new Set(
          candidateRows
            .map(({ cells }) => textValue(cells.nikKaryawan, EMPLOYEE_LIMITS.nikKaryawan))
            .filter((value): value is string => value !== null),
        ),
      ];
      const existingNikKaryawans = new Set<string>();
      for (const part of chunk(candidateNikKaryawans, 1000)) {
        const found = await tx
          .select({ nikKaryawan: employees.nikKaryawan })
          .from(employees)
          .where(inArray(employees.nikKaryawan, part));
        for (const record of found) {
          if (record.nikKaryawan !== null) existingNikKaryawans.add(record.nikKaryawan);
        }
      }

      const seenNikKaryawans = new Set<string>();
      const newRows: typeof candidateRows = [];
      for (const row of candidateRows) {
        const nikKaryawan = textValue(row.cells.nikKaryawan, EMPLOYEE_LIMITS.nikKaryawan);
        if (nikKaryawan !== null) {
          if (existingNikKaryawans.has(nikKaryawan)) {
            summary.skippedExisting += 1;
            if (summary.warnings.length < MAX_WARNINGS) {
              summary.warnings.push(`row ${row.row}: NIK Karyawan "${nikKaryawan}" already exists`);
            }
            continue;
          }
          if (seenNikKaryawans.has(nikKaryawan)) {
            summary.duplicateInFile += 1;
            if (summary.warnings.length < MAX_WARNINGS) {
              summary.warnings.push(`row ${row.row}: duplicate NIK Karyawan "${nikKaryawan}" in file`);
            }
            continue;
          }
          seenNikKaryawans.add(nikKaryawan);
        }
        newRows.push(row);
      }

      const companyByCode = new Map<string, { companyCode: string; companyName: string | null }>();
      for (const { cells } of newRows) {
        const companyCode = textValue(cells.companyCode, COMPANY_LIMITS.companyCode);
        if (companyCode === null) continue;
        companyByCode.set(companyCode, {
          companyCode,
          companyName: textValue(cells.companyName, COMPANY_LIMITS.companyName),
        });
      }

      const companyValues: CompanyInsert[] = [...companyByCode.values()];
      for (const part of chunk(companyValues, 500)) {
        const returned = await tx
          .insert(companies)
          .values(part)
          .onConflictDoNothing({ target: companies.companyCode })
          .returning({ id: companies.id });
        summary.companies += returned.length;
      }

      const companiesByCode = new Map<string, string>();
      for (const part of chunk([...companyByCode.keys()], 1000)) {
        const found = await tx
          .select({ id: companies.id, companyCode: companies.companyCode })
          .from(companies)
          .where(inArray(companies.companyCode, part));
        for (const company of found) companiesByCode.set(company.companyCode, company.id);
      }

      const cellsByNik = new Map(newRows.map((row) => [row.nik, row.cells]));
      const inserted: { id: string; nikKtp: string | null }[] = [];
      for (const part of chunk(newRows, 500)) {
        const values: EmployeeInsert[] = part.map(({ nik, cells }) => ({
          nikKtp: nik,
          nikKaryawan: textValue(cells.nikKaryawan, EMPLOYEE_LIMITS.nikKaryawan),
          fullName: textValue(cells.fullName, EMPLOYEE_LIMITS.fullName),
          phoneNumber: textValue(cells.phoneNumber, EMPLOYEE_LIMITS.phoneNumber),
          hrisId: textValue(cells.hrisId, EMPLOYEE_LIMITS.hrisId),
        }));
        const returned = await tx
          .insert(employees)
          .values(values)
          .returning({ id: employees.id, nikKtp: employees.nikKtp });
        inserted.push(...returned);
      }
      summary.created = inserted.length;

      const employmentValues: EmploymentInsert[] = [];
      const bankValues: BankInsert[] = [];
      for (const { id, nikKtp } of inserted) {
        const cells = nikKtp === null ? undefined : cellsByNik.get(nikKtp);
        if (!cells) continue;

        const companyCode = textValue(cells.companyCode, COMPANY_LIMITS.companyCode);
        employmentValues.push({
          employeeId: id,
          companyId: companyCode === null ? null : (companiesByCode.get(companyCode) ?? null),
          employeeCode: textValue(cells.employeeCode, EMPLOYMENT_LIMITS.employeeCode),
          jobTitle: textValue(cells.jobTitle, EMPLOYMENT_LIMITS.jobTitle),
          employmentStatus: textValue(cells.employmentStatus, EMPLOYMENT_LIMITS.employmentStatus),
          dateOfJoining: dateValue(cells.dateOfJoining),
          resignationDate: dateValue(cells.resignationDate),
          placementCode: textValue(cells.placementCode, EMPLOYMENT_LIMITS.placementCode),
          kpjNumber: textValue(cells.kpjNumber, EMPLOYMENT_LIMITS.kpjNumber),
          simType: textValue(cells.simType, EMPLOYMENT_LIMITS.simType),
          simExpirationDate: dateValue(cells.simExpirationDate),
          uniformSize: textValue(cells.uniformSize, EMPLOYMENT_LIMITS.uniformSize),
        });

        const bankName = textValue(cells.bankName, BANK_LIMITS.bankName);
        const accountNumber = clip(
          normalizeAccountNumber(cellText(cells.accountNumber)),
          BANK_LIMITS.accountNumber,
        );
        const accountHolder = textValue(cells.accountHolder, BANK_LIMITS.accountHolder);
        if (bankName !== null || accountNumber !== null || accountHolder !== null) {
          bankValues.push({ employeeId: id, bankName, accountNumber, accountHolder });
        }
      }

      for (const part of chunk(employmentValues, 500)) {
        await tx.insert(employmentRecords).values(part);
      }
      for (const part of chunk(bankValues, 500)) {
        await tx.insert(bankAccounts).values(part);
      }
      summary.employmentRecords = employmentValues.length;
      summary.bankAccounts = bankValues.length;
      return;
    }

    const rows = [...kept.entries()].map(([nik, value]) => ({ nik, ...value }));
    const employeesByNik = new Map<string, EmployeeRow>();
    for (const part of chunk(
      rows.map((row) => row.nik),
      1000,
    )) {
      const found = await tx.select().from(employees).where(inArray(employees.nikKtp, part));
      for (const record of found) if (record.nikKtp !== null) employeesByNik.set(record.nikKtp, record);
    }

    const matched: { employee: EmployeeRow; cells: FieldCells }[] = [];
    for (const row of rows) {
      const employee = employeesByNik.get(row.nik);
      if (!employee) {
        summary.skippedUnmatched += 1;
        continue;
      }
      summary.matched += 1;
      matched.push({ employee, cells: row.cells });
    }

    const employeeSpec = source === "form" ? FORM_EMPLOYEE : KARYAWAN_EMPLOYEE;
    const employeeFields = Object.keys(employeeSpec);
    for (const { employee, cells } of matched) {
      const current = employee as Record<string, unknown>;
      const payload: Record<string, string> = {};
      for (const field of employeeFields) {
        if (current[field] != null) continue;
        const incoming =
          field === "birthDate"
            ? dateValue(cells[field])
            : textValue(cells[field], EMPLOYEE_LIMITS[field as keyof typeof EMPLOYEE_LIMITS]);
        if (incoming !== null) payload[field] = incoming;
      }
      if (Object.keys(payload).length === 0) continue;
      await tx
        .update(employees)
        .set(payload as Partial<EmployeeInsert>)
        .where(eq(employees.id, employee.id));
      summary.updated += 1;
    }

    const existingContacts = new Set<string>();
    const employeeIds = matched.map(({ employee }) => employee.id);
    for (const part of chunk(employeeIds, 1000)) {
      const found = await tx
        .select({ employeeId: emergencyContacts.employeeId })
        .from(emergencyContacts)
        .where(inArray(emergencyContacts.employeeId, part));
      for (const record of found) existingContacts.add(record.employeeId);
    }

    const contactValues: ContactInsert[] = [];
    for (const { employee, cells } of matched) {
      if (existingContacts.has(employee.id)) continue;
      const contactName = textValue(cells.contactName, CONTACT_LIMITS.contactName);
      const relationship = textValue(cells.relationship, CONTACT_LIMITS.relationship);
      const phoneNumber = textValue(cells.phoneNumber, CONTACT_LIMITS.phoneNumber);
      const fullAddress = textValue(cells.fullAddress, Number.MAX_SAFE_INTEGER);
      if (contactName === null && relationship === null && phoneNumber === null && fullAddress === null) continue;
      contactValues.push({ employeeId: employee.id, contactName, relationship, phoneNumber, fullAddress });
    }
    for (const part of chunk(contactValues, 500)) {
      await tx.insert(emergencyContacts).values(part);
    }
    summary.emergencyContacts = contactValues.length;

    if (source !== "form") return;

    const accountsByEmployee = new Map<
      string,
      { id: string; bankBranchDistrict: string | null; bankBranchCity: string | null }[]
    >();
    for (const part of chunk(employeeIds, 1000)) {
      const found = await tx
        .select({
          id: bankAccounts.id,
          employeeId: bankAccounts.employeeId,
          bankBranchDistrict: bankAccounts.bankBranchDistrict,
          bankBranchCity: bankAccounts.bankBranchCity,
        })
        .from(bankAccounts)
        .where(inArray(bankAccounts.employeeId, part));
      for (const record of found) {
        const accounts = accountsByEmployee.get(record.employeeId) ?? [];
        accounts.push(record);
        accountsByEmployee.set(record.employeeId, accounts);
      }
    }

    for (const { employee, cells } of matched) {
      const accounts = accountsByEmployee.get(employee.id);
      if (!accounts) continue;
      const district = textValue(cells.bankBranchDistrict, BANK_LIMITS.bankBranchDistrict);
      const city = textValue(cells.bankBranchCity, BANK_LIMITS.bankBranchCity);
      for (const account of accounts) {
        const payload: Record<string, string> = {};
        if (account.bankBranchDistrict === null && district !== null) payload.bankBranchDistrict = district;
        if (account.bankBranchCity === null && city !== null) payload.bankBranchCity = city;
        if (Object.keys(payload).length === 0) continue;
        await tx
          .update(bankAccounts)
          .set(payload as Partial<BankInsert>)
          .where(eq(bankAccounts.id, account.id));
        summary.bankAccountsUpdated += 1;
      }
    }
  });

  return summary;
}
