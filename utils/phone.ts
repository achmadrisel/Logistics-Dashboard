/** Digits only, without the leading domestic 0 (`0812…` → `812…`). */
export function normalizePhone(value: string | null): string | null {
  if (value === null) return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length === 0) return null;
  const local = digits.startsWith("0") ? digits.slice(1) : digits;
  return local.length === 0 ? null : local;
}
