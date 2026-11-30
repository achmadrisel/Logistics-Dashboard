CREATE TABLE "bank_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"employee_id" uuid NOT NULL,
	"bank_name" varchar(100),
	"account_number" varchar(100),
	"account_holder" varchar(255),
	"bank_branch_district" varchar(150),
	"bank_branch_city" varchar(150)
);
--> statement-breakpoint
CREATE TABLE "emergency_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"employee_id" uuid NOT NULL,
	"contact_name" varchar(255),
	"relationship" varchar(100),
	"phone_number" varchar(30),
	"full_address" text
);
--> statement-breakpoint
CREATE TABLE "employees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"nik_ktp" varchar(16) CONSTRAINT "employees_nik_ktp_unique" UNIQUE,
	"nik_karyawan" varchar(50) CONSTRAINT "employees_nik_karyawan_unique" UNIQUE,
	"full_name" varchar(255),
	"phone_number" varchar(30),
	"email" varchar(255),
	"gender" varchar(20),
	"birth_place" varchar(100),
	"birth_date" date,
	"religion" varchar(50),
	"marital_status" varchar(50),
	"family_card_number" varchar(30),
	"ktp_address" text,
	"domicile_address" text,
	"education_level" varchar(100),
	"school_name" varchar(255),
	"major" varchar(255),
	"hris_id" varchar(100),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "employment_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"employee_id" uuid NOT NULL,
	"company_name" varchar(255),
	"employee_code" varchar(100),
	"job_title" varchar(150),
	"employment_status" varchar(50),
	"date_of_joining" date,
	"resignation_date" date,
	"drop_point" varchar(100),
	"placement_code" varchar(100),
	"kpj_number" varchar(50),
	"sim_type" varchar(50),
	"sim_expiration_date" date,
	"uniform_size" varchar(20)
);
--> statement-breakpoint
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_employee_id_employees_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "emergency_contacts" ADD CONSTRAINT "emergency_contacts_employee_id_employees_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "employment_records" ADD CONSTRAINT "employment_records_employee_id_employees_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE;