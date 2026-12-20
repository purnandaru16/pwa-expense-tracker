"use client";

import { useState } from "react";
import { useI18n } from "@/components/LanguageProvider";
import { formatRupiah } from "@/lib/format";
import type { CategoryBreakdownItem } from "@/lib/types";

interface CategoryBarProps {
  items: CategoryBreakdownItem[];
  selectedCategoryId?: number | null;
  onSelectCategory?: (categoryId: number | null) => void;
  showLegend?: boolean;
  hintText?: string;
}

export function CategoryBar({
  items,
  selectedCategoryId = null,
  onSelectCategory,
  showLegend = false,
  hintText,
}: CategoryBarProps) {
  const { t, getCategoryName } = useI18n();
  const [hoveredCatId, setHoveredCatId] = useState<number | null>(null);

  const activeFocusId = hoveredCatId ?? selectedCategoryId;
  const activeItem = activeFocusId
    ? items.find((i) => i.category.id === activeFocusId) ?? null
    : null;

  const handleToggle = (catId: number) => {
    if (onSelectCategory) {
      onSelectCategory(selectedCategoryId === catId ? null : catId);
    } else {
      setHoveredCatId((prev) => (prev === catId ? null : catId));
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Horizontal Stacked Bar ala Dime */}
      <div className="w-full h-2.5 rounded-full overflow-hidden flex gap-[2px] p-[1px] bg-secondary">
        {items.length > 0 ? (
          items.map((item) => {
            const catLabel = getCategoryName(item.category);
            const isDimmed =
              activeFocusId !== null && activeFocusId !== item.category.id;
            return (
              <button
                key={item.category.id}
                type="button"
                onMouseEnter={() => setHoveredCatId(item.category.id)}
                onMouseLeave={() => setHoveredCatId(null)}
                onClick={() => handleToggle(item.category.id)}
                style={{
                  width: `${Math.max(item.percentage, 3)}%`,
                  backgroundColor: item.category.color,
                  opacity: isDimmed ? 0.3 : 1,
                }}
                className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-200 cursor-pointer touch-manipulation"
                aria-label={`${catLabel}: ${formatRupiah(item.total)}`}
                title={`${catLabel}: ${formatRupiah(item.total)}`}
              />
            );
          })
        ) : (
          <div className="w-full h-full rounded-full bg-zinc-300/50 dark:bg-zinc-800" />
        )}
      </div>

      {/* Tooltip / Status Line */}
      <div className="min-h-5 flex items-center justify-center gap-2">
        {activeItem ? (
          <div className="inline-flex flex-wrap items-center justify-center gap-1.5 text-xs font-medium tabular-nums">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: activeItem.category.color }}
            />
            <span>{getCategoryName(activeItem.category)}</span>
            <span className="text-muted-foreground">•</span>
            <span className="font-semibold">
              {formatRupiah(activeItem.total)}
            </span>
            <span className="text-muted-foreground">
              ({activeItem.percentage.toFixed(0)}%)
            </span>
            {onSelectCategory && selectedCategoryId === activeItem.category.id && (
              <button
                type="button"
                onClick={() => onSelectCategory(null)}
                className="ml-1 text-[11px] font-semibold text-foreground underline underline-offset-2 cursor-pointer"
              >
                {t.common.resetFilter}
              </button>
            )}
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            {items.length > 0
              ? hintText ?? t.categoryBar.hint
              : t.categoryBar.emptyMonth}
          </p>
        )}
      </div>

      {/* Optional compact legend pills */}
      {showLegend && items.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5 pt-0.5">
          {items.slice(0, 6).map((item) => {
            const isSelected = selectedCategoryId === item.category.id;
            return (
              <button
                key={item.category.id}
                type="button"
                onClick={() => handleToggle(item.category.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer touch-manipulation ${
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-foreground/80 border-border hover:bg-secondary"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isSelected
                      ? "currentColor"
                      : item.category.color,
                  }}
                />
                <span>{getCategoryName(item.category)}</span>
                <span className="tabular-nums opacity-70">
                  {Math.round(item.percentage)}%
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
