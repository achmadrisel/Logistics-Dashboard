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
