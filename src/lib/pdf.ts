import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatMonthLabel, formatRupiah } from "@/lib/format";
import {
  localizeCategoryName,
  translations,
  type Locale,
} from "@/lib/i18n";
import type { MonthlyReportData } from "@/lib/types";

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
  const marginX = 14;
  const monthLabel = formatMonthLabel(report.month, locale);
  const filename = `${t.exportPdf.filenamePrefix}_${report.month}.pdf`;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(113, 113, 122);
  doc.text(t.exportPdf.docHeader, marginX, 18);

  doc.setFontSize(20);
  doc.setTextColor(9, 9, 11);
  doc.text(monthLabel, marginX, 27);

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
  doc.setDrawColor(228, 228, 231);
  doc.setLineWidth(0.4);
  doc.line(marginX, 32, pageWidth - marginX, 32);

  // KPI summary row
  const kpiY = 40;
  const kpiItems = [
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
  const colW = (pageWidth - marginX * 2) / 3;
  kpiItems.forEach((item, idx) => {
    const x = marginX + colW * idx;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(113, 113, 122);
    doc.text(item.label, x, kpiY);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(9, 9, 11);
    doc.text(item.value, x, kpiY + 6);
  });

  // Section 1: Category Summary
  let currentY = 56;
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

  const lastTableEndY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? currentY + 25;

  // Section 2: Transaction Details
  currentY = lastTableEndY + 12;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(63, 63, 70);
  doc.text(t.exportPdf.detailSection(report.txCount), marginX, currentY);

  autoTable(doc, {
    startY: currentY + 3,
    margin: { left: marginX, right: marginX },
    head: [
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
            return [
              `${tx.transaction_date.slice(8, 10)}/${tx.transaction_date.slice(5, 7)}/${tx.transaction_date.slice(0, 4)}`,
              catLabel,
              tx.note?.trim() || catLabel,
              formatRupiah(tx.amount),
            ];
          })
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
    columnStyles: {
      0: { cellWidth: 24 },
      1: { cellWidth: 34 },
      3: { halign: "right", fontStyle: "bold", cellWidth: 30 },
    },
  });

  // Footer with page numbers
  const pageCount = doc.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();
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
