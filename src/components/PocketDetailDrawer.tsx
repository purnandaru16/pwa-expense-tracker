"use client";

import { useMemo } from "react";
import { Pencil, Plus, SlidersHorizontal, X } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { useI18n } from "@/components/LanguageProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Separator } from "@/components/ui/separator";
import {
  formatDateGroupHeader,
  formatMonthLabel,
  formatRupiah,
  hexToRgba,
} from "@/lib/format";
import type {
  BudgetPocket,
  PocketMonthlySummary,
  Transaction,
} from "@/lib/types";

interface PocketDetailDrawerProps {
  summary: PocketMonthlySummary | null;
  month: string;
  onClose: () => void;
  onEditPocket: (pocket: BudgetPocket) => void;
  onAllocatePocket: (summary: PocketMonthlySummary) => void;
  onSelectTransaction: (tx: Transaction) => void;
}

export function PocketDetailDrawer({
  summary,
  month,
  onClose,
  onEditPocket,
  onAllocatePocket,
  onSelectTransaction,
}: PocketDetailDrawerProps) {
  const { transactions, todayStr, getCategoryById, openQuickAdd } =
    useExpenseStore();
  const { locale, t, getCategoryName } = useI18n();

  const groupedTxs = useMemo(() => {
    if (!summary) return [];
    const filtered = transactions
      .filter(
        (tx) =>
          tx.transaction_date.startsWith(month) &&
          tx.pocket_id === summary.pocket.id
      )
      .sort(
        (a, b) =>
          b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
      );

    const map = new Map<
      string,
      { date: string; subtotal: number; items: Transaction[] }
    >();
    for (const tx of filtered) {
      const existing = map.get(tx.transaction_date);
      if (existing) {
        existing.items.push(tx);
        existing.subtotal += tx.amount;
      } else {
        map.set(tx.transaction_date, {
          date: tx.transaction_date,
          subtotal: tx.amount,
          items: [tx],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [summary, transactions, month]);

  const isOver = Boolean(summary && summary.remaining < 0);
  const progressWidth = summary
    ? Math.min(Math.max(summary.percentage, 0), 100)
    : 0;
  const barColor = !summary
    ? "#71717A"
    : isOver
    ? "#EF4444"
    : summary.percentage >= 80
    ? "#F59E0B"
    : summary.pocket.color;

  const handleQuickAddHere = () => {
    if (!summary) return;
    const pocketId = summary.pocket.id;
    onClose();
    setTimeout(() => openQuickAdd(null, pocketId), 120);
  };

  return (
    <Drawer
      open={Boolean(summary)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent className="pt-1">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 pt-2 pb-3">
          {summary && (
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: hexToRgba(summary.pocket.color, 0.14),
                  color: summary.pocket.color,
                }}
              >
                <CategoryIcon icon={summary.pocket.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <DrawerTitle className="text-sm font-bold truncate">
                    {summary.pocket.name}
                  </DrawerTitle>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                    {summary.pocket.rollover_enabled
                      ? t.pockets.rolloverBadge
                      : t.pockets.resetBadge}
                  </Badge>
                </div>
                <DrawerDescription className="text-left mt-0.5">
                  {formatMonthLabel(month, locale)}
                </DrawerDescription>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground cursor-pointer touch-manipulation shrink-0"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        {summary && (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-4 space-y-4">
            {/* Summary Card */}
            <Card className="p-4 space-y-3">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {isOver
                      ? t.pockets.overBudgetLabel
                      : t.pockets.detailRemaining}
                  </p>
                  <p
                    className={`text-2xl font-bold tabular-nums mt-0.5 ${
                      isOver ? "text-red-500" : ""
                    }`}
                  >
                    {formatRupiah(
                      isOver ? Math.abs(summary.remaining) : summary.remaining
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const target = summary;
                      onClose();
                      setTimeout(() => onAllocatePocket(target), 120);
                    }}
                    className="h-8 px-2.5 text-[11px]"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    {t.pockets.detailSetAlloc}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const target = summary.pocket;
                      onClose();
                      setTimeout(() => onEditPocket(target), 120);
                    }}
                    className="h-8 px-2.5 text-[11px]"
                  >
                    <Pencil className="w-3 h-3" />
                    {t.pockets.detailEditPocket}
                  </Button>
                </div>
              </div>

              <div className="w-full h-2 rounded-full overflow-hidden bg-secondary">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${progressWidth}%`, backgroundColor: barColor }}
                />
              </div>

              <div
                className={`grid gap-2 text-[11px] ${
                  summary.pocket.rollover_enabled && summary.carryOver !== 0
                    ? "grid-cols-3"
                    : "grid-cols-2"
                }`}
              >
                <div>
                  <p className="text-muted-foreground">
                    {t.pockets.detailAllocated}
                  </p>
                  <p className="font-semibold tabular-nums">
                    {formatRupiah(summary.allocated)}
                  </p>
                </div>
                {summary.pocket.rollover_enabled && summary.carryOver !== 0 && (
                  <div>
                    <p className="text-muted-foreground">
                      {t.pockets.detailCarryOver}
                    </p>
                    <p className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatRupiah(summary.carryOver)}
                    </p>
                  </div>
                )}
                <div className="text-right">
                  <p className="text-muted-foreground">
                    {t.pockets.detailSpent}
                  </p>
                  <p className="font-semibold tabular-nums">
                    {formatRupiah(summary.spent)}
                  </p>
                </div>
              </div>
            </Card>

            {/* Transactions in this Pocket */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold px-0.5 text-muted-foreground">
                {t.pockets.detailTxTitle} ({summary.txCount})
              </p>

              {groupedTxs.length === 0 ? (
                <div className="rounded-2xl p-6 text-center border border-dashed border-border">
                  <p className="text-xs text-muted-foreground">
                    {t.pockets.detailEmptyTx}
                  </p>
                </div>
              ) : (
                groupedTxs.map((group) => (
                  <div key={group.date} className="space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        {formatDateGroupHeader(group.date, todayStr, locale)}
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
                        {formatRupiah(group.subtotal)}
                      </span>
                    </div>
                    <Card className="overflow-hidden">
                      {group.items.map((tx, idx) => {
                        const cat = getCategoryById(tx.category_id);
                        const catLabel = getCategoryName(cat);
                        return (
                          <div key={tx.id}>
                            {idx > 0 && <Separator className="opacity-60" />}
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                setTimeout(() => onSelectTransaction(tx), 120);
                              }}
                              className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-secondary/50 transition-colors cursor-pointer touch-manipulation"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                                  style={{
                                    backgroundColor: hexToRgba(cat.color, 0.14),
                                    color: cat.color,
                                  }}
                                >
                                  <CategoryIcon
                                    icon={cat.icon}
                                    className="w-3.5 h-3.5"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-medium truncate">
                                    {tx.note?.trim() || catLabel}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground">
                                    {catLabel}
                                  </p>
                                </div>
                              </div>
                              <span className="text-xs font-semibold tabular-nums shrink-0">
                                {formatRupiah(tx.amount)}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </Card>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Pinned Footer */}
        <div className="shrink-0 px-5 pt-3 border-t border-border/60">
          <Button
            type="button"
            size="lg"
            onClick={handleQuickAddHere}
            className="w-full"
          >
            <Plus className="w-4 h-4" />
            {t.pockets.detailAddTxBtn}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
