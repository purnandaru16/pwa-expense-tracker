"use client";

import { useState } from "react";
import { Copy, Download, FileText, Share, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { formatMonthLabel, formatRupiah } from "@/lib/format";
import { generateMonthlyReportPdf } from "@/lib/pdf";
import type { MonthlyReportData } from "@/lib/types";

interface ExportPdfBtnProps {
  report: MonthlyReportData;
}

export function ExportPdfBtn({ report }: ExportPdfBtnProps) {
  const [open, setOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const monthLabel = formatMonthLabel(report.month);

  const handleShareOrSavePdf = async () => {
    setIsExporting(true);
    try {
      const { doc, blob, filename } = generateMonthlyReportPdf(report);
      const pdfFile = new File([blob], filename, { type: "application/pdf" });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        try {
          await navigator.share({
            files: [pdfFile],
            title: `Laporan Pengeluaran ${monthLabel}`,
            text: `Ringkasan pengeluaran ${monthLabel}: ${formatRupiah(report.totalAmount)}`,
          });
          toast.success("PDF siap dibagikan");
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
      toast.success(`${filename} berhasil diunduh`);
      setOpen(false);
    } catch {
      toast.error("Gagal membuat file PDF");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadCsv = () => {
    const header = "Tanggal,Kategori,Catatan,Nominal\n";
    const rows = report.transactions
      .map((tx) => {
        const note = (tx.note?.trim() || tx.category.name).replace(/"/g, '""');
        const catName = tx.category.name.replace(/"/g, '""');
        return `${tx.transaction_date},"${catName}","${note}",${tx.amount}`;
      })
      .join("\n");

    const blob = new Blob([`\uFEFF${header}${rows}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Laporan_Pengeluaran_${report.month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Laporan_${report.month}.csv diunduh`);
  };

  const handleCopySummary = async () => {
    const lines = [
      `Laporan Pengeluaran — ${monthLabel}`,
      `Total: ${formatRupiah(report.totalAmount)} (${report.txCount} transaksi)`,
      `Rata-rata/hari: ${formatRupiah(report.avgPerDay)}`,
      `Hari Zero-Spend: ${report.zeroSpendCount} hari`,
      "",
      "Ringkasan Kategori:",
      ...report.categoryBreakdown.map(
        (item) =>
          `- ${item.category.name}: ${formatRupiah(item.total)} (${item.percentage.toFixed(1)}%)`
      ),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      toast.success("Ringkasan disalin ke clipboard");
    } catch {
      toast.error("Tidak dapat menyalin teks");
    }
  };

  return (
    <>
      <Button
        type="button"
        size="lg"
        onClick={() => setOpen(true)}
        className="w-full"
      >
        <FileText className="w-4 h-4" />
        Export Laporan PDF
      </Button>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="pt-1">
          {/* Pinned Header */}
          <div className="shrink-0 flex items-center justify-between px-5 pt-2 pb-3">
            <div>
              <DrawerTitle className="text-sm font-bold text-left">
                Pratinjau Laporan PDF
              </DrawerTitle>
              <DrawerDescription className="text-left mt-0.5">
                Laporan_Pengeluaran_{report.month}.pdf
              </DrawerDescription>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground cursor-pointer touch-manipulation"
              aria-label="Tutup pratinjau PDF"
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
                  Laporan Pengeluaran
                </p>
                <p className="text-sm font-bold mt-0.5">{monthLabel}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-zinc-500">Total</p>
                <p className="text-sm font-bold tabular-nums">
                  {formatRupiah(report.totalAmount)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[10px]">
              <div>
                <p className="text-zinc-500">Rata-rata / Hari</p>
                <p className="font-semibold tabular-nums">
                  {formatRupiah(report.avgPerDay)}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Transaksi</p>
                <p className="font-semibold tabular-nums">
                  {report.txCount} kali
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Zero-Spend</p>
                <p className="font-semibold tabular-nums text-emerald-600">
                  {report.zeroSpendCount} hari
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                Ringkasan per Kategori
              </p>
              {report.categoryBreakdown.length === 0 ? (
                <p className="text-zinc-400">Belum ada data bulan ini.</p>
              ) : (
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 text-zinc-500 text-left">
                      <th className="py-1 font-semibold">Kategori</th>
                      <th className="py-1 font-semibold text-right">Porsi</th>
                      <th className="py-1 font-semibold text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {report.categoryBreakdown.map((item) => (
                      <tr key={item.category.id}>
                        <td className="py-1 font-medium">
                          {item.category.name}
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
                Rincian Transaksi ({report.txCount})
              </p>
              {report.transactions.length === 0 ? (
                <p className="text-zinc-400">Belum ada transaksi.</p>
              ) : (
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 text-zinc-500 text-left">
                      <th className="py-1 font-semibold">Tgl</th>
                      <th className="py-1 font-semibold">Catatan</th>
                      <th className="py-1 font-semibold text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {report.transactions.slice(0, 15).map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-1 pr-2 tabular-nums text-zinc-500 whitespace-nowrap">
                          {tx.transaction_date.slice(8, 10)}/
                          {tx.transaction_date.slice(5, 7)}
                        </td>
                        <td className="py-1 pr-2">
                          <span className="font-medium">
                            {tx.note?.trim() || tx.category.name}
                          </span>
                          <span className="text-zinc-400 ml-1">
                            ({tx.category.name})
                          </span>
                        </td>
                        <td className="py-1 text-right font-semibold tabular-nums whitespace-nowrap">
                          {formatRupiah(tx.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {report.transactions.length > 15 && (
                <p className="text-[10px] text-zinc-400 pt-1">
                  + {report.transactions.length - 15} transaksi lainnya akan
                  tercetak di PDF.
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
              {isExporting ? "Menyiapkan PDF..." : "Bagikan / Simpan PDF"}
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
                Unduh CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopySummary()}
                className="w-full h-10"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin Ringkasan
              </Button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
