// Seeds `regions` and `drop_points` from the DP master workbook, then backfills
// `cod_records.drop_point_code` from each employee's latest employment record.
//
// Usage: pnpm db:seed-drop-points
// Override the workbook path with DROP_POINTS_XLSX.

import { existsSync } from "node:fs";

import ExcelJS from "exceljs";
import pg from "pg";

const { Pool } = pg;

const WORKBOOK = process.env.DROP_POINTS_XLSX ?? "data/DATA MASTER GJE 15 Mei 2026 Revvv.xlsx";
const SHEET = "MASTER ALAMAT DP";
const PROVINCE = "Jawa Timur";

/** Misspellings captured from the workbook, keyed by lowercased name. */
const NAME_ALIASES = new Map([["bondowo", "Bondowoso"]]);

function fail(message) {
  console.error(`seed-drop-points: ${message}`);
  process.exit(1);
}

function cellText(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    if (Array.isArray(value.richText)) return value.richText.map((part) => part.text ?? "").join("");
    if (typeof value.text === "string") return value.text;
    if (value.result !== undefined && value.result !== null) return String(value.result);
    return "";
  }
  return String(value);
}

function text(value) {
  const trimmed = cellText(value).replace(/\s+/g, " ").trim();
  return trimmed === "" ? null : trimmed;
}

export function isUsableAddress(address) {
  return typeof address === "string" && address.length >= 8 && address !== "0";
}

function titleCase(value) {
  return value
    .toLowerCase()
    .split(/\s+/)
    .map((word) => (word === "" ? word : word[0].toUpperCase() + word.slice(1)))
    .join(" ");
}

function slugify(type, name) {
  return `${type}-${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}`;
}

/**
 * Reads the last `Kab. X` / `Kota X` mention in an address. Residential addresses
 * lead with the kecamatan and end with the kabupaten/kota, so the last match wins.
 */
export function parseRegion(address) {
  if (typeof address !== "string" || address === "") return null;

  const normalized = address
    .replace(/\bKab\s*[,.]\s*/gi, "Kab. ")
    .replace(/\bKota\s*\.\s*/gi, "Kota ")
    .replace(/\s+/g, " ")
    .trim();

  const pattern = /\b(Kabupaten|Kab\.?|Kota)\s+([A-Za-z][A-Za-z .'-]*?)(?=,|\s+\d{4,5}\b|$)/gi;
  let match;
  let last = null;
  while ((match = pattern.exec(normalized)) !== null) {
    last = match;
    if (match.index === pattern.lastIndex) pattern.lastIndex += 1;
  }
  if (last === null) return null;

  const type = /^kab/i.test(last[1]) ? "kabupaten" : "kota";
  let name = last[2].trim().replace(/[.,]+$/g, "").trim();
  if (name === "") return null;

  const lower = name.toLowerCase();
  if (lower === "jawa") return null;
  if (NAME_ALIASES.has(lower)) name = NAME_ALIASES.get(lower);
  name = titleCase(name);

  return {
    type,
    name,
    label: `${type === "kota" ? "Kota" : "Kabupaten"} ${name}`,
    slug: slugify(type, name),
  };
}

async function readDropPoints() {
  if (!existsSync(WORKBOOK)) fail(`workbook not found at ${WORKBOOK}`);

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(WORKBOOK);

  const sheet = workbook.getWorksheet(SHEET);
  if (sheet === undefined) {
    fail(
      `sheet "${SHEET}" not found in ${WORKBOOK} (found: ${workbook.worksheets
        .map((item) => item.name)
        .join(", ")})`,
    );
  }

  const byCode = new Map();
  for (let rowNumber = 3; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    const code = cellText(row.getCell(2).value).trim().toUpperCase();
    if (code === "") continue;

    const address = text(row.getCell(7).value);
    const current = byCode.get(code);
    const usable = isUsableAddress(address);
    if (current !== undefined && (!isUsableAddress(current.address) || usable === false)) continue;

    byCode.set(code, {
      code,
      name: text(row.getCell(5).value),
      kecamatan: text(row.getCell(6).value),
      address,
    });
  }

  return [...byCode.values()].sort((left, right) => left.code.localeCompare(right.code));
}

async function main() {
  if (!process.env.DATABASE_URL) fail("DATABASE_URL is not set; run with .env loaded");

  const dropPoints = await readDropPoints();

  const regionsBySlug = new Map();
  for (const dropPoint of dropPoints) {
    if (!isUsableAddress(dropPoint.address)) continue;
    const region = parseRegion(dropPoint.address);
    if (region === null) continue;
    if (!regionsBySlug.has(region.slug)) regionsBySlug.set(region.slug, region);
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query("begin");

    const regionIdBySlug = new Map();
    for (const region of [...regionsBySlug.values()].sort((a, b) => a.slug.localeCompare(b.slug))) {
      const { rows } = await client.query(
        `insert into regions (slug, label, type, name, province)
         values ($1, $2, $3, $4, $5)
         on conflict (slug) do update set
           label = excluded.label,
           type = excluded.type,
           name = excluded.name
         returning id`,
        [region.slug, region.label, region.type, region.name, PROVINCE],
      );
      regionIdBySlug.set(region.slug, rows[0].id);
    }

    let mapped = 0;
    let unmapped = 0;
    for (const dropPoint of dropPoints) {
      const region = isUsableAddress(dropPoint.address) ? parseRegion(dropPoint.address) : null;
      const regionId = region === null ? null : regionIdBySlug.get(region.slug) ?? null;
      if (regionId === null) unmapped += 1;
      else mapped += 1;

      await client.query(
        `insert into drop_points (code, name, kecamatan, address, region_id)
         values ($1, $2, $3, $4, $5)
         on conflict (code) do update set
           name = excluded.name,
           kecamatan = excluded.kecamatan,
           address = excluded.address,
           region_id = coalesce(excluded.region_id, drop_points.region_id)`,
        [dropPoint.code, dropPoint.name, dropPoint.kecamatan, dropPoint.address, regionId],
      );
    }

    const stubs = await client.query(
      `insert into drop_points (code)
       select distinct upper(trim(company_code)) from companies where company_code is not null
       on conflict (code) do nothing`,
    );

    const backfilled = await client.query(
      `update cod_records cr
       set drop_point_code = latest.company_code
       from (
         select distinct on (er.employee_id) er.employee_id, upper(trim(c.company_code)) as company_code
         from employment_records er
         join companies c on c.id = er.company_id
         where c.company_code is not null
         order by er.employee_id, er.date_of_joining desc nulls last
       ) latest
       where cr.employee_id = latest.employee_id and cr.drop_point_code is null`,
    );

    await client.query("commit");

    const totals = await client.query(
      `select (select count(*) from regions) as regions,
              (select count(*) from drop_points) as drop_points`,
    );

    console.log(
      JSON.stringify(
        {
          regions: Number(totals.rows[0].regions),
          seededRegions: regionIdBySlug.size,
          dropPoints: Number(totals.rows[0].drop_points),
          sheetDropPoints: dropPoints.length,
          mapped,
          unmapped,
          stubs: stubs.rowCount ?? 0,
          backfilled: backfilled.rowCount ?? 0,
        },
        null,
        2,
      ),
    );
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

await main();
