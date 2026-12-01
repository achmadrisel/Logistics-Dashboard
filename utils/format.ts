const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function formatDate(value: string | null): string | null {
  if (value === null) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;

  const month = Number(match[2]) - 1;
  const label = MONTHS[month];
  if (label === undefined) return value;

  return `${Number(match[3])} ${label} ${match[1]}`;
}

export function formatTimestamp(value: string): string {
  return `${value.slice(0, 16).replace("T", " ")} UTC`;
}

export function formatRupiah(value: string | number | null): string | null {
  if (value === null) return null;
  const amount = typeof value === "number" ? value : Number(value.trim() === "" ? NaN : value);
  if (!Number.isFinite(amount)) return String(value);
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
}

export function formatPercent(value: number): string {
  return `${(Number.isFinite(value) ? value : 0).toFixed(2)}%`;
}
