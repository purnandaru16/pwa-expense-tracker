import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatMonthLabel, formatRupiah } from "@/lib/format";
import {
  localizeCategoryName,
  translations,
  type Locale,
} from "@/lib/i18n";
import type { MonthlyReportData } from "@/lib/types";

export function buildReportFilenameBase(
  prefix: string,
  report: MonthlyReportData,
  locale: Locale = "id"
): string {
  const base = `${prefix}_${report.month}`;
  if (report.pocketFilter === "all") return base;

  const rawName =
    report.pocketFilter === "unassigned"
      ? translations[locale].dashboard.noPocket
      : report.selectedPocket?.name ?? "";

  const slug = rawName
    .normalize("NFKD")
    .replace(/[^\x00-\x7F]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);

  return slug ? `${base}_${slug}` : base;
}

export function generateMonthlyReportPdf(
  report: MonthlyReportData,
  locale: Locale = "id"
): {
  doc: jsPDF;
  blob: Blob;
  filename: string;
} {
  const t = translations[locale];
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const monthLabel = formatMonthLabel(report.month, locale);
  const filename = `${buildReportFilenameBase(
    t.exportPdf.filenamePrefix,
    report,
    locale
  )}.pdf`;

  const showAllPocketSection =
    report.pocketFilter === "all" && report.hasPocketData;
  const filterDisplayName =
    report.pocketFilter === "unassigned"
      ? t.dashboard.noPocket
      : report.selectedPocket?.name ?? null;

  const getLastAutoTableFinalY = (fallback: number) =>
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? fallback;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(113, 113, 122);
  doc.text(t.exportPdf.docHeader, marginX, 18);

  doc.setFontSize(20);
  doc.setTextColor(9, 9, 11);
  doc.text(monthLabel, marginX, 27);

  if (filterDisplayName) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(113, 113, 122);
    doc.text(t.exportPdf.filterPocketLabel(filterDisplayName), marginX, 33);
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(113, 113, 122);
  doc.text(t.exportPdf.totalLabel, pageWidth - marginX, 18, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(9, 9, 11);
  doc.text(formatRupiah(report.totalAmount), pageWidth - marginX, 27, {
    align: "right",
  });

  // Divider line
  const dividerY = filterDisplayName ? 37 : 32;
  doc.setDrawColor(228, 228, 231);
  doc.setLineWidth(0.4);
  doc.line(marginX, dividerY, pageWidth - marginX, dividerY);

  // KPI summary row
  const kpiY = filterDisplayName ? 45 : 40;
  const focusedSummary = report.selectedPocketSummary;
  const kpiItems: Array<{
    label: string;
    value: string;
    valueColor?: [number, number, number];
  }> = focusedSummary
    ? [
        {
          label: t.reports.pocketAllocated,
          value: formatRupiah(focusedSummary.available),
        },
        {
          label: t.exportPdf.colSpent,
          value: formatRupiah(focusedSummary.spent),
        },
        {
          label:
            focusedSummary.remaining < 0
              ? t.pockets.overBudgetLabel
              : t.pockets.remainingLabel,
          value: formatRupiah(Math.abs(focusedSummary.remaining)),
          valueColor:
            focusedSummary.remaining < 0 ? [220, 38, 38] : [9, 9, 11],
        },
        {
          label: t.exportPdf.transactionsLabel,
          value: t.reports.txCountLabel(report.txCount),
        },
      ]
    : showAllPocketSection
    ? [
        {
          label: t.exportPdf.totalIncomeLabel,
          value: formatRupiah(report.pocketOverview.totalIncome),
        },
        { label: t.exportPdf.avgPerDay, value: formatRupiah(report.avgPerDay) },
        {
          label: t.exportPdf.transactionsLabel,
          value: t.reports.txCountLabel(report.txCount),
        },
        {
          label: t.exportPdf.zeroSpendLabel,
          value: t.reports.daysUnit(report.zeroSpendCount),
        },
      ]
    : [
        { label: t.exportPdf.avgPerDay, value: formatRupiah(report.avgPerDay) },
        {
          label: t.exportPdf.transactionsLabel,
          value: t.reports.txCountLabel(report.txCount),
        },
        {
          label: t.exportPdf.zeroSpendLabel,
          value: t.reports.daysUnit(report.zeroSpendCount),
        },
      ];

  const colW = (pageWidth - marginX * 2) / kpiItems.length;
  kpiItems.forEach((item, idx) => {
    const x = marginX + colW * idx;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(113, 113, 122);
    doc.text(item.label, x, kpiY);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(kpiItems.length === 4 ? 10 : 11);
    const [r, g, b] = item.valueColor ?? [9, 9, 11];
    doc.setTextColor(r, g, b);
    doc.text(item.value, x, kpiY + 6);
  });

  let currentY = filterDisplayName ? 61 : 56;
  const ensureSpace = (neededHeight: number) => {
    if (currentY + neededHeight > pageHeight - 18) {
      doc.addPage();
      currentY = 18;
    }
  };

  // Section 1: Budget Pockets Summary (only when viewing All with pocket data)
  if (showAllPocketSection) {
    ensureSpace(28);
    const overview = report.pocketOverview;
    const isOverAllocated = overview.unassigned < 0;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(63, 63, 70);
    doc.text(t.exportPdf.pocketSection, marginX, currentY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(113, 113, 122);
    doc.text(
      t.exportPdf.pocketOverviewLine(
        formatRupiah(overview.totalIncome),
        formatRupiah(overview.totalAllocated),
        isOverAllocated
          ? t.pockets.overAllocatedLabel
          : t.pockets.unassignedLabel,
        formatRupiah(Math.abs(overview.unassigned))
      ),
      marginX,
      currentY + 5
    );

    const rowIsOver: boolean[] = [];
    const pocketRows: string[][] = overview.pocketSummaries.map((item) => {
      const tags: string[] = [];
      if (item.pocket.rollover_enabled) tags.push(t.pockets.rolloverBadge);
      if (!item.pocket.is_active) tags.push(t.pockets.archivedBadge);
      const baseName =
        tags.length > 0
          ? `${item.pocket.name} (${tags.join(", ")})`
          : item.pocket.name;
      const nameCell =
        item.pocket.rollover_enabled && item.carryOver !== 0
          ? `${baseName}\n${
              item.carryOver > 0
                ? t.exportPdf.carryOverBreakdown(
                    formatRupiah(item.allocated),
                    formatRupiah(item.carryOver)
                  )
                : t.exportPdf.carryOverBreakdownNeg(
                    formatRupiah(item.allocated),
                    formatRupiah(Math.abs(item.carryOver))
                  )
            }`
          : baseName;

      const isOver = item.remaining < 0;
      rowIsOver.push(isOver);
      const remainingStr = isOver
        ? `-${formatRupiah(Math.abs(item.remaining))}`
        : formatRupiah(item.remaining);

      return [
        nameCell,
        formatRupiah(item.available),
        formatRupiah(item.spent),
        remainingStr,
        `${Math.round(item.percentage)}%`,
      ];
    });

    if (overview.unassignedPocketTxCount > 0) {
      rowIsOver.push(false);
      pocketRows.push([
        t.dashboard.noPocket,
        "-",
        formatRupiah(overview.unassignedPocketSpent),
        "-",
        "-",
      ]);
    }

    autoTable(doc, {
      startY: currentY + 8,
      margin: { left: marginX, right: marginX },
      head: [
        [
          t.exportPdf.colPocket,
          t.exportPdf.colBudget,
          t.exportPdf.colSpent,
          t.exportPdf.colRemaining,
          t.exportPdf.colUsed,
        ],
      ],
      body:
        pocketRows.length > 0
          ? pocketRows
          : [[t.exportPdf.noDataThisMonth, "-", "-", "-", "-"]],
      theme: "plain",
      styles: {
        fontSize: 8.5,
        cellPadding: { top: 2.4, bottom: 2.4, left: 2, right: 2 },
        textColor: [24, 24, 27],
        lineColor: [244, 244, 245],
        lineWidth: { bottom: 0.25 },
      },
      headStyles: {
        fontStyle: "bold",
        textColor: [113, 113, 122],
        fillColor: [250, 250, 250],
        lineColor: [228, 228, 231],
        lineWidth: { bottom: 0.4 },
      },
      columnStyles: {
        1: { halign: "right", cellWidth: 32 },
        2: { halign: "right", cellWidth: 32 },
        3: { halign: "right", cellWidth: 32 },
        4: { halign: "right", cellWidth: 18 },
      },
      didParseCell: (data) => {
        if (
          data.section === "body" &&
          data.column.index === 3 &&
          rowIsOver[data.row.index]
        ) {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.fontStyle = "bold";
        }
      },
    });

    currentY = getLastAutoTableFinalY(currentY + 28) + 12;
  }

  // Section 2: Category Summary
  ensureSpace(28);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(63, 63, 70);
  doc.text(t.exportPdf.categorySection, marginX, currentY);

  autoTable(doc, {
    startY: currentY + 3,
    margin: { left: marginX, right: marginX },
    head: [
      [
        t.exportPdf.colCategory,
        t.exportPdf.colTx,
        t.exportPdf.colShare,
        t.exportPdf.colAmount,
      ],
    ],
    body:
      report.categoryBreakdown.length > 0
        ? report.categoryBreakdown.map((item) => [
            localizeCategoryName(item.category, locale),
            `${item.count}`,
            `${item.percentage.toFixed(1)}%`,
            formatRupiah(item.total),
          ])
        : [[t.exportPdf.noDataThisMonth, "-", "-", formatRupiah(0)]],
    theme: "plain",
    styles: {
      fontSize: 9,
      cellPadding: { top: 2.5, bottom: 2.5, left: 2, right: 2 },
      textColor: [24, 24, 27],
      lineColor: [244, 244, 245],
      lineWidth: { bottom: 0.25 },
    },
    headStyles: {
      fontStyle: "bold",
      textColor: [113, 113, 122],
      fillColor: [250, 250, 250],
      lineColor: [228, 228, 231],
      lineWidth: { bottom: 0.4 },
    },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right", fontStyle: "bold" },
    },
  });

  currentY = getLastAutoTableFinalY(currentY + 25) + 12;

  // Section 3: Transaction Details
  ensureSpace(28);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(63, 63, 70);
  doc.text(t.exportPdf.detailSection(report.txCount), marginX, currentY);

  autoTable(doc, {
    startY: currentY + 3,
    margin: { left: marginX, right: marginX },
    head: showAllPocketSection
      ? [
          [
            t.exportPdf.colDate,
            t.exportPdf.colCategory,
            t.exportPdf.colPocket,
            t.exportPdf.colNote,
            t.exportPdf.colAmount,
          ],
        ]
      : [
          [
            t.exportPdf.colDate,
            t.exportPdf.colCategory,
            t.exportPdf.colNote,
            t.exportPdf.colAmount,
          ],
        ],
    body:
      report.transactions.length > 0
        ? report.transactions.map((tx) => {
            const catLabel = localizeCategoryName(tx.category, locale);
            const dateLabel = `${tx.transaction_date.slice(8, 10)}/${tx.transaction_date.slice(5, 7)}/${tx.transaction_date.slice(0, 4)}`;
            const noteLabel = tx.note?.trim() || catLabel;
            const amountLabel = formatRupiah(tx.amount);
            if (showAllPocketSection) {
              const pocketLabel = tx.pocket
                ? tx.pocket.name
                : t.dashboard.noPocket;
              return [dateLabel, catLabel, pocketLabel, noteLabel, amountLabel];
            }
            return [dateLabel, catLabel, noteLabel, amountLabel];
          })
        : showAllPocketSection
        ? [["-", "-", "-", t.exportPdf.noTransactions, formatRupiah(0)]]
        : [["-", "-", t.exportPdf.noTransactions, formatRupiah(0)]],
    theme: "plain",
    styles: {
      fontSize: 8.5,
      cellPadding: { top: 2.2, bottom: 2.2, left: 2, right: 2 },
      textColor: [24, 24, 27],
      lineColor: [244, 244, 245],
      lineWidth: { bottom: 0.25 },
    },
    headStyles: {
      fontStyle: "bold",
      textColor: [113, 113, 122],
      fillColor: [250, 250, 250],
      lineColor: [228, 228, 231],
      lineWidth: { bottom: 0.4 },
    },
    columnStyles: showAllPocketSection
      ? {
          0: { cellWidth: 22 },
          1: { cellWidth: 32 },
          2: { cellWidth: 32 },
          4: { halign: "right", fontStyle: "bold", cellWidth: 28 },
        }
      : {
          0: { cellWidth: 24 },
          1: { cellWidth: 34 },
          3: { halign: "right", fontStyle: "bold", cellWidth: 30 },
        },
  });

  // Footer with page numbers
  const pageCount = doc.getNumberOfPages();
  const generatedLabel = `${t.exportPdf.footerMadeWith} • ${new Intl.DateTimeFormat(
    locale === "en" ? "en-US" : "id-ID",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  ).format(new Date())}`;

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(161, 161, 170);
    doc.text(generatedLabel, marginX, pageHeight - 10);
    doc.text(
      t.exportPdf.footerPage(i, pageCount),
      pageWidth - marginX,
      pageHeight - 10,
      { align: "right" }
    );
  }

  const blob = doc.output("blob");
  return { doc, blob, filename };
}
