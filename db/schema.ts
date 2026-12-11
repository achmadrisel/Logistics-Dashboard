import {
  date,
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyName: varchar("company_name", { length: 255 }),
  companyCode: varchar("company_code", { length: 100 })
    .notNull()
    .unique("companies_company_code_unique"),
});

export const employees = pgTable("employees", {
  id: uuid("id").primaryKey().defaultRandom(),
  nikKtp: varchar("nik_ktp", { length: 16 }).unique("employees_nik_ktp_unique"),
  nikKaryawan: varchar("nik_karyawan", { length: 50 }).unique("employees_nik_karyawan_unique"),
  fullName: varchar("full_name", { length: 255 }),
  phoneNumber: varchar("phone_number", { length: 30 }),
  email: varchar("email", { length: 255 }),
  gender: varchar("gender", { length: 20 }),
  birthPlace: varchar("birth_place", { length: 100 }),
  birthDate: date("birth_date"),
  religion: varchar("religion", { length: 50 }),
  maritalStatus: varchar("marital_status", { length: 50 }),
  familyCardNumber: varchar("family_card_number", { length: 30 }),
  ktpAddress: text("ktp_address"),
  domicileAddress: text("domicile_address"),
  educationLevel: varchar("education_level", { length: 100 }),
  schoolName: varchar("school_name", { length: 255 }),
  major: varchar("major", { length: 255 }),
  hrisId: varchar("hris_id", { length: 100 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const employmentRecords = pgTable("employment_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  employeeId: uuid("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  companyId: uuid("company_id").references(() => companies.id, { onDelete: "set null" }),
  employeeCode: varchar("employee_code", { length: 100 }),
  jobTitle: varchar("job_title", { length: 150 }),
  employmentStatus: varchar("employment_status", { length: 50 }),
  dateOfJoining: date("date_of_joining"),
  resignationDate: date("resignation_date"),
  placementCode: varchar("placement_code", { length: 100 }),
  kpjNumber: varchar("kpj_number", { length: 50 }),
  simType: varchar("sim_type", { length: 50 }),
  simExpirationDate: date("sim_expiration_date"),
  uniformSize: varchar("uniform_size", { length: 20 }),
});

export const bankAccounts = pgTable("bank_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  employeeId: uuid("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  bankName: varchar("bank_name", { length: 100 }),
  accountNumber: varchar("account_number", { length: 100 }),
  accountHolder: varchar("account_holder", { length: 255 }),
  bankBranchDistrict: varchar("bank_branch_district", { length: 150 }),
  bankBranchCity: varchar("bank_branch_city", { length: 150 }),
});

export const emergencyContacts = pgTable("emergency_contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  employeeId: uuid("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  contactName: varchar("contact_name", { length: 255 }),
  relationship: varchar("relationship", { length: 100 }),
  phoneNumber: varchar("phone_number", { length: 30 }),
  fullAddress: text("full_address"),
});

export const codStatus = pgEnum("cod_status", ["process", "lost", "close"]);

export const regionType = pgEnum("region_type", ["kota", "kabupaten"]);

export const regions = pgTable("regions", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 120 }).notNull().unique("regions_slug_unique"),
  label: varchar("label", { length: 150 }).notNull(),
  type: regionType("type").notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  province: varchar("province", { length: 120 }).notNull().default("Jawa Timur"),
});

export const dropPoints = pgTable(
  "drop_points",
  {
    code: varchar("code", { length: 50 }).primaryKey(),
    name: varchar("name", { length: 150 }),
    kecamatan: varchar("kecamatan", { length: 120 }),
    address: text("address"),
    regionId: uuid("region_id").references(() => regions.id, { onDelete: "set null" }),
  },
  (table) => [index("drop_points_region_id_idx").on(table.regionId)],
);

export const codRecords = pgTable(
  "cod_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    recordDate: date("record_date"),
    nominalCod: numeric("nominal_cod"),
    paidAmount: numeric("paid_amount"),
    remainingAmount: numeric("remaining_amount"),
    status: codStatus("status").notNull().default("process"),
    fileName: varchar("file_name", { length: 255 }),
    /** Snapshot of the case's `Kode DP`; never re-derived on read. */
    dropPointCode: varchar("drop_point_code", { length: 50 }),
  },
  (table) => [index("cod_records_drop_point_code_idx").on(table.dropPointCode)],
);
