import { CodExtractionError } from "@/services/cod/errors";
import { findRegionIdBySlug, listCodRecords } from "@/services/cod/queries";
import { runCodImport } from "@/services/cod/run";
import { UNKNOWN_REGION_KEY } from "@/types/api";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_BYTES = 20 * 1024 * 1024;

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const page = Number(url.searchParams.get("page") ?? "1");

  const regionParam = url.searchParams.get("region") ?? "";
  const regionUnknown = regionParam === UNKNOWN_REGION_KEY;
  let regionId: string | null = null;
  if (regionParam !== "" && !regionUnknown) {
    regionId = await findRegionIdBySlug(regionParam);
    if (regionId === null) {
      return Response.json({ error: "Kota/kabupaten tidak dikenal." }, { status: 400 });
    }
  }

  return Response.json(
    await listCodRecords({
      q: url.searchParams.get("q") ?? "",
      status: url.searchParams.get("status") ?? "",
      page: Number.isFinite(page) ? Math.trunc(page) : 1,
      regionId,
      regionUnknown,
    }),
  );
}

export async function POST(request: Request): Promise<Response> {
  try {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return Response.json(
        { error: "Expected a multipart/form-data body with a 'file' field" },
        { status: 400 },
      );
    }

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return Response.json({ error: "Attach a .pdf file in the 'file' form field" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return Response.json({ error: "PDF is larger than 20 MB" }, { status: 413 });
    }

    const fallback = form.get("nikKaryawan");
    const overrides = {
      nikKaryawan: fallback instanceof File ? null : fallback?.toString().trim() || null,
    };

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await runCodImport(buffer, overrides);
    return Response.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof CodExtractionError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error(error);
    return Response.json({ error: "COD extraction failed" }, { status: 500 });
  }
}
