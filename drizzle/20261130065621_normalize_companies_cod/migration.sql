CREATE TABLE "companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"company_name" varchar(255),
	"company_code" varchar(100) NOT NULL CONSTRAINT "companies_company_code_unique" UNIQUE
);
--> statement-breakpoint
ALTER TABLE "employment_records" ADD COLUMN "company_id" uuid;--> statement-breakpoint
INSERT INTO "companies" ("company_name", "company_code")
SELECT MIN("company_name"), btrim("drop_point")
FROM "employment_records"
WHERE "drop_point" IS NOT NULL AND btrim("drop_point") <> ''
GROUP BY btrim("drop_point")
ON CONFLICT ("company_code") DO NOTHING;--> statement-breakpoint
UPDATE "employment_records" AS e
SET "company_id" = c."id"
FROM "companies" AS c
WHERE btrim(e."drop_point") = c."company_code";--> statement-breakpoint
ALTER TABLE "employment_records" DROP COLUMN "company_name";--> statement-breakpoint
ALTER TABLE "employment_records" DROP COLUMN "drop_point";--> statement-breakpoint
ALTER TABLE "employment_records" ADD CONSTRAINT "employment_records_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE SET NULL;--> statement-breakpoint
CREATE TABLE "cod_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"employee_id" uuid NOT NULL,
	"record_date" date,
	"nominal_cod" numeric,
	"paid_case_count" integer,
	"remaining_cases" integer,
	"status" varchar(50)
);
--> statement-breakpoint
ALTER TABLE "cod_records" ADD CONSTRAINT "cod_records_employee_id_employees_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE;
