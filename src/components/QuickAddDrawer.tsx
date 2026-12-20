"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Calendar, Delete, X } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { useI18n } from "@/components/LanguageProvider";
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
    defaultQuickAddPocketId,
    activeCategories,
    activePockets,
    activeMonth,
    todayStr,
    addTransaction,
    updateTransaction,
  } = useExpenseStore();
  const { locale, t, getCategoryName } = useI18n();

  const [amountDigits, setAmountDigits] = useState("0");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(
    activeCategories[0]?.id ?? 1
  );
  const [selectedPocketId, setSelectedPocketId] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [dateStr, setDateStr] = useState(todayStr);
  const [isSaving, setIsSaving] = useState(false);
  const [isNoteFocused, setIsNoteFocused] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const noteInputRef = useRef<HTMLInputElement>(null);
  const blurTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const checkTouch = () => {
      const coarse =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(pointer: coarse)").matches;
      setIsTouchDevice(coarse || window.innerWidth < 640);
    };
    checkTouch();
    window.addEventListener("resize", checkTouch);
    return () => {
      window.removeEventListener("resize", checkTouch);
      if (blurTimeoutRef.current !== null) {
        window.clearTimeout(blurTimeoutRef.current);
      }
    };
  }, []);

  // Sync form state whenever drawer opens
  useEffect(() => {
    if (!isQuickAddOpen) {
      if (blurTimeoutRef.current !== null) {
        window.clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
      setIsNoteFocused(false);
      return;
    }

    if (editingTransaction) {
      setAmountDigits(String(Math.round(editingTransaction.amount)));
      setSelectedCategoryId(editingTransaction.category_id);
      setSelectedPocketId(editingTransaction.pocket_id);
      setNote(editingTransaction.note ?? "");
      setDateStr(editingTransaction.transaction_date);
    } else {
      setAmountDigits("0");
      setSelectedCategoryId(
        activeCategories[1]?.id ?? activeCategories[0]?.id ?? 1
      );
      setSelectedPocketId(defaultQuickAddPocketId ?? null);
      setNote("");
      const currentMonth = todayStr.slice(0, 7);
      setDateStr(
        activeMonth === currentMonth ? todayStr : `${activeMonth}-01`
      );
    }
  }, [
    isQuickAddOpen,
    editingTransaction,
    defaultQuickAddPocketId,
    activeCategories,
    activeMonth,
    todayStr,
  ]);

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
        pocket_id: selectedPocketId,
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
    selectedPocketId,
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
  const collapseNumpadForKeyboard = isNoteFocused && isTouchDevice;

  return (
    <Drawer
      open={isQuickAddOpen}
      onOpenChange={(open) => {
        if (!open) closeQuickAdd();
      }}
    >
      <DrawerContent className="pt-1">
        {/* Pinned header with close button */}
        <div className="shrink-0 relative flex items-center justify-center px-5 pt-1 pb-2">
          <DrawerTitle className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            {editingTransaction
              ? t.quickAdd.editTitle
              : t.quickAdd.createTitle}
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            {t.quickAdd.srDescription}
          </DrawerDescription>
          <button
            type="button"
            onClick={closeQuickAdd}
            className="absolute right-5 p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer touch-manipulation"
            aria-label={t.quickAdd.closeAria}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 space-y-3.5 pb-3">
          {/* Big Centered Nominal Display */}
          <div className="text-center py-0.5">
            <div className="text-4xl font-bold tracking-tight tabular-nums">
              {formatRupiah(numericAmount)}
            </div>
          </div>

          {/* Horizontal Scrollable Category Pills */}
          <div
            data-vaul-no-drag
            className="flex gap-2 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1 touch-pan-x"
          >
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
                  <span>{getCategoryName(cat)}</span>
                </button>
              );
            })}
          </div>

          {/* Optional Pocket Selector Row (shown only when user has pockets) */}
          {activePockets.length > 0 && (
            <div
              data-vaul-no-drag
              className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 touch-pan-x"
            >
              <button
                type="button"
                onClick={() => setSelectedPocketId(null)}
                className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
                  selectedPocketId === null
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {t.quickAdd.noPocket}
              </button>
              {activePockets.map((pocket) => {
                const isSelected = selectedPocketId === pocket.id;
                return (
                  <button
                    key={pocket.id}
                    type="button"
                    onClick={() => setSelectedPocketId(pocket.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: isSelected
                          ? "currentColor"
                          : pocket.color,
                      }}
                    />
                    <span>{pocket.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Note Input (>=16px text-base anti Safari iOS zoom) + Date Pill */}
          <div className="flex items-center gap-2">
            <Input
              ref={noteInputRef}
              type="text"
              data-vaul-no-drag
              enterKeyHint="done"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onFocus={() => {
                if (blurTimeoutRef.current !== null) {
                  window.clearTimeout(blurTimeoutRef.current);
                  blurTimeoutRef.current = null;
                }
                setIsNoteFocused(true);
              }}
              onBlur={() => {
                if (blurTimeoutRef.current !== null) {
                  window.clearTimeout(blurTimeoutRef.current);
                }
                blurTimeoutRef.current = window.setTimeout(() => {
                  setIsNoteFocused(false);
                  blurTimeoutRef.current = null;
                }, 180);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  noteInputRef.current?.blur();
                }
              }}
              placeholder={t.quickAdd.notePlaceholder}
              maxLength={255}
              className="flex-1 min-w-0 h-11"
            />
            {isNoteFocused ? (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  noteInputRef.current?.blur();
                }}
                className="shrink-0 h-11 px-3.5 rounded-xl bg-secondary text-xs font-semibold text-foreground hover:bg-muted transition-colors cursor-pointer touch-manipulation"
              >
                {t.common.done}
              </button>
            ) : (
              <label className="relative shrink-0 inline-flex h-11 items-center gap-1.5 rounded-xl border border-input bg-secondary/50 px-3 text-xs font-semibold text-foreground cursor-pointer hover:bg-secondary transition-colors touch-manipulation">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="tabular-nums whitespace-nowrap">
                  {formatShortDatePill(dateStr, todayStr, locale)}
                </span>
                <input
                  type="date"
                  value={dateStr}
                  onChange={(e) => {
                    if (e.target.value) setDateStr(e.target.value);
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer text-base"
                  aria-label={t.quickAdd.pickDateAria}
                />
              </label>
            )}
          </div>

          {/* Custom 3x4 Numpad — collapsed while typing note on touch devices */}
          {!collapseNumpadForKeyboard && (
            <div className="grid grid-cols-3 gap-2 select-none">
              {NUMPAD_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleNumpadPress(key)}
                  className="h-12 rounded-2xl bg-secondary/80 hover:bg-secondary active:scale-95 active:bg-zinc-300/70 dark:active:bg-zinc-700 text-lg font-semibold text-foreground tabular-nums flex items-center justify-center transition-all cursor-pointer touch-manipulation"
                  aria-label={
                    key === "BACK" ? t.quickAdd.deleteDigitAria : key
                  }
                >
                  {key === "BACK" ? <Delete className="w-5 h-5" /> : key}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Pinned submit footer */}
        <div className="shrink-0 px-5 pt-2.5 border-t border-border/60">
          <Button
            type="button"
            size="lg"
            onClick={() => void handleSubmit()}
            disabled={isSaving || numericAmount <= 0}
            className="w-full"
          >
            {isSaving
              ? t.common.saving
              : editingTransaction
              ? t.quickAdd.saveChanges
              : t.quickAdd.saveExpense}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
