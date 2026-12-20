import packageJson from "../../package.json";
import type { Category } from "@/lib/types";

export const APP_TIMEZONE = "Asia/Jakarta";
export const APP_NAME = "CatatUang";
export const APP_VERSION = packageJson.version;

export const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const DAY_NAMES = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 1,
    user_id: null,
    name: "Makan & Minum",
    icon: "utensils",
    color: "#F97316",
    is_active: true,
  },
  {
    id: 2,
    user_id: null,
    name: "Kopi & Jajan",
    icon: "coffee",
    color: "#8B5CF6",
    is_active: true,
  },
  {
    id: 3,
    user_id: null,
    name: "Transportasi",
    icon: "car",
    color: "#3B82F6",
    is_active: true,
  },
  {
    id: 4,
    user_id: null,
    name: "Belanja Harian",
    icon: "shopping-bag",
    color: "#EC4899",
    is_active: true,
  },
  {
    id: 5,
    user_id: null,
    name: "Tagihan & Rutin",
    icon: "receipt",
    color: "#14B8A6",
    is_active: true,
  },
  {
    id: 6,
    user_id: null,
    name: "Lainnya",
    icon: "package",
    color: "#71717A",
    is_active: true,
  },
];

export const CATEGORY_ICON_OPTIONS = [
  "utensils",
  "coffee",
  "car",
  "shopping-bag",
  "receipt",
  "package",
  "heart-pulse",
  "zap",
  "home",
  "sparkles",
  "tag",
  "gift",
  "gamepad-2",
  "book-open",
] as const;

export const POCKET_ICON_OPTIONS = [
  "wallet",
  "home",
  "baby",
  "utensils",
  "piggy-bank",
  "shield-check",
  "shopping-bag",
  "car",
  "briefcase",
  "plane",
  "heart-pulse",
  "gift",
  "gamepad-2",
  "sparkles",
] as const;

export const CATEGORY_COLOR_OPTIONS = [
  "#F97316", // Orange
  "#8B5CF6", // Violet
  "#3B82F6", // Blue
  "#EC4899", // Pink
  "#14B8A6", // Teal
  "#71717A", // Zinc
  "#EF4444", // Red
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#6366F1", // Indigo
] as const;

export const REMINDER_TIME_OPTIONS = [
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
] as const;
