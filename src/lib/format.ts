import { APP_TIMEZONE, DAY_NAMES, MONTH_NAMES } from "@/lib/constants";

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${new Intl.NumberFormat("id-ID").format(safe)}`;
}

export function getTodayDateStr(timeZone: string = APP_TIMEZONE): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthStr(timeZone: string = APP_TIMEZONE): string {
  return getTodayDateStr(timeZone).slice(0, 7);
}

export function shiftDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const ny = dt.getUTCFullYear();
  const nm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const nd = String(dt.getUTCDate()).padStart(2, "0");
  return `${ny}-${nm}-${nd}`;
}

export function formatMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const name = MONTH_NAMES[(m || 1) - 1] ?? MONTH_NAMES[0];
  return `${name} ${y}`;
}

export function shiftMonth(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  const ny = dt.getUTCFullYear();
  const nm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  return `${ny}-${nm}`;
}

export function getDaysInMonth(yearMonth: string): number {
  const [y, m] = yearMonth.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function formatDateGroupHeader(dateStr: string, todayStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const shortMonth = (MONTH_NAMES[(m || 1) - 1] ?? "").slice(0, 3);

  if (dateStr === todayStr) {
    return `Hari Ini, ${d} ${shortMonth}`;
  }
  if (dateStr === shiftDate(todayStr, -1)) {
    return `Kemarin, ${d} ${shortMonth}`;
  }

  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayName = DAY_NAMES[dt.getUTCDay()] ?? "";
  return `${dayName}, ${d} ${shortMonth}`;
}

export function formatFullIndonesianDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayName = DAY_NAMES[dt.getUTCDay()] ?? "";
  const shortMonth = (MONTH_NAMES[(m || 1) - 1] ?? "").slice(0, 3);
  return `${dayName}, ${d} ${shortMonth} ${y}`;
}

export function formatShortDatePill(dateStr: string, todayStr: string): string {
  if (dateStr === todayStr) return "Hari Ini";
  if (dateStr === shiftDate(todayStr, -1)) return "Kemarin";
  const [, m, d] = dateStr.split("-").map(Number);
  const shortMonth = (MONTH_NAMES[(m || 1) - 1] ?? "").slice(0, 3);
  return `${d} ${shortMonth}`;
}

export function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace("#", "").trim();
  if (cleaned.length !== 6) {
    return `rgba(113, 113, 122, ${alpha})`;
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) {
    return `rgba(113, 113, 122, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function isValidDateStr(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function isValidMonthStr(value: string): boolean {
  return /^\d{4}-\d{2}$/.test(value);
}
