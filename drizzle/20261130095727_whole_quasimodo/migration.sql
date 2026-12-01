CREATE TYPE "cod_status" AS ENUM('process', 'close');--> statement-breakpoint
ALTER TABLE "cod_records" RENAME COLUMN "paid_case_count" TO "paid_amount";--> statement-breakpoint
ALTER TABLE "cod_records" RENAME COLUMN "remaining_cases" TO "remaining_amount";--> statement-breakpoint
ALTER TABLE "cod_records" ALTER COLUMN "paid_amount" SET DATA TYPE numeric USING "paid_amount"::numeric;--> statement-breakpoint
ALTER TABLE "cod_records" ALTER COLUMN "remaining_amount" SET DATA TYPE numeric USING "remaining_amount"::numeric;--> statement-breakpoint
UPDATE "cod_records" SET "status" = CASE WHEN "remaining_amount" = 0 THEN 'close' ELSE 'process' END;--> statement-breakpoint
UPDATE "cod_records" SET "status" = 'process' WHERE "status" IS NULL;--> statement-breakpoint
ALTER TABLE "cod_records" ALTER COLUMN "status" SET DATA TYPE "cod_status" USING "status"::"cod_status";--> statement-breakpoint
ALTER TABLE "cod_records" ALTER COLUMN "status" SET DEFAULT 'process'::"cod_status";--> statement-breakpoint
ALTER TABLE "cod_records" ALTER COLUMN "status" SET NOT NULL;