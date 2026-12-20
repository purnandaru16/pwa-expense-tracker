"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownLeft,
  Calendar,
  Delete,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { useI18n } from "@/components/LanguageProvider";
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
import {
  formatDateGroupHeader,
  formatRupiah,
  formatShortDatePill,
} from "@/lib/format";
import type { Income } from "@/lib/types";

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

interface IncomeDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function IncomeDrawer({ open, onOpenChange }: IncomeDrawerProps) {
  const {
    incomes,
    activeMonth,
    todayStr,
    addIncome,
    updateIncome,
    deleteIncome,
  } = useExpenseStore();
  const { locale, t } = useI18n();

  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [amountDigits, setAmountDigits] = useState("0");
  const [source, setSource] = useState("");
  const [note, setNote] = useState("");
  const [dateStr, setDateStr] = useState(todayStr);
  const [isSaving, setIsSaving] = useState(false);
  const [isTextFocused, setIsTextFocused] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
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

  const resetForm = useCallback(() => {
    setEditingIncome(null);
    setAmountDigits("0");
    setSource("");
    setNote("");
    const currentMonth = todayStr.slice(0, 7);
    setDateStr(activeMonth === currentMonth ? todayStr : `${activeMonth}-01`);
  }, [activeMonth, todayStr]);

  useEffect(() => {
    if (!open) {
      if (blurTimeoutRef.current !== null) {
        window.clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
      setIsTextFocused(false);
      return;
    }
    resetForm();
  }, [open, resetForm]);

  const monthIncomes = useMemo(
    () =>
      incomes
        .filter((inc) => inc.income_date.startsWith(activeMonth))
        .sort(
          (a, b) =>
            b.income_date.localeCompare(a.income_date) || b.id - a.id
        ),
    [incomes, activeMonth]
  );

  const handleNumpadPress = (key: (typeof NUMPAD_KEYS)[number]) => {
    setAmountDigits((prev) => {
      if (key === "BACK") return prev.length <= 1 ? "0" : prev.slice(0, -1);
      if (key === "000") {
        if (prev === "0") return "0";
        const next = prev + "000";
        return next.length > 12 ? prev : next;
      }
      if (prev === "0") return key === "0" ? "0" : key;
      const next = prev + key;
      return next.length > 12 ? prev : next;
    });
  };

  const handleEditSelect = (inc: Income) => {
    setEditingIncome(inc);
    setAmountDigits(String(Math.round(inc.amount)));
    setSource(inc.source);
    setNote(inc.note ?? "");
    setDateStr(inc.income_date);
  };

  const handleSave = async () => {
    const numericAmount = parseInt(amountDigits, 10) || 0;
    setIsSaving(true);
    try {
      const payload = {
        amount: numericAmount,
        income_date: dateStr,
        source: source.trim(),
        note: note.trim() || null,
      };
      const ok = editingIncome
        ? await updateIncome(editingIncome.id, payload)
        : await addIncome(payload);
      if (ok) {
        resetForm();
        onOpenChange(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await deleteIncome(id);
    if (ok && editingIncome?.id === id) {
      resetForm();
    }
  };

  const handleFocus = () => {
    if (blurTimeoutRef.current !== null) {
      window.clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    setIsTextFocused(true);
  };

  const handleBlur = () => {
    if (blurTimeoutRef.current !== null) {
      window.clearTimeout(blurTimeoutRef.current);
    }
    blurTimeoutRef.current = window.setTimeout(() => {
      setIsTextFocused(false);
      blurTimeoutRef.current = null;
    }, 180);
  };

  const numericAmount = parseInt(amountDigits, 10) || 0;
  const collapseNumpad = isTextFocused && isTouchDevice;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="pt-1">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between px-5 pt-2 pb-3">
          <div>
            <DrawerTitle className="text-sm font-bold text-left">
              {t.pockets.incomeDrawerTitle}
            </DrawerTitle>
            <DrawerDescription className="text-left mt-0.5">
              {t.pockets.incomeDrawerDesc}
            </DrawerDescription>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground cursor-pointer touch-manipulation"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-4 space-y-4">
          {/* Amount Display */}
          <div className="text-center py-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              {t.pockets.incomeAmountLabel}
            </p>
            <div className="text-3xl font-bold tracking-tight tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {formatRupiah(numericAmount)}
            </div>
          </div>

          {/* Source & Date */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Input
                type="text"
                data-vaul-no-drag
                enterKeyHint="done"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
                placeholder={t.pockets.incomeSourcePlaceholder}
                maxLength={100}
                className="flex-1 min-w-0 h-11"
              />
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
            </div>

            <Input
              type="text"
              data-vaul-no-drag
              enterKeyHint="done"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
              }}
              placeholder={t.pockets.incomeNotePlaceholder}
              maxLength={255}
              className="h-10"
            />
          </div>

          {/* Compact Numpad (collapsed when typing on mobile) */}
          {!collapseNumpad && (
            <div className="grid grid-cols-3 gap-1.5 select-none">
              {NUMPAD_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleNumpadPress(key)}
                  className="h-11 rounded-xl bg-secondary/80 hover:bg-secondary active:scale-95 text-base font-semibold text-foreground tabular-nums flex items-center justify-center transition-all cursor-pointer touch-manipulation"
                  aria-label={
                    key === "BACK" ? t.quickAdd.deleteDigitAria : key
                  }
                >
                  {key === "BACK" ? <Delete className="w-4 h-4" /> : key}
                </button>
              ))}
            </div>
          )}

          {/* Monthly Income List */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between px-0.5">
              <p className="text-xs font-semibold text-muted-foreground">
                {t.pockets.incomeListTitle}
              </p>
              {editingIncome && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[11px] font-semibold underline underline-offset-2 cursor-pointer"
                >
                  {t.pockets.incomeNewBtn}
                </button>
              )}
            </div>

            {monthIncomes.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4 rounded-xl border border-dashed border-border">
                {t.pockets.incomeEmpty}
              </p>
            ) : (
              <Card className="overflow-hidden">
                {monthIncomes.map((inc, idx) => (
                  <div key={inc.id}>
                    {idx > 0 && <Separator className="opacity-60" />}
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <ArrowDownLeft className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">
                            {inc.source}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {formatDateGroupHeader(
                              inc.income_date,
                              todayStr,
                              locale
                            )}
                            {inc.note ? ` • ${inc.note}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mr-1">
                          {formatRupiah(inc.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleEditSelect(inc)}
                          className="p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer touch-manipulation"
                          aria-label={t.common.edit}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(inc.id)}
                          className="p-1.5 rounded-full text-muted-foreground hover:text-red-500 hover:bg-red-500/10 cursor-pointer touch-manipulation"
                          aria-label={t.common.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </Card>
            )}
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 px-5 pt-3 border-t border-border/60">
          <Button
            type="button"
            size="lg"
            onClick={() => void handleSave()}
            disabled={isSaving || numericAmount <= 0 || !source.trim()}
            className="w-full"
          >
            {isSaving
              ? t.common.saving
              : editingIncome
              ? t.pockets.incomeUpdateBtn
              : t.pockets.incomeSaveBtn}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
