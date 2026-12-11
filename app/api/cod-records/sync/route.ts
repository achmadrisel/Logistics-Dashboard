import { CodSyncError } from "@/services/cod/errors";
import { runCodSync } from "@/services/cod/sync";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const yearParam = url.searchParams.get("year");

  let year: number | undefined;
  if (yearParam !== null) {
    const parsed = Number(yearParam);
    if (!Number.isInteger(parsed) || parsed < 2000 || parsed > 2100) {
      return Response.json({ error: "year must be an integer between 2000 and 2100" }, { status: 400 });
    }
    year = parsed;
  }

  try {
    const summary = await runCodSync({
      year,
      dryRun: url.searchParams.get("dryRun") === "1",
    });
    return Response.json({ ok: true, summary });
  } catch (error) {
    if (error instanceof CodSyncError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error(error);
    return Response.json({ error: "Sinkronisasi COD gagal" }, { status: 500 });
  }
}
