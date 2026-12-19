"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar, Delete, X } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { formatRupiah, formatShortDatePill } from "@/lib/format";

const NUMPAD_KEYS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "000",
  "0",
  "BACK",
] as const;

export function QuickAddDrawer() {
  const {
    isQuickAddOpen,
    closeQuickAdd,
    editingTransaction,
    activeCategories,
    activeMonth,
    todayStr,
    addTransaction,
    updateTransaction,
  } = useExpenseStore();

  const [amountDigits, setAmountDigits] = useState("0");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(
    activeCategories[0]?.id ?? 1
  );
  const [note, setNote] = useState("");
  const [dateStr, setDateStr] = useState(todayStr);
  const [isSaving, setIsSaving] = useState(false);

  // Sync form state whenever drawer opens
  useEffect(() => {
    if (!isQuickAddOpen) return;

    if (editingTransaction) {
      setAmountDigits(String(Math.round(editingTransaction.amount)));
      setSelectedCategoryId(editingTransaction.category_id);
      setNote(editingTransaction.note ?? "");
      setDateStr(editingTransaction.transaction_date);
    } else {
      setAmountDigits("0");
      setSelectedCategoryId(
        activeCategories[1]?.id ?? activeCategories[0]?.id ?? 1
      );
      setNote("");
      const currentMonth = todayStr.slice(0, 7);
      setDateStr(
        activeMonth === currentMonth ? todayStr : `${activeMonth}-01`
      );
    }
  }, [isQuickAddOpen, editingTransaction, activeCategories, activeMonth, todayStr]);

  const handleNumpadPress = useCallback((key: (typeof NUMPAD_KEYS)[number]) => {
    setAmountDigits((prev) => {
      if (key === "BACK") {
        return prev.length <= 1 ? "0" : prev.slice(0, -1);
      }
      if (key === "000") {
        if (prev === "0") return "0";
        const next = prev + "000";
        return next.length > 10 ? prev : next;
      }
      if (prev === "0") {
        return key === "0" ? "0" : key;
      }
      const next = prev + key;
      return next.length > 10 ? prev : next;
    });
  }, []);

  const handleSubmit = useCallback(async () => {
    const numericAmount = parseInt(amountDigits, 10) || 0;
    setIsSaving(true);
    try {
      const payload = {
        category_id: selectedCategoryId,
        amount: numericAmount,
        transaction_date: dateStr,
        note: note.trim() || null,
      };

      const ok = editingTransaction
        ? await updateTransaction(editingTransaction.id, payload)
        : await addTransaction(payload);

      if (ok) {
        closeQuickAdd();
      }
    } finally {
      setIsSaving(false);
    }
  }, [
    amountDigits,
    selectedCategoryId,
    dateStr,
    note,
    editingTransaction,
    updateTransaction,
    addTransaction,
    closeQuickAdd,
  ]);

  // Desktop keyboard shortcut support when note input is not focused
  useEffect(() => {
    if (!isQuickAddOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        return;
      }
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        handleNumpadPress(event.key as (typeof NUMPAD_KEYS)[number]);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleNumpadPress("BACK");
      } else if (event.key === "Enter" && parseInt(amountDigits, 10) > 0) {
        event.preventDefault();
        void handleSubmit();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isQuickAddOpen, handleNumpadPress, handleSubmit, amountDigits]);

  const numericAmount = parseInt(amountDigits, 10) || 0;

  return (
    <Drawer
      open={isQuickAddOpen}
      onOpenChange={(open) => {
        if (!open) closeQuickAdd();
      }}
    >
      <DrawerContent className="px-5 pt-1 space-y-3.5">
        {/* Accessible header with close button */}
        <div className="relative flex items-center justify-center pt-1">
          <DrawerTitle className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            {editingTransaction ? "Edit Pengeluaran" : "Nominal Pengeluaran"}
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            Masukkan nominal pengeluaran menggunakan numpad, pilih kategori,
            catatan, dan tanggal.
          </DrawerDescription>
          <button
            type="button"
            onClick={closeQuickAdd}
            className="absolute right-0 p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer touch-manipulation"
            aria-label="Tutup form"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Big Centered Nominal Display */}
        <div className="text-center py-0.5">
          <div className="text-4xl font-bold tracking-tight tabular-nums">
            {formatRupiah(numericAmount)}
          </div>
        </div>

        {/* Horizontal Scrollable Category Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1">
          {activeCategories.map((cat) => {
            const isSelected = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                style={
                  isSelected
                    ? {
                        backgroundColor: cat.color,
                        borderColor: cat.color,
                        color: "#FFFFFF",
                      }
                    : undefined
                }
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer touch-manipulation ${
                  isSelected
                    ? "shadow-xs scale-[1.02]"
                    : "bg-secondary/70 border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                <CategoryIcon icon={cat.icon} className="w-3.5 h-3.5" />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Note Input (>=16px text-base anti Safari iOS zoom) + Date Pill */}
        <div className="flex items-center gap-2">
          <Input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan singkat... (opsional)"
            maxLength={255}
            className="flex-1 min-w-0 h-11"
          />
          <label className="relative shrink-0 inline-flex h-11 items-center gap-1.5 rounded-xl border border-input bg-secondary/50 px-3 text-xs font-semibold text-foreground cursor-pointer hover:bg-secondary transition-colors touch-manipulation">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="tabular-nums whitespace-nowrap">
              {formatShortDatePill(dateStr, todayStr)}
            </span>
            <input
              type="date"
              value={dateStr}
              onChange={(e) => {
                if (e.target.value) setDateStr(e.target.value);
              }}
              className="absolute inset-0 opacity-0 cursor-pointer"
              aria-label="Pilih tanggal"
            />
          </label>
        </div>

        {/* Custom 3x4 Numpad */}
        <div className="grid grid-cols-3 gap-2 select-none">
          {NUMPAD_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleNumpadPress(key)}
              className="h-12 rounded-2xl bg-secondary/80 hover:bg-secondary active:scale-95 active:bg-zinc-300/70 dark:active:bg-zinc-700 text-lg font-semibold text-foreground tabular-nums flex items-center justify-center transition-all cursor-pointer touch-manipulation"
              aria-label={key === "BACK" ? "Hapus digit" : key}
            >
              {key === "BACK" ? <Delete className="w-5 h-5" /> : key}
            </button>
          ))}
        </div>

        {/* Submit Button */}
        <Button
          type="button"
          size="lg"
          onClick={() => void handleSubmit()}
          disabled={isSaving || numericAmount <= 0}
          className="w-full"
        >
          {isSaving
            ? "Menyimpan..."
            : editingTransaction
            ? "Simpan Perubahan"
            : "Simpan Transaksi"}
        </Button>
      </DrawerContent>
    </Drawer>
  );
}
