/** Digits only: NIK values sometimes carry a leading apostrophe or stray separators. */
export function normalizeNik(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/^['‘’]+/, "")
    .replace(/\D/g, "");
}

export function isValidNik(value: string): boolean {
  return /^\d{16}$/.test(value);
}
