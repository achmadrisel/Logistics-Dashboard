import { normalizePhone } from "./phone";

/** Build a wa.me link from a phone number stored with or without the domestic 0. */
export function whatsappUrl(value: string | null): string | null {
  const digits = normalizePhone(value);
  if (digits === null) return null;
  const international = digits.startsWith("62") ? digits : `62${digits}`;
  if (international.length < 10 || international.length > 15) return null;
  return `https://wa.me/${international}`;
}
