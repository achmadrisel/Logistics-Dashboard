import { eq } from "drizzle-orm";

import { db } from "@/db";
import { bankAccounts, codRecords, companies, emergencyContacts, employees, employmentRecords } from "@/db/schema";
import { normalizeNik } from "@/services/import/excel";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const nikKtp = url.searchParams.get("nikKtp")?.trim();
  const nikKaryawan = url.searchParams.get("nikKaryawan")?.trim();

  const hasKtp = Boolean(nikKtp);
  const hasKaryawan = Boolean(nikKaryawan);
  if (hasKtp === hasKaryawan) {
    return Response.json({ error: "Provide exactly one of nikKtp or nikKaryawan" }, { status: 400 });
  }

  let employee: typeof employees.$inferSelect | undefined;
  if (nikKtp) {
    [employee] = await db
      .select()
      .from(employees)
      .where(eq(employees.nikKtp, normalizeNik(nikKtp)))
      .limit(1);
  } else if (nikKaryawan) {
    [employee] = await db.select().from(employees).where(eq(employees.nikKaryawan, nikKaryawan)).limit(1);
  }

  if (!employee) {
    return Response.json({ error: "Employee not found" }, { status: 404 });
  }

  const [employmentRecordRows, bankAccountRows, emergencyContactRows, codRecordRows] = await Promise.all([
    db
      .select({ record: employmentRecords, company: companies })
      .from(employmentRecords)
      .leftJoin(companies, eq(employmentRecords.companyId, companies.id))
      .where(eq(employmentRecords.employeeId, employee.id)),
    db.select().from(bankAccounts).where(eq(bankAccounts.employeeId, employee.id)),
    db.select().from(emergencyContacts).where(eq(emergencyContacts.employeeId, employee.id)),
    db.select().from(codRecords).where(eq(codRecords.employeeId, employee.id)),
  ]);

  return Response.json({
    employee,
    employmentRecords: employmentRecordRows.map(({ record, company }) => ({
      ...record,
      companyName: company?.companyName ?? null,
      dropPoint: company?.companyCode ?? null,
    })),
    bankAccounts: bankAccountRows,
    emergencyContacts: emergencyContactRows,
    codRecords: codRecordRows,
  });
}
