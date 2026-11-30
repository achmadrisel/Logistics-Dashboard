import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

/** Only these Swagger UI distribution files may be served. */
const CONTENT_TYPES: Record<string, string> = {
  "swagger-ui.css": "text/css; charset=utf-8",
  "swagger-ui-bundle.js": "text/javascript; charset=utf-8",
  "swagger-ui-standalone-preset.js": "text/javascript; charset=utf-8",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ asset: string }> },
): Promise<Response> {
  const { asset } = await params;
  const contentType = CONTENT_TYPES[asset];
  if (!contentType) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const file = await readFile(path.join(process.cwd(), "node_modules", "swagger-ui-dist", asset));
    return new Response(file, { headers: { "content-type": contentType } });
  } catch {
    return new Response("Swagger UI assets are not installed", { status: 500 });
  }
}
