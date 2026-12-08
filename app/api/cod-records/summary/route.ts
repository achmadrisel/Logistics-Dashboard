import { summarizeCodByRegion } from "@/services/cod/queries";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  return Response.json(
    await summarizeCodByRegion({
      q: url.searchParams.get("q") ?? "",
      status: url.searchParams.get("status") ?? "",
    }),
  );
}
