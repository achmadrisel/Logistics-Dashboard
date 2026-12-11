import OpenAI from "openai";
import type { ChatCompletionCreateParamsNonStreaming } from "openai/resources/chat/completions";

import { CodExtractionError } from "./errors";

export type ExtractedCod = {
  /** yyyy-mm-dd */
  documentDate: string;
  nikKaryawan: string;
  dropPoint: string | null;
  /** Checklist "Jumlah Kasus", in rupiah. */
  totalCase: number;
  /** Checklist "Bayar", in rupiah. */
  paidAmount: number;
  /** Checklist "Kekurangan Case", in rupiah. */
  remainingAmount: number;
};

const MAX_TOTAL = 1_000_000_000;

const SYSTEM_PROMPT = `You read scanned Indonesian J&T Express "BERITA ACARA CASE COD J&T EXPRESS" case packets. Extract only the COD case.

- The employee under investigation is the identity block that starts with "Dengan ini menerangkan bahwa" (the second block on the page). Ignore the supervisor block above it, all signatures, stamps, screenshots, and handwritten letters.
- nikKaryawan: the employee block's "NIK" value, copied verbatim as printed (for example "KSS0182"). Never return a 16-digit NIK KTP.
- dropPoint: the employee block's "Droppoint" value, or "" when absent.
- documentDate: the date written as "tanggal <DD Month YYYY>" in the closing paragraph of the COD waybill BERITA ACARA, converted to ISO yyyy-mm-dd.
- The case amounts are the first three rows of the "Checklist Penanganan" table on the case page, under the "Checklist" column:
  - totalCase: the value printed in row "Jumlah Kasus".
  - paidAmount: the value printed in row "Bayar".
  - remainingAmount: the value printed in row "Kekurangan Case".
  Amounts are rupiah printed with dot thousand separators: "6.727.656" becomes 6727656.
- Ignore the waybill table ("WAKTU TTD | NO WAYBILL | SPINTER DELIVERY | COD") and its TOTAL row; those are per-waybill amounts, not the case amounts. Ignore the "BERITA ACARA CASE COD" checklist page that lists PKWT, surat pernyataan, and similar items.
- Ignore any BERITA ACARA that is not about COD collection (for example a NON-COD theft report).
- Transcribe digits exactly. Do not compute, estimate, or repair values.`;

const RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["documentDate", "nikKaryawan", "dropPoint", "totalCase", "paidAmount", "remainingAmount"],
  properties: {
    documentDate: { type: "string", description: "ISO yyyy-mm-dd, e.g. 2026-10-08" },
    nikKaryawan: { type: "string", description: "employee block NIK, verbatim; never a 16-digit KTP" },
    dropPoint: { type: "string", description: 'employee Droppoint, "" when absent' },
    totalCase: { type: "integer", minimum: 0, maximum: MAX_TOTAL },
    paidAmount: { type: "integer", minimum: 0, maximum: MAX_TOTAL },
    remainingAmount: { type: "integer", minimum: 0, maximum: MAX_TOTAL },
  },
};

function buildBody(
  model: string,
  pages: Buffer[],
  steering: string | null,
): ChatCompletionCreateParamsNonStreaming {
  const instruction =
    steering === null
      ? "Extract the COD case data from these scanned pages."
      : `Extract the COD case data from these scanned pages.\n\n${steering}`;
  const body = {
    model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          { type: "text", text: instruction },
          ...pages.map((png) => ({
            type: "image_url" as const,
            image_url: { url: `data:image/png;base64,${png.toString("base64")}`, detail: "high" as const },
          })),
        ],
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "cod_case", strict: true, schema: RESPONSE_SCHEMA },
    },
    provider: { require_parameters: true },
    temperature: 0,
    max_tokens: 2000,
    stream: false,
  };
  // `provider` is an OpenRouter routing hint; openai-node forwards unknown body keys verbatim.
  return body as unknown as ChatCompletionCreateParamsNonStreaming;
}

