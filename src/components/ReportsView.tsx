"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CategoryBar } from "@/components/CategoryBar";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { ExportPdfBtn } from "@/components/ExportPdfBtn";
import { useI18n } from "@/components/LanguageProvider";
import { Card } from "@/components/ui/card";
import {
  formatMonthLabel,
  formatRupiah,
  hexToRgba,
  shiftMonth,
} from "@/lib/format";
import type { DailyTotalItem } from "@/lib/types";

export function ReportsView() {
  const { isReady, activeMonth, setActiveMonth, buildMonthlyReport } =
    useExpenseStore();
  const { locale, t, getCategoryName } = useI18n();
  const [selectedDay, setSelectedDay] = useState<DailyTotalItem | null>(null);

  const report = useMemo(
    () => buildMonthlyReport(activeMonth),
    [buildMonthlyReport, activeMonth]
  );

  const maxDaily = useMemo(
    () => Math.max(...report.dailyTotals.map((d) => d.total), 1),
    [report.dailyTotals]
  );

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

      {/* 2x2 KPI Cards */}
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
