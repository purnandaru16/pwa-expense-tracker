import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatMonthLabel, formatRupiah } from "@/lib/format";
import type { MonthlyReportData } from "@/lib/types";

export function generateMonthlyReportPdf(report: MonthlyReportData): {
  doc: jsPDF;
  blob: Blob;
  filename: string;
} {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const monthLabel = formatMonthLabel(report.month);
  const filename = `Laporan_Pengeluaran_${report.month}.pdf`;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(113, 113, 122);
  doc.text("CATATUANG • LAPORAN PENGELUARAN", marginX, 18);

  doc.setFontSize(20);
  doc.setTextColor(9, 9, 11);
  doc.text(monthLabel, marginX, 27);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(113, 113, 122);
  doc.text("Total Pengeluaran", pageWidth - marginX, 18, { align: "right" });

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
    { label: "Rata-rata / Hari", value: formatRupiah(report.avgPerDay) },
    { label: "Total Transaksi", value: `${report.txCount} catatan` },
    { label: "Hari Zero-Spend", value: `${report.zeroSpendCount} hari` },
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

  // Section 1: Ringkasan per Kategori
  let currentY = 56;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(63, 63, 70);
  doc.text("RINGKASAN PER KATEGORI", marginX, currentY);

  autoTable(doc, {
    startY: currentY + 3,
    margin: { left: marginX, right: marginX },
    head: [["Kategori", "Transaksi", "Porsi", "Nominal"]],
    body:
      report.categoryBreakdown.length > 0
        ? report.categoryBreakdown.map((item) => [
            item.category.name,
            `${item.count}`,
            `${item.percentage.toFixed(1)}%`,
            formatRupiah(item.total),
          ])
        : [["Belum ada data", "-", "-", formatRupiah(0)]],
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

  // Section 2: Rincian Transaksi
  currentY = lastTableEndY + 12;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(63, 63, 70);
  doc.text(`RINCIAN TRANSAKSI (${report.txCount})`, marginX, currentY);

  autoTable(doc, {
    startY: currentY + 3,
    margin: { left: marginX, right: marginX },
    head: [["Tanggal", "Kategori", "Catatan", "Nominal"]],
    body:
      report.transactions.length > 0
        ? report.transactions.map((tx) => [
            `${tx.transaction_date.slice(8, 10)}/${tx.transaction_date.slice(5, 7)}/${tx.transaction_date.slice(0, 4)}`,
            tx.category.name,
            tx.note?.trim() || tx.category.name,
            formatRupiah(tx.amount),
          ])
        : [["-", "-", "Belum ada transaksi bulan ini", formatRupiah(0)]],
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
  const generatedLabel = `Dibuat dengan CatatUang PWA • ${new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date())}`;

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(161, 161, 170);
    doc.text(generatedLabel, marginX, pageHeight - 10);
    doc.text(`Halaman ${i} / ${pageCount}`, pageWidth - marginX, pageHeight - 10, {
      align: "right",
    });
  }

  const blob = doc.output("blob");
  return { doc, blob, filename };
}
