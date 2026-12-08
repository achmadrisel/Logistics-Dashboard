/** Sheet `Kode DP` values are plain strings; numbers are stringified as printed. */
export function normalizeDropPointCode(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return code === "" ? null : code;
}
