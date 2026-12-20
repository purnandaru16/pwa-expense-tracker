"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Wallet } from "lucide-react";
import { CategoryBar } from "@/components/CategoryBar";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { ExportPdfBtn } from "@/components/ExportPdfBtn";
import { useI18n } from "@/components/LanguageProvider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  formatMonthLabel,
  formatRupiah,
  hexToRgba,
  shiftMonth,
} from "@/lib/format";
import type { DailyTotalItem, ReportPocketFilter } from "@/lib/types";

export function ReportsView() {
  const {
    isReady,
    activeMonth,
    setActiveMonth,
    buildMonthlyReport,
    buildMonthlyPocketOverview,
  } = useExpenseStore();
  const { locale, t, getCategoryName } = useI18n();
  const [selectedDay, setSelectedDay] = useState<DailyTotalItem | null>(null);
  const [pocketFilter, setPocketFilter] = useState<ReportPocketFilter>("all");

  const monthOverview = useMemo(
    () =>
      buildMonthlyPocketOverview(activeMonth, {
        includeArchivedWithTransactions: true,
      }),
    [buildMonthlyPocketOverview, activeMonth]
  );

  const effectivePocketFilter = useMemo<ReportPocketFilter>(() => {
    if (pocketFilter === "all") return "all";
    if (pocketFilter === "unassigned") {
      return monthOverview.unassignedPocketTxCount > 0 ? "unassigned" : "all";
    }
    return monthOverview.pocketSummaries.some(
      (s) => s.pocket.id === pocketFilter
    )
      ? pocketFilter
      : "all";
  }, [pocketFilter, monthOverview]);

  const report = useMemo(
    () => buildMonthlyReport(activeMonth, effectivePocketFilter),
    [buildMonthlyReport, activeMonth, effectivePocketFilter]
  );

  const maxDaily = useMemo(
    () => Math.max(...report.dailyTotals.map((d) => d.total), 1),
    [report.dailyTotals]
  );

  const focusedSummary = report.selectedPocketSummary;
  const focusedIsOver = Boolean(focusedSummary && focusedSummary.remaining < 0);
  const isOverAllocated = report.pocketOverview.unassigned < 0;
  const unassignedSharePct =
    report.totalMonthSpending > 0
      ? ((report.totalAmount / report.totalMonthSpending) * 100).toFixed(1)
      : "0.0";

  const handleSelectPocketFilter = (next: ReportPocketFilter) => {
    setPocketFilter(next);
    setSelectedDay(null);
  };

  return (
    <div className="px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-36 space-y-5">
      {/* Header + Month Switcher */}
      <header className="flex items-center justify-between pt-2">
        <h1 className="text-lg font-bold tracking-tight">{t.reports.title}</h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setActiveMonth(shiftMonth(activeMonth, -1));
              setSelectedDay(null);
            }}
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
            onClick={() => {
              setActiveMonth(shiftMonth(activeMonth, 1));
              setSelectedDay(null);
            }}
            className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer touch-manipulation"
            aria-label={t.common.nextMonth}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Pocket Filter Pills */}
      {isReady && monthOverview.pocketSummaries.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
          <button
            type="button"
            onClick={() => handleSelectPocketFilter("all")}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
              effectivePocketFilter === "all"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {t.dashboard.allPockets}
          </button>
          {monthOverview.pocketSummaries.map((item) => {
            const isSelected = effectivePocketFilter === item.pocket.id;
            return (
              <button
                key={item.pocket.id}
                type="button"
                onClick={() =>
                  handleSelectPocketFilter(isSelected ? "all" : item.pocket.id)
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
                      : item.pocket.color,
                  }}
                />
                <span>
                  {item.pocket.name}
                  {!item.pocket.is_active
                    ? ` (${t.pockets.archivedBadge})`
                    : ""}
                </span>
              </button>
            );
          })}
          {monthOverview.unassignedPocketTxCount > 0 && (
            <button
              type="button"
              onClick={() =>
                handleSelectPocketFilter(
                  effectivePocketFilter === "unassigned" ? "all" : "unassigned"
                )
              }
              className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
                effectivePocketFilter === "unassigned"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {t.dashboard.noPocket}
            </button>
          )}
        </div>
      )}

      {/* 2x2 KPI Cards */}
      {focusedSummary ? (
        <section className="grid grid-cols-2 gap-2.5">
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.totalSpending}
            </p>
            <p className="text-base font-bold tabular-nums mt-1">
              {isReady ? formatRupiah(report.totalAmount) : "—"}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.pocketAllocated}
            </p>
            <p className="text-base font-bold tabular-nums mt-1">
              {isReady ? formatRupiah(focusedSummary.available) : "—"}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {focusedIsOver
                ? t.reports.pocketOver
                : t.reports.pocketRemaining}
            </p>
            <p
              className={`text-base font-bold tabular-nums mt-1 ${
                focusedIsOver
                  ? "text-red-500"
                  : focusedSummary.remaining > 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : ""
              }`}
            >
              {isReady
                ? formatRupiah(Math.abs(focusedSummary.remaining))
                : "—"}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.totalTransactions}
            </p>
            <p className="text-base font-bold tabular-nums mt-1">
              {isReady ? t.reports.timesUnit(report.txCount) : "—"}
            </p>
          </Card>
        </section>
      ) : effectivePocketFilter === "unassigned" ? (
        <section className="grid grid-cols-2 gap-2.5">
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.totalSpending}
            </p>
            <p className="text-base font-bold tabular-nums mt-1">
              {isReady ? formatRupiah(report.totalAmount) : "—"}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.avgPerDay}
            </p>
            <p className="text-base font-bold tabular-nums mt-1">
              {isReady ? formatRupiah(report.avgPerDay) : "—"}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.totalTransactions}
            </p>
            <p className="text-base font-bold tabular-nums mt-1">
              {isReady ? t.reports.timesUnit(report.txCount) : "—"}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.monthShare}
            </p>
            <p className="text-base font-bold tabular-nums mt-1">
              {isReady ? `${unassignedSharePct}%` : "—"}
            </p>
          </Card>
        </section>
      ) : (
        <section className="grid grid-cols-2 gap-2.5">
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.totalSpending}
            </p>
            <p className="text-base font-bold tabular-nums mt-1">
              {isReady ? formatRupiah(report.totalAmount) : "—"}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.avgPerDay}
            </p>
            <p className="text-base font-bold tabular-nums mt-1">
              {isReady ? formatRupiah(report.avgPerDay) : "—"}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.totalTransactions}
            </p>
            <p className="text-base font-bold tabular-nums mt-1">
              {isReady ? t.reports.timesUnit(report.txCount) : "—"}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.reports.zeroSpendDays}
            </p>
            <p className="text-base font-bold tabular-nums mt-1 text-emerald-500">
              {isReady ? t.reports.daysUnit(report.zeroSpendCount) : "—"}
            </p>
          </Card>
        </section>
      )}

      {/* Focused Pocket Budget Progress Card */}
      {isReady && focusedSummary && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: hexToRgba(focusedSummary.pocket.color, 0.14),
                  color: focusedSummary.pocket.color,
                }}
              >
                <CategoryIcon
                  icon={focusedSummary.pocket.icon}
                  className="w-4 h-4"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold truncate">
                    {focusedSummary.pocket.name}
                  </p>
                  <Badge
                    variant={
                      focusedSummary.pocket.rollover_enabled
                        ? "emerald"
                        : "outline"
                    }
                    className="text-[10px] px-1.5 py-0 shrink-0"
                  >
                    {focusedSummary.pocket.rollover_enabled
                      ? t.pockets.rolloverBadge
                      : t.pockets.resetBadge}
                  </Badge>
                  {!focusedSummary.pocket.is_active && (
                    <Badge
                      variant="outline"
                      className="text-[10px] px-1.5 py-0 shrink-0 text-muted-foreground"
                    >
                      {t.pockets.archivedBadge}
                    </Badge>
                  )}
                </div>
                {focusedSummary.carryOver !== 0 ? (
                  <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                    {focusedSummary.carryOver > 0
                      ? t.exportPdf.carryOverBreakdown(
                          formatRupiah(focusedSummary.allocated),
                          formatRupiah(focusedSummary.carryOver)
                        )
                      : t.exportPdf.carryOverBreakdownNeg(
                          formatRupiah(focusedSummary.allocated),
                          formatRupiah(Math.abs(focusedSummary.carryOver))
                        )}
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                    {t.pockets.spentOfLabel(
                      formatRupiah(focusedSummary.spent),
                      formatRupiah(focusedSummary.available)
                    )}
                  </p>
                )}
              </div>
            </div>
            <span
              className={`text-sm font-bold tabular-nums shrink-0 ${
                focusedIsOver ? "text-red-500" : ""
              }`}
            >
              {Math.round(focusedSummary.percentage)}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full overflow-hidden bg-secondary">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(Math.max(focusedSummary.percentage, 0), 100)}%`,
                backgroundColor: focusedIsOver
                  ? "#EF4444"
                  : focusedSummary.percentage >= 80
                  ? "#F59E0B"
                  : focusedSummary.pocket.color,
              }}
            />
          </div>
        </Card>
      )}

      {/* Daily Spending Bar Chart */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            {t.reports.dailySpending}
          </span>
          {selectedDay ? (
            <span className="text-xs font-semibold tabular-nums">
              {t.reports.dayPrefix(selectedDay.day)}:{" "}
              {formatRupiah(selectedDay.total)}
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              {t.reports.tapBarHint}
            </span>
          )}
        </div>

        <div className="h-28 flex items-end gap-[3px] pt-2">
          {report.dailyTotals.map((item) => {
            const heightPct =
              item.total > 0
                ? Math.max((item.total / maxDaily) * 100, 10)
                : 4;
            const isPeak = item.total > 0 && item.total === maxDaily;
            const isSelected = selectedDay?.day === item.day;
            const dayTooltip = `${t.reports.dayPrefix(item.day)}: ${formatRupiah(item.total)}`;

            return (
              <button
                key={item.dateStr}
                type="button"
                onClick={() =>
                  setSelectedDay((prev) =>
                    prev?.day === item.day ? null : item
                  )
                }
                onMouseEnter={() => setSelectedDay(item)}
                className="flex-1 h-full flex items-end justify-center group cursor-pointer touch-manipulation"
                aria-label={dayTooltip}
                title={dayTooltip}
              >
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full rounded-t-full transition-all duration-200 ${
                    isSelected
                      ? "bg-orange-500"
                      : isPeak
                      ? "bg-foreground"
                      : item.total > 0
                      ? "bg-zinc-400 dark:bg-zinc-600 group-hover:bg-zinc-600 dark:group-hover:bg-zinc-400"
                      : "bg-zinc-200/80 dark:bg-zinc-800/80"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex justify-between text-[10px] tabular-nums text-muted-foreground">
          <span>1</span>
          <span>10</span>
          <span>20</span>
          <span>{report.daysInMonth}</span>
        </div>
      </Card>

      {/* Budget Pockets Summary */}
      {isReady && effectivePocketFilter === "all" && report.hasPocketData && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1 gap-2">
            <p className="text-xs font-semibold text-muted-foreground">
              {t.reports.pocketSummary}
            </p>
            {report.pocketOverview.pocketSummaries.length > 0 && (
              <span className="text-[11px] text-muted-foreground">
                {t.reports.tapPocketToFilter}
              </span>
            )}
          </div>
          <Card className="p-4 space-y-4">
            {/* 3-Column Cashflow Summary Strip */}
            <div className="grid grid-cols-3 gap-2 pb-3 border-b border-border/70">
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground truncate">
                  {t.pockets.totalIncomeLabel}
                </p>
                <p className="text-xs font-bold tabular-nums mt-0.5 truncate">
                  {formatRupiah(report.pocketOverview.totalIncome)}
                </p>
              </div>
              <div className="min-w-0 text-center">
                <p className="text-[10px] text-muted-foreground truncate">
                  {t.pockets.allocatedLabel}
                </p>
                <p className="text-xs font-bold tabular-nums mt-0.5 truncate">
                  {formatRupiah(report.pocketOverview.totalAllocated)}
                </p>
              </div>
              <div className="min-w-0 text-right">
                <p
                  className={`text-[10px] truncate ${
                    isOverAllocated ? "text-red-500" : "text-muted-foreground"
                  }`}
                >
                  {isOverAllocated
                    ? t.pockets.overAllocatedLabel
                    : t.pockets.unassignedLabel}
                </p>
                <p
                  className={`text-xs font-bold tabular-nums mt-0.5 truncate ${
                    isOverAllocated
                      ? "text-red-500"
                      : report.pocketOverview.unassigned > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : ""
                  }`}
                >
                  {formatRupiah(Math.abs(report.pocketOverview.unassigned))}
                </p>
              </div>
            </div>

            {/* Per-Pocket Progress Rows */}
            {report.pocketOverview.pocketSummaries.length > 0 && (
              <div className="space-y-3.5">
                {report.pocketOverview.pocketSummaries.map((item) => {
                  const isOver = item.remaining < 0;
                  const progressWidth = Math.min(
                    Math.max(item.percentage, 0),
                    100
                  );
                  const barColor = isOver
                    ? "#EF4444"
                    : item.percentage >= 80
                    ? "#F59E0B"
                    : item.pocket.color;

                  return (
                    <button
                      key={item.pocket.id}
                      type="button"
                      onClick={() => handleSelectPocketFilter(item.pocket.id)}
                      className="w-full text-left space-y-1.5 group cursor-pointer touch-manipulation"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: hexToRgba(
                                item.pocket.color,
                                0.14
                              ),
                              color: item.pocket.color,
                            }}
                          >
                            <CategoryIcon
                              icon={item.pocket.icon}
                              className="w-3.5 h-3.5"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-semibold truncate group-hover:underline underline-offset-2">
                                {item.pocket.name}
                              </p>
                              {item.pocket.rollover_enabled && (
                                <Badge
                                  variant="emerald"
                                  className="text-[9px] px-1.5 py-0 shrink-0"
                                >
                                  {t.pockets.rolloverBadge}
                                </Badge>
                              )}
                              {!item.pocket.is_active && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] px-1.5 py-0 shrink-0 text-muted-foreground"
                                >
                                  {t.pockets.archivedBadge}
                                </Badge>
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground tabular-nums truncate">
                              {t.pockets.spentOfLabel(
                                formatRupiah(item.spent),
                                formatRupiah(item.available)
                              )}
                              {item.pocket.rollover_enabled &&
                              item.carryOver !== 0
                                ? ` • ${t.pockets.carryOverLabel(
                                    formatRupiah(item.carryOver)
                                  )}`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p
                            className={`text-xs font-semibold tabular-nums ${
                              isOver ? "text-red-500" : ""
                            }`}
                          >
                            {formatRupiah(Math.abs(item.remaining))}
                          </p>
                          <p
                            className={`text-[10px] tabular-nums ${
                              isOver ? "text-red-500" : "text-muted-foreground"
                            }`}
                          >
                            {isOver
                              ? t.pockets.overBudgetLabel
                              : t.pockets.remainingLabel}{" "}
                            • {Math.round(item.percentage)}%
                          </p>
                        </div>
                      </div>
                      <div className="w-full h-1.5 rounded-full overflow-hidden bg-secondary">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${progressWidth}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Unassigned Pocket Spending Row */}
            {report.pocketOverview.unassignedPocketTxCount > 0 && (
              <div className="pt-3 border-t border-border/70">
                <button
                  type="button"
                  onClick={() => handleSelectPocketFilter("unassigned")}
                  className="w-full flex items-center justify-between gap-2 text-left group cursor-pointer touch-manipulation"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-secondary text-muted-foreground flex items-center justify-center shrink-0">
                      <Wallet className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate group-hover:underline underline-offset-2">
                        {t.reports.noPocketSpending}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {t.reports.txCountLabel(
                          report.pocketOverview.unassignedPocketTxCount
                        )}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold tabular-nums shrink-0 text-muted-foreground">
                    {formatRupiah(report.pocketOverview.unassignedPocketSpent)}
                  </span>
                </button>
              </div>
            )}
          </Card>
        </section>
      )}

      {/* Category Summary */}
      <section className="space-y-2.5">
        <p className="text-xs font-semibold px-1 text-muted-foreground">
          {t.reports.categorySummary}
        </p>
        <Card className="p-4 space-y-4">
          <CategoryBar
            items={report.categoryBreakdown}
            hintText={t.categoryBar.reportHint}
          />

          {report.categoryBreakdown.length === 0 ? (
            <p className="text-xs text-center py-4 text-muted-foreground">
              {t.reports.noCategoryData}
            </p>
          ) : (
            <div className="space-y-3.5">
              {report.categoryBreakdown.map((item) => (
                <div key={item.category.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: hexToRgba(item.category.color, 0.14),
                          color: item.category.color,
                        }}
                      >
                        <CategoryIcon
                          icon={item.category.icon}
                          className="w-3.5 h-3.5"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">
                          {getCategoryName(item.category)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {t.reports.txCountLabel(item.count)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-semibold tabular-nums">
                        {formatRupiah(item.total)}
                      </p>
                      <p className="text-[10px] tabular-nums text-muted-foreground">
                        {item.percentage.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full overflow-hidden bg-secondary">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.percentage}%`,
                        backgroundColor: item.category.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      {/* Export PDF */}
      <ExportPdfBtn report={report} />
    </div>
  );
}
