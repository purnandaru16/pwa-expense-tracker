"use client";

import { useState } from "react";
import { Copy, Download, FileText, Share, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/LanguageProvider";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { formatMonthLabel, formatRupiah } from "@/lib/format";
import {
  buildReportFilenameBase,
  generateMonthlyReportPdf,
} from "@/lib/pdf";
import type { MonthlyReportData } from "@/lib/types";

interface ExportPdfBtnProps {
  report: MonthlyReportData;
}

export function ExportPdfBtn({ report }: ExportPdfBtnProps) {
  const { locale, t, getCategoryName } = useI18n();
  const [open, setOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const monthLabel = formatMonthLabel(report.month, locale);
  const showAllPocketSection =
    report.pocketFilter === "all" && report.hasPocketData;
  const focusedSummary = report.selectedPocketSummary;
  const filterDisplayName =
    report.pocketFilter === "unassigned"
      ? t.dashboard.noPocket
      : report.selectedPocket?.name ?? null;
  const pdfBase = buildReportFilenameBase(
    t.exportPdf.filenamePrefix,
    report,
    locale
  );
  const csvBase = buildReportFilenameBase(
    t.exportPdf.csvFilenamePrefix,
    report,
    locale
  );

  const handleShareOrSavePdf = async () => {
    setIsExporting(true);
    try {
      const { doc, blob, filename } = generateMonthlyReportPdf(report, locale);
      const pdfFile = new File([blob], filename, { type: "application/pdf" });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        try {
          await navigator.share({
            files: [pdfFile],
            title: filterDisplayName
              ? `${t.exportPdf.shareTitle(monthLabel)} (${filterDisplayName})`
              : t.exportPdf.shareTitle(monthLabel),
            text: t.exportPdf.shareText(
              monthLabel,
              formatRupiah(report.totalAmount)
            ),
          });
          toast.success(t.exportPdf.pdfReadyToast);
          setOpen(false);
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") {
            return;
          }
          // Fall through to doc.save fallback
        }
      }

      doc.save(filename);
      toast.success(t.exportPdf.pdfSavedToast(filename));
      setOpen(false);
    } catch {
      toast.error(t.exportPdf.pdfFailedToast);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadCsv = () => {
    const filename = `${csvBase}.csv`;
    const includePocketCol = report.hasPocketData;
    const rows = report.transactions
      .map((tx) => {
        const catLabel = getCategoryName(tx.category);
        const note = (tx.note?.trim() || catLabel).replace(/"/g, '""');
        const safeCat = catLabel.replace(/"/g, '""');
        if (includePocketCol) {
          const pocketLabel = tx.pocket
            ? tx.pocket.name
            : t.dashboard.noPocket;
          const safePocket = pocketLabel.replace(/"/g, '""');
          return `${tx.transaction_date},"${safeCat}","${safePocket}","${note}",${tx.amount}`;
        }
        return `${tx.transaction_date},"${safeCat}","${note}",${tx.amount}`;
      })
      .join("\n");

    const header = includePocketCol
      ? t.exportPdf.csvHeaderWithPocket
      : t.exportPdf.csvHeader;
    const blob = new Blob([`\uFEFF${header}${rows}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(t.exportPdf.csvDownloadedToast(filename));
  };

  const handleCopySummary = async () => {
    const title = filterDisplayName
      ? `${t.exportPdf.summaryTitle(monthLabel)} (${filterDisplayName})`
      : t.exportPdf.summaryTitle(monthLabel);

    const lines: string[] = [
      title,
      t.exportPdf.summaryTotal(
        formatRupiah(report.totalAmount),
        report.txCount
      ),
    ];

    if (focusedSummary) {
      lines.push(
        t.exportPdf.summaryPocketBudget(
          formatRupiah(focusedSummary.available),
          formatRupiah(focusedSummary.spent),
          focusedSummary.remaining < 0
            ? t.pockets.overBudgetLabel
            : t.pockets.remainingLabel,
          formatRupiah(Math.abs(focusedSummary.remaining))
        )
      );
    } else {
      lines.push(t.exportPdf.summaryAvg(formatRupiah(report.avgPerDay)));
      if (report.pocketFilter === "all") {
        lines.push(t.exportPdf.summaryZero(report.zeroSpendCount));
      }
    }

    if (showAllPocketSection) {
      const overview = report.pocketOverview;
      const isOverAllocated = overview.unassigned < 0;
      lines.push(
        t.exportPdf.pocketOverviewLine(
          formatRupiah(overview.totalIncome),
          formatRupiah(overview.totalAllocated),
          isOverAllocated
            ? t.pockets.overAllocatedLabel
            : t.pockets.unassignedLabel,
          formatRupiah(Math.abs(overview.unassigned))
        ),
        "",
        t.exportPdf.summaryPocketHeading,
        ...overview.pocketSummaries.map((item) =>
          t.exportPdf.summaryPocketLine(
            item.pocket.is_active
              ? item.pocket.name
              : `${item.pocket.name} (${t.pockets.archivedBadge})`,
            formatRupiah(item.spent),
            formatRupiah(item.available),
            item.remaining < 0
              ? t.pockets.overBudgetLabel
              : t.pockets.remainingLabel,
            formatRupiah(Math.abs(item.remaining))
          )
        )
      );
      if (overview.unassignedPocketTxCount > 0) {
        lines.push(
          t.exportPdf.summaryUnassignedPocketLine(
            t.dashboard.noPocket,
            formatRupiah(overview.unassignedPocketSpent),
            t.reports.txCountLabel(overview.unassignedPocketTxCount)
          )
        );
      }
    }

    lines.push(
      "",
      t.exportPdf.summaryCatHeading,
      ...report.categoryBreakdown.map(
        (item) =>
          `- ${getCategoryName(item.category)}: ${formatRupiah(item.total)} (${item.percentage.toFixed(1)}%)`
      )
    );

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success(t.exportPdf.summaryCopiedToast);
    } catch {
      toast.error(t.exportPdf.copyFailedToast);
    }
  };

  const overview = report.pocketOverview;
  const isOverAllocated = overview.unassigned < 0;

  return (
    <>
      <Button
        type="button"
        size="lg"
        onClick={() => setOpen(true)}
        className="w-full"
      >
        <FileText className="w-4 h-4" />
        {t.exportPdf.button}
      </Button>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="pt-1">
          {/* Pinned Header */}
          <div className="shrink-0 flex items-center justify-between px-5 pt-2 pb-3">
            <div>
              <DrawerTitle className="text-sm font-bold text-left">
                {t.exportPdf.previewTitle}
              </DrawerTitle>
              <DrawerDescription className="text-left mt-0.5">
                {pdfBase}.pdf
              </DrawerDescription>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground cursor-pointer touch-manipulation"
              aria-label={t.exportPdf.closePreviewAria}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Mini A4 Preview Card */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-4 text-zinc-900 space-y-4 text-[11px] shadow-xs">
              <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold">
                    {t.exportPdf.docSubtitle}
                  </p>
                  <p className="text-sm font-bold mt-0.5">{monthLabel}</p>
                  {filterDisplayName && (
                    <p className="text-[10px] text-zinc-500 mt-0.5">
                      {t.exportPdf.filterPocketLabel(filterDisplayName)}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-zinc-500">
                    {t.exportPdf.totalLabel}
                  </p>
                  <p className="text-sm font-bold tabular-nums">
                    {formatRupiah(report.totalAmount)}
                  </p>
                </div>
              </div>

              {focusedSummary ? (
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div>
                    <p className="text-zinc-500">{t.reports.pocketAllocated}</p>
                    <p className="font-semibold tabular-nums">
                      {formatRupiah(focusedSummary.available)}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">{t.exportPdf.colSpent}</p>
                    <p className="font-semibold tabular-nums">
                      {formatRupiah(focusedSummary.spent)}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">
                      {focusedSummary.remaining < 0
                        ? t.pockets.overBudgetLabel
                        : t.pockets.remainingLabel}
                    </p>
                    <p
                      className={`font-semibold tabular-nums ${
                        focusedSummary.remaining < 0 ? "text-red-600" : ""
                      }`}
                    >
                      {formatRupiah(Math.abs(focusedSummary.remaining))}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">
                      {t.exportPdf.transactionsLabel}
                    </p>
                    <p className="font-semibold tabular-nums">
                      {t.reports.timesUnit(report.txCount)}
                    </p>
                  </div>
                </div>
              ) : showAllPocketSection ? (
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div>
                    <p className="text-zinc-500">
                      {t.exportPdf.totalIncomeLabel}
                    </p>
                    <p className="font-semibold tabular-nums">
                      {formatRupiah(overview.totalIncome)}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">{t.exportPdf.avgPerDay}</p>
                    <p className="font-semibold tabular-nums">
                      {formatRupiah(report.avgPerDay)}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">
                      {t.exportPdf.transactionsLabel}
                    </p>
                    <p className="font-semibold tabular-nums">
                      {t.reports.timesUnit(report.txCount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">
                      {t.exportPdf.zeroSpendLabel}
                    </p>
                    <p className="font-semibold tabular-nums text-emerald-600">
                      {t.reports.daysUnit(report.zeroSpendCount)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-[10px]">
                  <div>
                    <p className="text-zinc-500">{t.exportPdf.avgPerDay}</p>
                    <p className="font-semibold tabular-nums">
                      {formatRupiah(report.avgPerDay)}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">
                      {t.exportPdf.transactionsLabel}
                    </p>
                    <p className="font-semibold tabular-nums">
                      {t.reports.timesUnit(report.txCount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">
                      {t.exportPdf.zeroSpendLabel}
                    </p>
                    <p className="font-semibold tabular-nums text-emerald-600">
                      {t.reports.daysUnit(report.zeroSpendCount)}
                    </p>
                  </div>
                </div>
              )}

              {showAllPocketSection && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                    {t.exportPdf.pocketSection}
                  </p>
                  <p className="text-[9.5px] text-zinc-500 tabular-nums">
                    {t.exportPdf.pocketOverviewLine(
                      formatRupiah(overview.totalIncome),
                      formatRupiah(overview.totalAllocated),
                      isOverAllocated
                        ? t.pockets.overAllocatedLabel
                        : t.pockets.unassignedLabel,
                      formatRupiah(Math.abs(overview.unassigned))
                    )}
                  </p>
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 text-zinc-500 text-left">
                        <th className="py-1 font-semibold">
                          {t.exportPdf.colPocket}
                        </th>
                        <th className="py-1 font-semibold text-right">
                          {t.exportPdf.colBudget}
                        </th>
                        <th className="py-1 font-semibold text-right">
                          {t.exportPdf.colSpent}
                        </th>
                        <th className="py-1 font-semibold text-right">
                          {t.exportPdf.colRemaining}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {overview.pocketSummaries.map((item) => {
                        const isOver = item.remaining < 0;
                        const tags: string[] = [];
                        if (item.pocket.rollover_enabled) {
                          tags.push(t.pockets.rolloverBadge);
                        }
                        if (!item.pocket.is_active) {
                          tags.push(t.pockets.archivedBadge);
                        }
                        return (
                          <tr key={item.pocket.id}>
                            <td className="py-1 pr-1.5 font-medium">
                              {item.pocket.name}
                              {tags.length > 0 ? ` (${tags.join(", ")})` : ""}
                            </td>
                            <td className="py-1 text-right tabular-nums text-zinc-500 whitespace-nowrap">
                              {formatRupiah(item.available)}
                            </td>
                            <td className="py-1 text-right tabular-nums whitespace-nowrap">
                              {formatRupiah(item.spent)}
                            </td>
                            <td
                              className={`py-1 pl-1.5 text-right tabular-nums font-semibold whitespace-nowrap ${
                                isOver ? "text-red-600" : ""
                              }`}
                            >
                              {isOver
                                ? `-${formatRupiah(Math.abs(item.remaining))}`
                                : formatRupiah(item.remaining)}
                            </td>
                          </tr>
                        );
                      })}
                      {overview.unassignedPocketTxCount > 0 && (
                        <tr>
                          <td className="py-1 pr-1.5 font-medium text-zinc-500">
                            {t.dashboard.noPocket}
                          </td>
                          <td className="py-1 text-right text-zinc-400">-</td>
                          <td className="py-1 text-right tabular-nums text-zinc-600 whitespace-nowrap">
                            {formatRupiah(overview.unassignedPocketSpent)}
                          </td>
                          <td className="py-1 pl-1.5 text-right text-zinc-400">
                            -
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                  {t.exportPdf.categorySection}
                </p>
                {report.categoryBreakdown.length === 0 ? (
                  <p className="text-zinc-400">
                    {t.exportPdf.noDataThisMonth}
                  </p>
                ) : (
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 text-zinc-500 text-left">
                        <th className="py-1 font-semibold">
                          {t.exportPdf.colCategory}
                        </th>
                        <th className="py-1 font-semibold text-right">
                          {t.exportPdf.colShare}
                        </th>
                        <th className="py-1 font-semibold text-right">
                          {t.exportPdf.colAmount}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {report.categoryBreakdown.map((item) => (
                        <tr key={item.category.id}>
                          <td className="py-1 font-medium">
                            {getCategoryName(item.category)}
                          </td>
                          <td className="py-1 text-right tabular-nums text-zinc-500">
                            {item.percentage.toFixed(1)}%
                          </td>
                          <td className="py-1 text-right font-semibold tabular-nums">
                            {formatRupiah(item.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                  {t.exportPdf.detailSection(report.txCount)}
                </p>
                {report.transactions.length === 0 ? (
                  <p className="text-zinc-400">
                    {t.exportPdf.noTransactions}
                  </p>
                ) : (
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 text-zinc-500 text-left">
                        <th className="py-1 font-semibold">
                          {t.exportPdf.colDate}
                        </th>
                        <th className="py-1 font-semibold">
                          {t.exportPdf.colNote}
                        </th>
                        <th className="py-1 font-semibold text-right">
                          {t.exportPdf.colAmount}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {report.transactions.slice(0, 15).map((tx) => {
                        const catLabel = getCategoryName(tx.category);
                        const pocketLabel = tx.pocket
                          ? tx.pocket.name
                          : t.dashboard.noPocket;
                        return (
                          <tr key={tx.id}>
                            <td className="py-1 pr-2 tabular-nums text-zinc-500 whitespace-nowrap">
                              {tx.transaction_date.slice(8, 10)}/
                              {tx.transaction_date.slice(5, 7)}
                            </td>
                            <td className="py-1 pr-2">
                              <span className="font-medium">
                                {tx.note?.trim() || catLabel}
                              </span>
                              <span className="text-zinc-400 ml-1">
                                ({showAllPocketSection
                                  ? `${catLabel} • ${pocketLabel}`
                                  : catLabel})
                              </span>
                            </td>
                            <td className="py-1 text-right font-semibold tabular-nums whitespace-nowrap">
                              {formatRupiah(tx.amount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
                {report.transactions.length > 15 && (
                  <p className="text-[10px] text-zinc-400 pt-1">
                    {t.exportPdf.moreTxNote(report.transactions.length - 15)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Pinned Export Actions Footer */}
          <div className="shrink-0 px-5 pt-3 border-t border-border/60 space-y-2">
            <Button
              type="button"
              size="lg"
              onClick={() => void handleShareOrSavePdf()}
              disabled={isExporting}
              className="w-full"
            >
              <Share className="w-4 h-4" />
              {isExporting ? t.exportPdf.preparing : t.exportPdf.shareOrSave}
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadCsv}
                className="w-full h-10"
              >
                <Download className="w-3.5 h-3.5" />
                {t.exportPdf.downloadCsv}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopySummary()}
                className="w-full h-10"
              >
                <Copy className="w-3.5 h-3.5" />
                {t.exportPdf.copySummary}
              </Button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
