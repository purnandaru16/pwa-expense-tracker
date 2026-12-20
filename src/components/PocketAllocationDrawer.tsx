"use client";

import { useEffect, useState } from "react";
import { Delete, X } from "lucide-react";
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
import { formatMonthLabel, formatRupiah, hexToRgba } from "@/lib/format";
import type { BudgetPocket } from "@/lib/types";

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

interface PocketAllocationDrawerProps {
  pocket: BudgetPocket | null;
  currentAllocation: number;
  unassignedAmount: number;
  month: string;
  onClose: () => void;
}

export function PocketAllocationDrawer({
  pocket,
  currentAllocation,
  unassignedAmount,
  month,
  onClose,
}: PocketAllocationDrawerProps) {
  const { setPocketAllocation } = useExpenseStore();
  const { locale, t } = useI18n();

  const [amountDigits, setAmountDigits] = useState("0");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!pocket) return;
    setAmountDigits(String(Math.max(0, Math.round(currentAllocation))));
  }, [pocket, currentAllocation]);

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

  const numericAmount = parseInt(amountDigits, 10) || 0;
  // Available unassigned pool INCLUDING what is currently allocated to this pocket
  const maxAssignableFromIncome = Math.max(
    0,
    unassignedAmount + currentAllocation
  );
  const liveUnassigned = unassignedAmount + currentAllocation - numericAmount;

  const handleSave = async () => {
    if (!pocket) return;
    setIsSaving(true);
    try {
      const ok = await setPocketAllocation(pocket.id, month, numericAmount);
      if (ok) onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Drawer
      open={Boolean(pocket)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent className="pt-1">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between px-5 pt-2 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {pocket && (
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: hexToRgba(pocket.color, 0.14),
                  color: pocket.color,
                }}
              >
                <CategoryIcon icon={pocket.icon} className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <DrawerTitle className="text-sm font-bold text-left truncate">
                {t.pockets.allocDrawerTitle} • {pocket?.name ?? ""}
              </DrawerTitle>
              <DrawerDescription className="text-left mt-0.5">
                {t.pockets.allocDrawerDesc(formatMonthLabel(month, locale))}
              </DrawerDescription>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground cursor-pointer touch-manipulation"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-3 space-y-3.5">
          {/* Amount Display */}
          <div className="text-center py-1 space-y-2">
            <div className="text-4xl font-bold tracking-tight tabular-nums">
              {formatRupiah(numericAmount)}
            </div>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full tabular-nums ${
                  liveUnassigned < 0
                    ? "bg-red-500/10 text-red-600 dark:text-red-400"
                    : "bg-secondary text-muted-foreground"
                }`}
              >
                {t.pockets.allocRemainingHint(formatRupiah(liveUnassigned))}
              </span>
              {maxAssignableFromIncome > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setAmountDigits(String(Math.round(maxAssignableFromIncome)))
                  }
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-pointer touch-manipulation"
                >
                  {t.pockets.fillRemainingBtn}
                </button>
              )}
              {numericAmount > 0 && (
                <button
                  type="button"
                  onClick={() => setAmountDigits("0")}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-border text-muted-foreground hover:text-foreground cursor-pointer touch-manipulation"
                >
                  {t.pockets.clearZeroBtn}
                </button>
              )}
            </div>
          </div>

          {/* Custom 3x4 Numpad */}
          <div className="grid grid-cols-3 gap-2 select-none">
            {NUMPAD_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleNumpadPress(key)}
                className="h-12 rounded-2xl bg-secondary/80 hover:bg-secondary active:scale-95 text-lg font-semibold text-foreground tabular-nums flex items-center justify-center transition-all cursor-pointer touch-manipulation"
                aria-label={key === "BACK" ? t.quickAdd.deleteDigitAria : key}
              >
                {key === "BACK" ? <Delete className="w-5 h-5" /> : key}
              </button>
            ))}
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 px-5 pt-2.5 border-t border-border/60">
          <Button
            type="button"
            size="lg"
            onClick={() => void handleSave()}
            disabled={isSaving}
            className="w-full"
          >
            {isSaving ? t.common.saving : t.pockets.allocSaveBtn}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
