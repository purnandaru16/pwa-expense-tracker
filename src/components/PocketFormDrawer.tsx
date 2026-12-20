"use client";

import { useEffect, useState } from "react";
import { Trash2, X } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  CATEGORY_COLOR_OPTIONS,
  POCKET_ICON_OPTIONS,
} from "@/lib/constants";
import type { BudgetPocket } from "@/lib/types";

interface PocketFormDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPocket: BudgetPocket | null;
}

export function PocketFormDrawer({
  open,
  onOpenChange,
  editingPocket,
}: PocketFormDrawerProps) {
  const { createPocket, updatePocket, deletePocket } = useExpenseStore();
  const { t } = useI18n();

  const [name, setName] = useState("");
  const [icon, setIcon] = useState<string>(POCKET_ICON_OPTIONS[0]);
  const [color, setColor] = useState<string>(CATEGORY_COLOR_OPTIONS[0]);
  const [rolloverEnabled, setRolloverEnabled] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingPocket) {
      setName(editingPocket.name);
      setIcon(editingPocket.icon);
      setColor(editingPocket.color);
      setRolloverEnabled(editingPocket.rollover_enabled);
    } else {
      setName("");
      setIcon("wallet");
      setColor("#F97316");
      setRolloverEnabled(false); // Default = Reset monthly
    }
  }, [open, editingPocket]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        name: name.trim(),
        icon,
        color,
        rollover_enabled: rolloverEnabled,
      };
      const ok = editingPocket
        ? await updatePocket(editingPocket.id, payload)
        : await createPocket(payload);
      if (ok) onOpenChange(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingPocket) return;
    const ok = await deletePocket(editingPocket.id);
    if (ok) onOpenChange(false);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="pt-1">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between px-5 pt-2 pb-3">
          <div>
            <DrawerTitle className="text-sm font-bold text-left">
              {editingPocket
                ? t.pockets.pocketEditTitle
                : t.pockets.pocketAddTitle}
            </DrawerTitle>
            <DrawerDescription className="text-left mt-0.5">
              {t.pockets.pocketDrawerDesc}
            </DrawerDescription>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="p-1.5 rounded-full bg-secondary text-muted-foreground hover:text-foreground cursor-pointer touch-manipulation"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-1 pb-4 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-muted-foreground">
              {t.pockets.pocketNameLabel}
            </label>
            <Input
              type="text"
              data-vaul-no-drag
              enterKeyHint="done"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
              }}
              placeholder={t.pockets.pocketNamePlaceholder}
              maxLength={50}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-muted-foreground">
              {t.pockets.pocketIconLabel}
            </label>
            <div className="grid grid-cols-7 gap-2">
              {POCKET_ICON_OPTIONS.map((iconKey) => {
                const active = icon === iconKey;
                return (
                  <button
                    key={iconKey}
                    type="button"
                    onClick={() => setIcon(iconKey)}
                    className={`h-10 rounded-xl flex items-center justify-center border transition-all cursor-pointer touch-manipulation ${
                      active
                        ? "border-transparent text-white shadow-xs"
                        : "bg-secondary/60 border-border text-muted-foreground hover:text-foreground"
                    }`}
                    style={active ? { backgroundColor: color } : undefined}
                    aria-label={t.settings.pickIconAria(iconKey)}
                  >
                    <CategoryIcon icon={iconKey} className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-muted-foreground">
              {t.pockets.pocketColorLabel}
            </label>
            <div className="flex flex-wrap gap-2.5 py-1.5 px-1">
              {CATEGORY_COLOR_OPTIONS.map((hex) => {
                const active = color === hex;
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColor(hex)}
                    style={{ backgroundColor: hex }}
                    className={`w-8 h-8 rounded-full transition-transform cursor-pointer touch-manipulation ${
                      active
                        ? "ring-2 ring-offset-2 ring-foreground scale-110 ring-offset-card"
                        : "opacity-80 hover:opacity-100"
                    }`}
                    aria-label={t.settings.pickColorAria(hex)}
                  />
                );
              })}
            </div>
          </div>

          {/* Per-Pocket Reset vs Rollover Toggle */}
          <div className="rounded-2xl border border-border bg-secondary/40 p-3.5 flex items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-semibold">{t.pockets.rolloverLabel}</p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {t.pockets.rolloverDesc}
              </p>
            </div>
            <Switch
              checked={rolloverEnabled}
              onCheckedChange={setRolloverEnabled}
              aria-label={t.pockets.rolloverLabel}
            />
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 px-5 pt-3 border-t border-border/60 space-y-2">
          <Button
            type="button"
            size="lg"
            onClick={() => void handleSave()}
            disabled={isSaving || !name.trim()}
            className="w-full"
          >
            {isSaving ? t.common.saving : t.pockets.pocketSaveBtn}
          </Button>
          {editingPocket && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleDelete()}
              className="w-full"
            >
              <Trash2 className="w-4 h-4" />
              {t.pockets.pocketDeleteBtn}
            </Button>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
