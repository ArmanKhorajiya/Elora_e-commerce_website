const TIME_ZONE = "Asia/Kolkata";

function parseDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

export function formatISTDate(
  value: string | Date,
  options: Intl.DateTimeFormatOptions = {},
): string {
  const date = parseDate(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
    timeZone: TIME_ZONE,
  }).format(date);
}

export function formatISTDateTime(
  value: string | Date,
  options: Intl.DateTimeFormatOptions = {},
): string {
  const date = parseDate(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    ...options,
    timeZone: TIME_ZONE,
  }).format(date);
}
