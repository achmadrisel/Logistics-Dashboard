CREATE TYPE "region_type" AS ENUM('kota', 'kabupaten');--> statement-breakpoint
CREATE TABLE "drop_points" (
	"code" varchar(50) PRIMARY KEY,
	"name" varchar(150),
	"kecamatan" varchar(120),
	"address" text,
	"region_id" uuid
);
--> statement-breakpoint
CREATE TABLE "regions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"slug" varchar(120) NOT NULL CONSTRAINT "regions_slug_unique" UNIQUE,
	"label" varchar(150) NOT NULL,
	"type" "region_type" NOT NULL,
	"name" varchar(120) NOT NULL,
	"province" varchar(120) DEFAULT 'Jawa Timur' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cod_records" ADD COLUMN "drop_point_code" varchar(50);--> statement-breakpoint
CREATE INDEX "cod_records_drop_point_code_idx" ON "cod_records" ("drop_point_code");--> statement-breakpoint
CREATE INDEX "drop_points_region_id_idx" ON "drop_points" ("region_id");--> statement-breakpoint
ALTER TABLE "drop_points" ADD CONSTRAINT "drop_points_region_id_regions_id_fkey" FOREIGN KEY ("region_id") REFERENCES "regions"("id") ON DELETE SET NULL;