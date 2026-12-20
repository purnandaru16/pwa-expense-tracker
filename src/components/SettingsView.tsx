"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  Info,
  LogIn,
  LogOut,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { InstallPwaCard } from "@/components/InstallPwaCard";
import { PushToggle } from "@/components/PushToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  APP_VERSION,
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
} from "@/lib/constants";
import { hexToRgba } from "@/lib/format";
import type { Category } from "@/lib/types";

export function SettingsView() {
  const { resolvedTheme, setTheme } = useTheme();
  const {
    mode,
    userEmail,
    activeCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    resetDemoData,
  } = useExpenseStore();

  const [mounted, setMounted] = useState(false);
  const [catDrawerOpen, setCatDrawerOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState("");
  const [catIcon, setCatIcon] = useState<string>(CATEGORY_ICON_OPTIONS[0]);
  const [catColor, setCatColor] = useState<string>(CATEGORY_COLOR_OPTIONS[0]);
  const [isSavingCat, setIsSavingCat] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  const openAddCategory = () => {
    setEditingCat(null);
    setCatName("");
    setCatIcon("heart-pulse");
    setCatColor("#10B981");
    setCatDrawerOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatIcon(cat.icon);
    setCatColor(cat.color);
    setCatDrawerOpen(true);
  };

  const handleSaveCategory = async () => {
    setIsSavingCat(true);
    try {
      const ok = editingCat
        ? await updateCategory(editingCat.id, {
            name: catName,
            icon: catIcon,
            color: catColor,
          })
        : await createCategory({
            name: catName,
            icon: catIcon,
            color: catColor,
          });
      if (ok) {
        setCatDrawerOpen(false);
      }
    } finally {
      setIsSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    const ok = await deleteCategory(cat.id);
    if (ok) {
      setCatDrawerOpen(false);
    }
  };

  const canModifyCategory = (cat: Category) =>
    mode === "demo" || cat.user_id !== null;

  return (
    <div className="px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-36 space-y-5">
      <header className="pt-2">
        <h1 className="text-lg font-bold tracking-tight">Pengaturan</h1>
      </header>

      {/* Install PWA (otomatis adaptif iOS & Android) */}
      <InstallPwaCard />

      {/* Smart Reminder Web Push */}
      <PushToggle />

      {/* Kelola Kategori */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-semibold text-muted-foreground">
            Kelola Kategori
          </p>
          <button
            type="button"
            onClick={openAddCategory}
            className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:opacity-75 cursor-pointer touch-manipulation"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah
          </button>
        </div>

        <Card className="overflow-hidden">
          {activeCategories.map((cat, idx) => {
            const editable = canModifyCategory(cat);
            return (
              <div key={cat.id}>
                {idx > 0 && <Separator className="opacity-60" />}
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: hexToRgba(cat.color, 0.14),
                        color: cat.color,
                      }}
                    >
                      <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-medium truncate">
                      {cat.name}
                    </span>
                  </div>

                  {editable ? (
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      className="p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer touch-manipulation"
                      aria-label={`Edit kategori ${cat.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <Badge variant="outline" className="text-[10px]">
                      Default
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      </section>

      {/* Tampilan & Akun */}
      <section className="space-y-2.5">
        <p className="text-xs font-semibold px-1 text-muted-foreground">
          Tampilan & Akun
        </p>
        <Card className="overflow-hidden">
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {isDark ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
              <span className="text-sm font-medium">Mode Gelap</span>
            </div>
            <Switch
              checked={isDark}
              onCheckedChange={(checked) =>
                setTheme(checked ? "dark" : "light")
              }
              aria-label="Toggle Mode Gelap"
            />
          </div>

          <Separator className="opacity-60" />

          {mode === "supabase" ? (
            <>
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Akun Terhubung</p>
                  <p className="text-sm font-medium truncate">
                    {userEmail ?? "Pengguna Supabase"}
                  </p>
                </div>
                <Badge variant="emerald">Cloud</Badge>
              </div>
              <Separator className="opacity-60" />
              <form action={signOut}>
                <button
                  type="submit"
                  className="w-full p-4 flex items-center justify-between text-left text-red-600 dark:text-red-400 hover:bg-secondary/50 transition-colors cursor-pointer touch-manipulation"
                >
                  <div className="flex items-center gap-2.5">
                    <LogOut className="w-4 h-4" />
                    <span className="text-sm font-medium">Keluar Akun</span>
                  </div>
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    Penyimpanan Saat Ini
                  </p>
                  <p className="text-sm font-medium">Local Storage (Demo)</p>
                </div>
                <Badge variant="outline">Offline</Badge>
              </div>
              <Separator className="opacity-60" />
              <Link
                href="/login"
                className="w-full p-4 flex items-center justify-between text-left hover:bg-secondary/50 transition-colors touch-manipulation"
              >
                <div className="flex items-center gap-2.5">
                  <LogIn className="w-4 h-4" />
                  <span className="text-sm font-medium">
                    Halaman Login Supabase
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground">Buka</span>
              </Link>
              <Separator className="opacity-60" />
              <button
                type="button"
                onClick={resetDemoData}
                className="w-full p-4 flex items-center justify-between text-left text-red-600 dark:text-red-400 hover:bg-secondary/50 transition-colors cursor-pointer touch-manipulation"
              >
                <div className="flex items-center gap-2.5">
                  <RotateCcw className="w-4 h-4" />
                  <span className="text-sm font-medium">Reset Data Demo</span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  Kembalikan awal
                </span>
              </button>
            </>
          )}
        </Card>
      </section>

      {/* Panduan PWA & Notifikasi (iOS & Android) */}
      <div className="rounded-2xl p-4 border border-border bg-secondary/50 space-y-2.5">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-muted-foreground shrink-0" />
          <p className="text-xs font-semibold">Panduan PWA & Notifikasi</p>
        </div>
        <ul className="text-[11px] text-muted-foreground space-y-1.5 list-disc pl-5 leading-relaxed">
          <li>
            <strong className="text-foreground">Android (Chrome):</strong>{" "}
            ketuk tombol <strong className="text-foreground">Install Aplikasi</strong> di atas atau menu{" "}
            <strong className="text-foreground">⋮ → Install app</strong>. Tekan lama ikon aplikasi untuk pintasan{" "}
            <strong className="text-foreground">Catat</strong> &{" "}
            <strong className="text-foreground">Laporan</strong>.
          </li>
          <li>
            <strong className="text-foreground">iPhone (Safari iOS 16.4+):</strong>{" "}
            pilih{" "}
            <strong className="text-foreground">
              Share → Add to Home Screen
            </strong>
            , lalu buka dari ikon Home Screen (mode{" "}
            <code className="text-[10px] bg-secondary px-1 py-0.5 rounded">
              standalone
            </code>
            ).
          </li>
          <li>
            Aktifkan toggle <strong className="text-foreground">Smart Reminder Harian</strong> di atas agar izin notifikasi perangkat muncul.
          </li>
        </ul>
      </div>

      {/* Version Indicator */}
      <p className="text-center text-[11px] text-muted-foreground tabular-nums pt-1">
        CatatUang v{APP_VERSION}
      </p>

      {/* Category Add / Edit Drawer */}
      <Drawer open={catDrawerOpen} onOpenChange={setCatDrawerOpen}>
        <DrawerContent className="pt-1">
          {/* Pinned Header */}
          <div className="shrink-0 flex items-center justify-between px-5 pt-2 pb-3">
            <div>
              <DrawerTitle className="text-sm font-bold text-left">
                {editingCat ? "Edit Kategori" : "Tambah Kategori"}
              </DrawerTitle>
              <DrawerDescription className="text-left mt-0.5">
                Pilih nama, ikon, dan warna aksen kategori.
              </DrawerDescription>
            </div>
            <button
              type="button"
              onClick={() => setCatDrawerOpen(false)}
              className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground cursor-pointer touch-manipulation"
              aria-label="Tutup form kategori"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-1 pb-4 space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground">
                Nama Kategori
              </label>
              <Input
                type="text"
                data-vaul-no-drag
                enterKeyHint="done"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Misal: Kesehatan, Hiburan..."
                maxLength={50}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground">
                Ikon
              </label>
              <div className="grid grid-cols-7 gap-2">
                {CATEGORY_ICON_OPTIONS.map((iconKey) => {
                  const active = catIcon === iconKey;
                  return (
                    <button
                      key={iconKey}
                      type="button"
                      onClick={() => setCatIcon(iconKey)}
                      className={`h-10 rounded-xl flex items-center justify-center border transition-all cursor-pointer touch-manipulation ${
                        active
                          ? "border-transparent text-white shadow-xs"
                          : "bg-secondary/60 border-border text-muted-foreground hover:text-foreground"
                      }`}
                      style={active ? { backgroundColor: catColor } : undefined}
                      aria-label={`Pilih ikon ${iconKey}`}
                    >
                      <CategoryIcon icon={iconKey} className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground">
                Warna
              </label>
              <div className="flex flex-wrap gap-2.5">
                {CATEGORY_COLOR_OPTIONS.map((hex) => {
                  const active = catColor === hex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCatColor(hex)}
                      style={{ backgroundColor: hex }}
                      className={`w-8 h-8 rounded-full transition-transform cursor-pointer touch-manipulation ${
                        active
                          ? "ring-2 ring-offset-2 ring-foreground scale-110 ring-offset-card"
                          : "opacity-80 hover:opacity-100"
                      }`}
                      aria-label={`Pilih warna ${hex}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pinned Footer */}
          <div className="shrink-0 px-5 pt-3 border-t border-border/60 space-y-2">
            <Button
              type="button"
              size="lg"
              onClick={() => void handleSaveCategory()}
              disabled={isSavingCat || !catName.trim()}
              className="w-full"
            >
              {isSavingCat ? "Menyimpan..." : "Simpan Kategori"}
            </Button>

            {editingCat && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => void handleDeleteCategory(editingCat)}
                className="w-full"
              >
                <Trash2 className="w-4 h-4" />
                Hapus Kategori
              </Button>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
