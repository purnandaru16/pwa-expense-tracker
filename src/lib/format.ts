import { APP_TIMEZONE, DAY_NAMES, MONTH_NAMES } from "@/lib/constants";
import type { Locale } from "@/lib/i18n";

const MONTH_NAMES_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const DAY_NAMES_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

function getMonthNames(locale: Locale) {
  return locale === "en" ? MONTH_NAMES_EN : MONTH_NAMES;
}

function getDayNames(locale: Locale) {
  return locale === "en" ? DAY_NAMES_EN : DAY_NAMES;
}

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

export function formatMonthLabel(
  yearMonth: string,
  locale: Locale = "id"
): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const months = getMonthNames(locale);
  const name = months[(m || 1) - 1] ?? months[0];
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

export function formatDateGroupHeader(
  dateStr: string,
  todayStr: string,
  locale: Locale = "id"
): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const months = getMonthNames(locale);
  const days = getDayNames(locale);
  const shortMonth = (months[(m || 1) - 1] ?? "").slice(0, 3);

  if (dateStr === todayStr) {
    return `${locale === "en" ? "Today" : "Hari Ini"}, ${d} ${shortMonth}`;
  }
  if (dateStr === shiftDate(todayStr, -1)) {
    return `${locale === "en" ? "Yesterday" : "Kemarin"}, ${d} ${shortMonth}`;
  }

  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayName = days[dt.getUTCDay()] ?? "";
  return `${dayName}, ${d} ${shortMonth}`;
}

export function formatFullDate(
  dateStr: string,
  locale: Locale = "id"
): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const months = getMonthNames(locale);
  const days = getDayNames(locale);
  const dayName = days[dt.getUTCDay()] ?? "";
  const shortMonth = (months[(m || 1) - 1] ?? "").slice(0, 3);
  return `${dayName}, ${d} ${shortMonth} ${y}`;
}

export function formatFullIndonesianDate(dateStr: string): string {
  return formatFullDate(dateStr, "id");
}

export function formatShortDatePill(
  dateStr: string,
  todayStr: string,
  locale: Locale = "id"
): string {
  if (dateStr === todayStr) return locale === "en" ? "Today" : "Hari Ini";
  if (dateStr === shiftDate(todayStr, -1)) {
    return locale === "en" ? "Yesterday" : "Kemarin";
  }
  const [, m, d] = dateStr.split("-").map(Number);
  const months = getMonthNames(locale);
  const shortMonth = (months[(m || 1) - 1] ?? "").slice(0, 3);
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
