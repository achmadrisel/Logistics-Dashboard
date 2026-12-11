import { getCodRecord, updateCodRecord } from "@/services/cod/queries";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_AMOUNT = 1_000_000_000;

function notFound(): Response {
  return Response.json({ error: "COD record not found" }, { status: 404 });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  if (!UUID.test(id)) return notFound();

  const detail = await getCodRecord(id);
  if (detail === null) return notFound();
  return Response.json(detail);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Expected a JSON body with remainingAmount" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json({ error: "Expected a JSON body with remainingAmount" }, { status: 400 });
  }

  if (!("remainingAmount" in body)) {
    return Response.json({ error: "Provide remainingAmount" }, { status: 400 });
  }
  const value = body.remainingAmount;
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > MAX_AMOUNT
  ) {
    return Response.json(
      { error: `remainingAmount must be an integer between 0 and ${MAX_AMOUNT}` },
      { status: 400 },
    );
  }

  const requestedStatus = "status" in body ? body.status : undefined;
  if (requestedStatus !== undefined && requestedStatus !== "process" && requestedStatus !== "lost") {
    return Response.json({ error: 'status must be "process" or "lost"' }, { status: 400 });
  }

  const { id } = await params;
  if (!UUID.test(id)) return notFound();

  const existing = await getCodRecord(id);
  if (existing === null) return notFound();

  const nominal = existing.codRecord.nominalCod;
  if (nominal !== null && value > Number(nominal)) {
    return Response.json(
      { error: `remainingAmount must not exceed nominalCod (${nominal})` },
      { status: 400 },
    );
  }

  // Status is derived from what is still owed: close only when nothing remains.
  const codRecord = await updateCodRecord(id, {
    remainingAmount: String(value),
    status: value === 0 ? "close" : requestedStatus === "lost" ? "lost" : "process",
  });
  if (codRecord === null) return notFound();
  return Response.json({ codRecord });
}
