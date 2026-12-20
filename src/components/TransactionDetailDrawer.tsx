"use client";

import { useState } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { useI18n } from "@/components/LanguageProvider";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { formatDateGroupHeader, formatRupiah, hexToRgba } from "@/lib/format";
import type { Transaction } from "@/lib/types";

interface TransactionDetailDrawerProps {
  transaction: Transaction | null;
  onClose: () => void;
}

export function TransactionDetailDrawer({
  transaction,
  onClose,
}: TransactionDetailDrawerProps) {
  const { getCategoryById, getPocketById, todayStr, openQuickAdd, deleteTransaction } =
    useExpenseStore();
  const { locale, t, getCategoryName } = useI18n();
  const [isDeleting, setIsDeleting] = useState(false);

  const category = transaction
    ? getCategoryById(transaction.category_id)
    : null;
  const pocket = transaction ? getPocketById(transaction.pocket_id) : null;
  const categoryLabel = category ? getCategoryName(category) : "";

  const handleEdit = () => {
    if (!transaction) return;
    const txToEdit = transaction;
    onClose();
    setTimeout(() => openQuickAdd(txToEdit), 120);
  };

  const handleDelete = async () => {
    if (!transaction) return;
    setIsDeleting(true);
    try {
      const ok = await deleteTransaction(transaction.id);
      if (ok) onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Drawer
      open={Boolean(transaction)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent className="px-5 pt-2 space-y-5">
        <div className="flex items-center justify-between">
          <DrawerTitle className="text-xs font-semibold text-muted-foreground">
            {t.detailDrawer.title}
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            {t.detailDrawer.srDescription}
          </DrawerDescription>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground cursor-pointer touch-manipulation"
            aria-label={t.detailDrawer.closeAria}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {transaction && category && (
          <>
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: hexToRgba(category.color, 0.14),
                  color: category.color,
                }}
              >
                <CategoryIcon icon={category.icon} className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold truncate">
                  {transaction.note?.trim() || categoryLabel}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {categoryLabel} •{" "}
                  {formatDateGroupHeader(
                    transaction.transaction_date,
                    todayStr,
                    locale
                  )}
                </p>
                {pocket && (
                  <span className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-secondary text-[10px] font-semibold text-foreground/80">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: pocket.color }}
                    />
                    {pocket.name}
                  </span>
                )}
              </div>
              <p className="text-lg font-bold tabular-nums shrink-0">
                {formatRupiah(transaction.amount)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleEdit}
                className="w-full"
              >
                <Pencil className="w-4 h-4" />
                {t.common.edit}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => void handleDelete()}
                disabled={isDeleting}
                className="w-full"
              >
                <Trash2 className="w-4 h-4" />
                {isDeleting ? t.common.deleting : t.common.delete}
              </Button>
            </div>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
