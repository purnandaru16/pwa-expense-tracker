"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { CategoryBar } from "@/components/CategoryBar";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { useI18n } from "@/components/LanguageProvider";
import { TransactionDetailDrawer } from "@/components/TransactionDetailDrawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  formatDateGroupHeader,
  formatFullDate,
  formatMonthLabel,
  formatRupiah,
  hexToRgba,
  shiftMonth,
} from "@/lib/format";
import type { Transaction } from "@/lib/types";

export function DashboardView() {
  const {
    mode,
    isReady,
    todayStr,
    activeMonth,
    setActiveMonth,
    activePockets,
    buildMonthlyReport,
    hasTodayTransaction,
    isTodayZeroSpend,
    markZeroSpend,
    unmarkZeroSpend,
    getCategoryById,
    getPocketById,
    openQuickAdd,
  } = useExpenseStore();
  const { locale, t, getCategoryName } = useI18n();

  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null
  );
  // "all" = no pocket filter, "none" = unassigned transactions (pocket_id === null), number = specific pocket
  const [selectedPocketFilter, setSelectedPocketFilter] = useState<
    "all" | "none" | number
  >("all");
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [isUpdatingZero, setIsUpdatingZero] = useState(false);

  // Support Android PWA App Shortcut (/?quickAdd=1) without useSearchParams Suspense issues
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("quickAdd") === "1") {
      openQuickAdd(null);
      window.history.replaceState(null, "", "/");
    }
  }, [openQuickAdd]);

  const report = useMemo(
    () => buildMonthlyReport(activeMonth),
    [buildMonthlyReport, activeMonth]
  );

  const isCurrentMonth = activeMonth === todayStr.slice(0, 7);

  const visibleTransactions = useMemo(() => {
    return report.transactions.filter((tx) => {
      if (selectedCategoryId && tx.category_id !== selectedCategoryId) {
        return false;
      }
      if (selectedPocketFilter === "none") {
        return tx.pocket_id === null;
      }
      if (typeof selectedPocketFilter === "number") {
        return tx.pocket_id === selectedPocketFilter;
      }
      return true;
    });
  }, [report.transactions, selectedCategoryId, selectedPocketFilter]);

  const groupedTransactions = useMemo(() => {
    const map = new Map<
      string,
      { date: string; subtotal: number; items: typeof visibleTransactions }
    >();
    for (const tx of visibleTransactions) {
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
  }, [visibleTransactions]);

  const handleToggleZeroSpend = async () => {
    setIsUpdatingZero(true);
    try {
      if (isTodayZeroSpend) {
        await unmarkZeroSpend(todayStr);
      } else {
        await markZeroSpend(todayStr);
      }
    } finally {
      setIsUpdatingZero(false);
    }
  };

  return (
    <div className="px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-36 space-y-5">
      {/* Month Switcher */}
      <header className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() => {
            setActiveMonth(shiftMonth(activeMonth, -1));
            setSelectedCategoryId(null);
          }}
          className="p-2 rounded-full bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer touch-manipulation"
          aria-label={t.common.prevMonth}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center gap-0.5">
          <span className="text-sm font-semibold tracking-tight">
            {formatMonthLabel(activeMonth, locale)}
          </span>
          {mode === "demo" && (
            <Badge variant="outline" className="text-[10px] px-2 py-0">
              {t.common.demoBadge}
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveMonth(shiftMonth(activeMonth, 1));
            setSelectedCategoryId(null);
          }}
          className="p-2 rounded-full bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer touch-manipulation"
          aria-label={t.common.nextMonth}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </header>

      {/* Hero Total Spending & Stacked Bar */}
      <section className="text-center space-y-3.5 pt-1">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
            {t.dashboard.totalSpending}
          </p>
          {isReady ? (
            <h1 className="text-3xl font-bold tracking-tight tabular-nums mt-1">
              {formatRupiah(report.totalAmount)}
            </h1>
          ) : (
            <div className="h-9 w-48 mx-auto mt-1 rounded-xl bg-secondary animate-pulse" />
          )}
        </div>

        <CategoryBar
          items={report.categoryBreakdown}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          showLegend={report.categoryBreakdown.length > 0}
        />
      </section>

      {/* Contextual Zero-Spend Day Action Card */}
      {isReady && isCurrentMonth && !hasTodayTransaction && (
        <section>
          {!isTodayZeroSpend ? (
            <Card className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-semibold">
                  {t.dashboard.noRecordToday}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {formatFullDate(todayStr, locale)}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => void handleToggleZeroSpend()}
                disabled={isUpdatingZero}
                className="shrink-0 rounded-xl"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {t.dashboard.zeroSpendBtn}
              </Button>
            </Card>
          ) : (
            <div className="rounded-2xl px-4 py-3 border border-emerald-200 bg-emerald-50/90 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-300 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <p className="text-[11px] font-medium leading-snug">
                  {t.dashboard.zeroSpendActivePrefix}{" "}
                  <span className="font-semibold">
                    {t.dashboard.zeroSpendActiveLabel}
                  </span>{" "}
                  {t.dashboard.zeroSpendActiveSuffix}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleZeroSpend()}
                disabled={isUpdatingZero}
                className="text-[11px] font-semibold underline underline-offset-2 shrink-0 opacity-85 hover:opacity-100 cursor-pointer touch-manipulation"
              >
                {t.common.cancel}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Grouped Transaction List */}
      <section className="space-y-4">
        {/* Optional Pocket Filter Bar (shown only when user has pockets) */}
        {isReady && activePockets.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
            <button
              type="button"
              onClick={() => setSelectedPocketFilter("all")}
              className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
                selectedPocketFilter === "all"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {t.dashboard.allPockets}
            </button>
            {activePockets.map((pocket) => {
              const isSelected = selectedPocketFilter === pocket.id;
              return (
                <button
                  key={pocket.id}
                  type="button"
                  onClick={() =>
                    setSelectedPocketFilter(isSelected ? "all" : pocket.id)
                  }
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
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
            <button
              type="button"
              onClick={() =>
                setSelectedPocketFilter(
                  selectedPocketFilter === "none" ? "all" : "none"
                )
              }
              className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
                selectedPocketFilter === "none"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {t.dashboard.noPocket}
            </button>
          </div>
        )}

        {!isReady ? (
          <div className="space-y-3">
            {[1, 2].map((idx) => (
              <div key={idx} className="space-y-2">
                <div className="h-3.5 w-32 rounded bg-secondary animate-pulse" />
                <Card className="h-28 animate-pulse bg-secondary/40" />
              </div>
            ))}
          </div>
        ) : groupedTransactions.length === 0 ? (
          <div className="rounded-2xl p-8 text-center border border-dashed border-border bg-card/50">
            <p className="text-sm font-medium text-muted-foreground">
              {selectedCategoryId || selectedPocketFilter !== "all"
                ? t.dashboard.emptyCategory
                : t.dashboard.emptyMonth}
            </p>
            <p className="text-xs mt-1 text-muted-foreground">
              {selectedCategoryId || selectedPocketFilter !== "all" ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryId(null);
                    setSelectedPocketFilter("all");
                  }}
                  className="font-semibold text-foreground underline underline-offset-2 cursor-pointer"
                >
                  {t.dashboard.showAllTx}
                </button>
              ) : (
                <>
                  {t.dashboard.emptyHintPrefix}{" "}
                  <span className="font-semibold">+ {t.nav.addPill}</span>{" "}
                  {t.dashboard.emptyHintSuffix}
                </>
              )}
            </p>
          </div>
        ) : (
          groupedTransactions.map((group) => (
            <div key={group.date} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-muted-foreground">
                  {formatDateGroupHeader(group.date, todayStr, locale)}
                </span>
                <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                  {formatRupiah(group.subtotal)}
                </span>
              </div>

              <Card className="overflow-hidden">
                {group.items.map((tx, idx) => {
                  const cat = getCategoryById(tx.category_id);
                  const pocket = getPocketById(tx.pocket_id);
                  const catLabel = getCategoryName(cat);
                  return (
                    <div key={tx.id}>
                      {idx > 0 && <Separator className="opacity-60" />}
                      <button
                        type="button"
                        onClick={() => setSelectedTx(tx)}
                        className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-secondary/50 active:bg-secondary cursor-pointer touch-manipulation"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: hexToRgba(cat.color, 0.14),
                              color: cat.color,
                            }}
                          >
                            <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {tx.note?.trim() || catLabel}
                            </p>
                            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 truncate">
                              <span>{catLabel}</span>
                              {pocket && (
                                <>
                                  <span>•</span>
                                  <span className="inline-flex items-center gap-1 truncate">
                                    <span
                                      className="w-1.5 h-1.5 rounded-full shrink-0"
                                      style={{ backgroundColor: pocket.color }}
                                    />
                                    <span className="truncate">
                                      {pocket.name}
                                    </span>
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-semibold tabular-nums shrink-0">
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
      </section>

      <TransactionDetailDrawer
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
}