async function callVision(
  client: OpenAI,
  model: string,
  pages: Buffer[],
  steering: string | null,
): Promise<Record<string, unknown>> {
  let content: string | null | undefined;
  try {
    const completion = await client.chat.completions.create(buildBody(model, pages, steering));
    content = completion.choices[0]?.message?.content;
  } catch (error) {
    if (error instanceof OpenAI.APIError) {
      if (error.status === 408 || error instanceof OpenAI.APIConnectionTimeoutError) {
        throw new CodExtractionError("Vision model call timed out", 504);
      }
      throw new CodExtractionError(`Vision model call failed: ${error.message.slice(0, 300)}`, 502);
    }
    if (error instanceof OpenAI.OpenAIError) {
      throw new CodExtractionError(`Vision model call failed: ${error.message.slice(0, 300)}`, 502);
    }
    throw error;
  }

  if (typeof content !== "string" || content.trim().length === 0) {
    throw new CodExtractionError("Model returned invalid JSON", 502);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new CodExtractionError("Model returned invalid JSON", 502);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new CodExtractionError("Model returned invalid JSON", 502);
  }
  return parsed as Record<string, unknown>;
}

function readAmount(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > MAX_TOTAL) {
    throw new CodExtractionError(`Model returned invalid ${label}`, 502);
  }
  return value;
}

/** Validates one model answer without judging whether the three amounts reconcile. */
function parseCandidate(parsed: Record<string, unknown>): ExtractedCod {
  const { documentDate, nikKaryawan, dropPoint } = parsed as {
    documentDate?: unknown;
    nikKaryawan?: unknown;
    dropPoint?: unknown;
  };

  if (
    typeof documentDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(documentDate) ||
    Number.isNaN(Date.parse(documentDate))
  ) {
    throw new CodExtractionError("Model returned invalid documentDate", 502);
  }

  const printedNik = typeof nikKaryawan === "string" ? nikKaryawan.trim() : "";
  if (printedNik.length === 0 || printedNik.length > 50) {
    throw new CodExtractionError("NIK Karyawan could not be read from the PDF", 422);
  }

  const printedDropPoint = typeof dropPoint === "string" ? dropPoint.trim() : "";

  return {
    documentDate,
    nikKaryawan: printedNik,
    dropPoint: printedDropPoint.length > 0 ? printedDropPoint : null,
    totalCase: readAmount(parsed.totalCase, "Jumlah Kasus"),
    paidAmount: readAmount(parsed.paidAmount, "Bayar"),
    remainingAmount: readAmount(parsed.remainingAmount, "Kekurangan Case"),
  };
}

/**
 * Steers a second reading when the checklist amounts do not add up.
 * Scans carry single-digit OCR slips (9 read as 3, 0 as 8), so one re-read of the
 * three checklist cells fixes most mismatches.
 */
function repairSteering(candidate: ExtractedCod): string {
  return [
    "A previous reading of these same pages produced the checklist values below.",
    `Jumlah Kasus = ${candidate.totalCase}, Bayar = ${candidate.paidAmount}, Kekurangan Case = ${candidate.remainingAmount}.`,
    "Bayar plus Kekurangan Case must equal Jumlah Kasus, so at least one of the three was misread.",
    "Re-read those three cells of the Checklist Penanganan table directly from the scan, digit by digit (watch 3/8, 5/6, 0/9), and return the complete corrected JSON.",
    "Never adjust a value just to force the sum to match; copy what is printed.",
  ].join("\n");
}

export async function extractCodValues(pages: Buffer[]): Promise<ExtractedCod> {
  const baseURL = process.env.COD_VISION_BASE_URL?.trim();
  const apiKey = process.env.COD_VISION_API_KEY?.trim();
  const model = process.env.COD_VISION_MODEL?.trim();
  if (!baseURL || !apiKey || !model) {
    throw new CodExtractionError("COD_VISION_BASE_URL, COD_VISION_API_KEY and COD_VISION_MODEL must be set", 503);
  }

  const client = new OpenAI({ apiKey, baseURL, timeout: 120_000, maxRetries: 1 });

  const first = parseCandidate(await callVision(client, model, pages, null));
  const parsed =
    first.paidAmount + first.remainingAmount === first.totalCase
      ? first
      : parseCandidate(await callVision(client, model, pages, repairSteering(first)));

  if (parsed.paidAmount + parsed.remainingAmount !== parsed.totalCase) {
    throw new CodExtractionError(
      `Bayar ${parsed.paidAmount} plus Kekurangan Case ${parsed.remainingAmount} does not equal Jumlah Kasus ${parsed.totalCase}`,
      422,
    );
  }

  return parsed;
}
