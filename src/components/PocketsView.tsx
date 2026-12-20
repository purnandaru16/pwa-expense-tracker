"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { IncomeDrawer } from "@/components/IncomeDrawer";
import { useI18n } from "@/components/LanguageProvider";
import { PocketAllocationDrawer } from "@/components/PocketAllocationDrawer";
import { PocketDetailDrawer } from "@/components/PocketDetailDrawer";
import { PocketFormDrawer } from "@/components/PocketFormDrawer";
import { TransactionDetailDrawer } from "@/components/TransactionDetailDrawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatMonthLabel, formatRupiah, hexToRgba, shiftMonth } from "@/lib/format";
import type {
  BudgetPocket,
  PocketMonthlySummary,
  Transaction,
} from "@/lib/types";

export function PocketsView() {
  const {
    isReady,
    activeMonth,
    setActiveMonth,
    buildMonthlyPocketOverview,
    copyPreviousMonthAllocations,
  } = useExpenseStore();
  const { locale, t } = useI18n();

  const [incomeDrawerOpen, setIncomeDrawerOpen] = useState(false);
  const [pocketFormOpen, setPocketFormOpen] = useState(false);
  const [editingPocket, setEditingPocket] = useState<BudgetPocket | null>(null);
  const [allocTarget, setAllocTarget] = useState<PocketMonthlySummary | null>(
    null
  );
  const [detailTarget, setDetailTarget] = useState<PocketMonthlySummary | null>(
    null
  );
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [isCopying, setIsCopying] = useState(false);

  const overview = useMemo(
    () => buildMonthlyPocketOverview(activeMonth),
    [buildMonthlyPocketOverview, activeMonth]
  );

  // Keep detail summary fresh if transactions/allocations change
  const liveDetailTarget = useMemo(() => {
    if (!detailTarget) return null;
    return (
      overview.pocketSummaries.find(
        (s) => s.pocket.id === detailTarget.pocket.id
      ) ?? null
    );
  }, [detailTarget, overview.pocketSummaries]);

  const isOverAllocated = overview.unassigned < 0;

  const handleCopyPrevMonth = async () => {
    setIsCopying(true);
    try {
      await copyPreviousMonthAllocations(activeMonth);
    } finally {
      setIsCopying(false);
    }
  };

  return (
    <div className="px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-36 space-y-5">
      {/* Header + Month Switcher */}
      <header className="flex items-center justify-between pt-2">
        <h1 className="text-lg font-bold tracking-tight">{t.pockets.title}</h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveMonth(shiftMonth(activeMonth, -1))}
            className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer touch-manipulation"
            aria-label={t.common.prevMonth}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold px-2 min-w-[112px] text-center">
            {formatMonthLabel(activeMonth, locale)}
          </span>
          <button
            type="button"
            onClick={() => setActiveMonth(shiftMonth(activeMonth, 1))}
            className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer touch-manipulation"
            aria-label={t.common.nextMonth}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Income & Allocation Overview Card */}
      <Card className="p-4 space-y-4">
        <div className="text-center space-y-1">
          <p
            className={`text-[11px] font-medium uppercase tracking-widest ${
              isOverAllocated
                ? "text-red-500"
                : "text-muted-foreground"
            }`}
          >
            {isOverAllocated
              ? t.pockets.overAllocatedLabel
              : t.pockets.unassignedLabel}
          </p>
          {isReady ? (
            <p
              className={`text-3xl font-bold tracking-tight tabular-nums ${
                isOverAllocated
                  ? "text-red-500"
                  : overview.unassigned > 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : ""
              }`}
            >
              {formatRupiah(
                isOverAllocated
                  ? Math.abs(overview.unassigned)
                  : overview.unassigned
              )}
            </p>
          ) : (
            <div className="h-9 w-44 mx-auto rounded-xl bg-secondary animate-pulse" />
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-border/70">
          <div>
            <p className="text-[11px] text-muted-foreground">
              {t.pockets.totalIncomeLabel}
            </p>
            <p className="text-sm font-bold tabular-nums mt-0.5">
              {isReady ? formatRupiah(overview.totalIncome) : "—"}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-muted-foreground">
              {t.pockets.allocatedLabel}
            </p>
            <p className="text-sm font-bold tabular-nums mt-0.5">
              {isReady ? formatRupiah(overview.totalAllocated) : "—"}
            </p>
          </div>
        </div>

        <div
          className={`grid gap-2 ${
            overview.hasPreviousMonthAllocations ? "grid-cols-2" : "grid-cols-1"
          }`}
        >
          <Button
            type="button"
            size="sm"
            onClick={() => setIncomeDrawerOpen(true)}
            className="w-full"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            {t.pockets.addIncomeBtn}
          </Button>
          {overview.hasPreviousMonthAllocations && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopyPrevMonth()}
              disabled={isCopying}
              className="w-full"
            >
              <Copy className="w-3.5 h-3.5" />
              {t.pockets.copyPrevMonthBtn}
            </Button>
          )}
        </div>
      </Card>

      {/* Pockets Section */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-semibold text-muted-foreground">
            {t.pockets.sectionTitle}
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingPocket(null);
              setPocketFormOpen(true);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:opacity-75 cursor-pointer touch-manipulation"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.pockets.addPocketBtn}
          </button>
        </div>

        {!isReady ? (
          <div className="space-y-2.5">
            {[1, 2].map((i) => (
              <Card key={i} className="h-24 animate-pulse bg-secondary/40" />
            ))}
          </div>
        ) : overview.pocketSummaries.length === 0 ? (
          <Card className="p-6 text-center border-dashed space-y-3">
            <div className="w-11 h-11 mx-auto rounded-2xl bg-secondary text-muted-foreground flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold">{t.pockets.emptyTitle}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t.pockets.emptyDesc}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingPocket(null);
                setPocketFormOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              {t.pockets.addPocketBtn}
            </Button>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {overview.pocketSummaries.map((item) => {
              const isOver = item.remaining < 0;
              const progressWidth = Math.min(Math.max(item.percentage, 0), 100);
              const barColor = isOver
                ? "#EF4444"
                : item.percentage >= 80
                ? "#F59E0B"
                : item.pocket.color;

              return (
                <Card key={item.pocket.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDetailTarget(item)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer touch-manipulation"
                    >
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: hexToRgba(item.pocket.color, 0.14),
                          color: item.pocket.color,
                        }}
                      >
                        <CategoryIcon
                          icon={item.pocket.icon}
                          className="w-4 h-4"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold truncate">
                            {item.pocket.name}
                          </p>
                          {item.pocket.rollover_enabled && (
                            <Badge
                              variant="emerald"
                              className="text-[10px] px-1.5 py-0 shrink-0"
                            >
                              {t.pockets.rolloverBadge}
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                          {t.pockets.spentOfLabel(
                            formatRupiah(item.spent),
                            formatRupiah(item.available)
                          )}
                        </p>
                      </div>
                    </button>

                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-bold tabular-nums ${
                          isOver ? "text-red-500" : ""
                        }`}
                      >
                        {formatRupiah(
                          isOver ? Math.abs(item.remaining) : item.remaining
                        )}
                      </p>
                      <p
                        className={`text-[10px] font-medium ${
                          isOver ? "text-red-500" : "text-muted-foreground"
                        }`}
                      >
                        {isOver
                          ? t.pockets.overBudgetLabel
                          : t.pockets.remainingLabel}
                      </p>
                    </div>
                  </div>

                  {/* Thin Progress Bar */}
                  <div
                    onClick={() => setDetailTarget(item)}
                    className="w-full h-1.5 rounded-full overflow-hidden bg-secondary cursor-pointer"
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${progressWidth}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>

                  {/* Bottom Meta Row */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {item.pocket.rollover_enabled && item.carryOver !== 0
                        ? t.pockets.carryOverLabel(formatRupiah(item.carryOver))
                        : `${t.reports.txCountLabel(item.txCount)}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAllocTarget(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary hover:bg-muted text-[11px] font-semibold text-foreground transition-colors cursor-pointer touch-manipulation"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      {t.pockets.setAllocationBtn}
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Reconcile Unassigned Pocket Expenses */}
      {isReady && overview.unassignedPocketTxCount > 0 && (
        <Card className="px-4 py-3 flex items-center justify-between gap-3 bg-secondary/40">
          <div className="min-w-0">
            <p className="text-xs font-semibold">
              {t.pockets.noPocketCardTitle}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {t.pockets.noPocketCardDesc(overview.unassignedPocketTxCount)}
            </p>
          </div>
          <span className="text-xs font-bold tabular-nums shrink-0 text-muted-foreground">
            {formatRupiah(overview.unassignedPocketSpent)}
          </span>
        </Card>
      )}

      {/* Drawers */}
      <IncomeDrawer
        open={incomeDrawerOpen}
        onOpenChange={setIncomeDrawerOpen}
      />

      <PocketFormDrawer
        open={pocketFormOpen}
        onOpenChange={setPocketFormOpen}
        editingPocket={editingPocket}
      />

      <PocketAllocationDrawer
        pocket={allocTarget?.pocket ?? null}
        currentAllocation={allocTarget?.allocated ?? 0}
        unassignedAmount={overview.unassigned}
        month={activeMonth}
        onClose={() => setAllocTarget(null)}
      />

      <PocketDetailDrawer
        summary={liveDetailTarget}
        month={activeMonth}
        onClose={() => setDetailTarget(null)}
        onEditPocket={(pocket) => {
          setEditingPocket(pocket);
          setPocketFormOpen(true);
        }}
        onAllocatePocket={(summary) => setAllocTarget(summary)}
        onSelectTransaction={(tx) => setSelectedTx(tx)}
      />

      <TransactionDetailDrawer
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
}
