import { ImportError } from "@/services/import/excel";
import { runImport } from "@/services/import/run";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: Request): Promise<Response> {
  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Attach an .xlsx file in the 'file' form field" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    return Response.json(await runImport(buffer));
  } catch (error) {
    if (error instanceof ImportError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error(error);
    return Response.json({ error: "Import failed" }, { status: 500 });
  }
}
