export const NETWORK_MESSAGE = "Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.";

export async function readJson(
  response: Response,
): Promise<(Record<string, unknown> & { error?: unknown }) | null> {
  return (await response.json().catch(() => null)) as
    | (Record<string, unknown> & { error?: unknown })
    | null;
}

export function errorMessage(body: { error?: unknown } | null, status: number, fallback: string): string {
  if (typeof body?.error === "string") return body.error;
  return `${fallback} (HTTP ${status}).`;
}
