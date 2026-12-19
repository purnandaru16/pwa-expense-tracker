"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, Home, Plus, Settings } from "lucide-react";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";

const NAV_ITEMS = [
  { href: "/", label: "Transaksi", icon: Home },
  { href: "/reports", label: "Laporan", icon: ChartColumn },
  { href: "/settings", label: "Pengaturan", icon: Settings },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const { openQuickAdd } = useExpenseStore();

  if (pathname.startsWith("/login")) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 pointer-events-none">
      <div className="mx-auto w-full max-w-[460px]">
        {/* Floating monochrome '+ Catat' pill centered above tabs */}
        <div className="flex justify-center mb-2.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => openQuickAdd(null)}
            className="h-12 px-7 rounded-full bg-primary text-primary-foreground shadow-lg shadow-zinc-950/20 dark:shadow-black/50 flex items-center gap-1.5 font-semibold text-sm transition-transform active:scale-95 hover:opacity-95 cursor-pointer touch-manipulation"
            aria-label="Catat Pengeluaran Baru"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Catat</span>
          </button>
        </div>

        {/* Frosted 3-tab Bottom Bar */}
        <nav
          aria-label="Navigasi Utama"
          className="pointer-events-auto border-t border-border/80 bg-background/90 backdrop-blur-xl px-6 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-around"
        >
          {NAV_ITEMS.map((item) => {
            const IconComp = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors touch-manipulation ${
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground/80"
                }`}
              >
                <IconComp
                  className={`w-5 h-5 ${
                    isActive ? "stroke-[2.25]" : "stroke-[1.75]"
                  }`}
                />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
