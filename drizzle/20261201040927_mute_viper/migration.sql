ALTER TABLE "cod_records" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "cod_records" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
DROP TYPE "cod_status";--> statement-breakpoint
CREATE TYPE "cod_status" AS ENUM('process', 'lost', 'close');--> statement-breakpoint
ALTER TABLE "cod_records" ALTER COLUMN "status" SET DATA TYPE "cod_status" USING "status"::"cod_status";--> statement-breakpoint
ALTER TABLE "cod_records" ALTER COLUMN "status" SET DEFAULT 'process'::"cod_status";