"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCircle2, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import { useExpenseStore } from "@/components/ExpenseStoreProvider";
import { usePwa } from "@/components/PwaProvider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { REMINDER_TIME_OPTIONS } from "@/lib/constants";

const REMINDER_PREF_KEY = "catatuang_reminder_pref_v1";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

interface PushPreviewBanner {
  skipped: boolean;
  title: string;
  body: string;
}

export function PushToggle() {
  const { mode, hasTodayTransaction, isTodayZeroSpend } = useExpenseStore();
  const { platform, isStandalone } = usePwa();
  const [enabled, setEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState<string>("20:30");
  const [isBusy, setIsBusy] = useState(false);
  const [previewBanner, setPreviewBanner] = useState<PushPreviewBanner | null>(
    null
  );

  const isIosNonStandalone = platform === "ios" && !isStandalone;
  const isStandaloneIosSafari = platform === "ios" && isStandalone;

  useEffect(() => {
    // Load saved reminder preference (time & demo toggle state)
    try {
      const saved = window.localStorage.getItem(REMINDER_PREF_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          enabled?: boolean;
          time?: string;
        };
        if (parsed.time) setReminderTime(parsed.time);
        if (mode === "demo" && typeof parsed.enabled === "boolean") {
          setEnabled(parsed.enabled);
        }
      }
    } catch {
      // Ignore storage error
    }

    // Check active PushManager subscription when supported
    if (
      mode === "supabase" &&
      "serviceWorker" in navigator &&
      "PushManager" in window
    ) {
      navigator.serviceWorker
        .getRegistration("/sw.js")
        .then((reg) => reg?.pushManager.getSubscription())
        .then((sub) => setEnabled(Boolean(sub)))
        .catch(() => {});
    }
  }, [mode]);

  useEffect(() => {
    if (!previewBanner) return;
    const t = setTimeout(() => setPreviewBanner(null), 5000);
    return () => clearTimeout(t);
  }, [previewBanner]);

  const savePref = (nextEnabled: boolean, nextTime: string) => {
    try {
      window.localStorage.setItem(
        REMINDER_PREF_KEY,
        JSON.stringify({ enabled: nextEnabled, time: nextTime })
      );
    } catch {
      // Ignore
    }
  };

  // Must invoke Notification.requestPermission() synchronously within click gesture for iOS 16.4+
  const handleToggle = async () => {
    if (isBusy) return;
    const nextEnabled = !enabled;

    if (mode === "demo") {
      setEnabled(nextEnabled);
      savePref(nextEnabled, reminderTime);
      toast.success(
        nextEnabled
          ? "Smart Reminder (Simulasi) aktif"
          : "Smart Reminder dinonaktifkan"
      );
      return;
    }

    if (nextEnabled) {
      if (typeof Notification === "undefined") {
        toast.error("Browser ini belum mendukung Web Push Notification.");
        return;
      }

      if (isIosNonStandalone) {
        toast.error(
          "Tambahkan ke Home Screen terlebih dahulu via Safari → Share → Add to Home Screen."
        );
        return;
      }

      setIsBusy(true);
      try {
        // Direct user gesture call required by iOS Safari 16.4+
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          toast.error("Izin notifikasi ditolak di pengaturan perangkat.");
          return;
        }

        const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (!vapidKey) {
          toast.error("NEXT_PUBLIC_VAPID_PUBLIC_KEY belum dikonfigurasi.");
          return;
        }

        if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
          toast.error("Perangkat tidak mendukung PushManager.");
          return;
        }

        const reg = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;

        const subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
        });

        const res = await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(subscription.toJSON()),
        });

        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          toast.error(data.error ?? "Gagal menyimpan langganan notifikasi.");
          return;
        }

        setEnabled(true);
        savePref(true, reminderTime);
        toast.success("Smart Reminder harian diaktifkan");
      } catch {
        toast.error("Gagal mengaktifkan notifikasi push.");
      } finally {
        setIsBusy(false);
      }
    } else {
      setIsBusy(true);
      try {
        let endpoint: string | undefined;
        if ("serviceWorker" in navigator) {
          const reg = await navigator.serviceWorker.getRegistration("/sw.js");
          const sub = await reg?.pushManager.getSubscription();
          if (sub) {
            endpoint = sub.endpoint;
            await sub.unsubscribe();
          }
        }

        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint }),
        });

        setEnabled(false);
        savePref(false, reminderTime);
        toast.success("Smart Reminder dinonaktifkan");
      } catch {
        toast.error("Gagal menonaktifkan notifikasi push.");
      } finally {
        setIsBusy(false);
      }
    }
  };

  const handleTestReminder = async () => {
    if (!enabled) {
      setPreviewBanner({
        skipped: true,
        title: "Pengingat Nonaktif",
        body: "Aktifkan switch Smart Reminder terlebih dahulu untuk menguji logika reminder.",
      });
      return;
    }

    if (hasTodayTransaction) {
      setPreviewBanner({
        skipped: true,
        title: `Cron ${reminderTime} WIB — Dilewati`,
        body: "Kamu sudah mencatat pengeluaran hari ini. Notifikasi tidak dikirim (anti-bising).",
      });
      return;
    }

    if (isTodayZeroSpend) {
      setPreviewBanner({
        skipped: true,
        title: `Cron ${reminderTime} WIB — Dilewati`,
        body: "Hari ini ditandai Zero-Spend Day. Notifikasi otomatis dibisukan.",
      });
      return;
    }

    const title = "CatatUang";
    const body =
      "Belum ada catatan pengeluaran hari ini. Lupa catat atau lagi hemat?";

    setPreviewBanner({ skipped: false, title, body });

    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      // Chrome Android forbids `new Notification()` on window; use SW `showNotification()`
      // which works natively on both Android Chrome and iOS PWA.
      if ("serviceWorker" in navigator) {
        try {
          const existingReg = await navigator.serviceWorker.getRegistration(
            "/sw.js"
          );
          const reg =
            existingReg ?? (await navigator.serviceWorker.register("/sw.js"));
          if (typeof reg.showNotification === "function") {
            await reg.showNotification(title, {
              body,
              icon: "/icons/icon-192.png",
              badge: "/icons/badge-72.png",
              tag: "test-reminder",
            });
            return;
          }
        } catch {
          // Fall through to window Notification fallback
        }
      }

      try {
        new Notification(title, {
          body,
          icon: "/icons/icon-192.png",
        });
      } catch {
        // Fallback silently to visual preview banner
      }
    }
  };

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-secondary text-foreground flex items-center justify-center shrink-0 mt-0.5">
            <Bell className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">Smart Reminder Harian</p>
            <p className="text-xs text-muted-foreground leading-snug">
              Kirim Web Push hanya jika belum ada transaksi atau belum ditandai
              Zero-Spend hari ini.
            </p>
          </div>
        </div>
        <Switch
          checked={enabled}
          disabled={isBusy}
          onClick={() => void handleToggle()}
          aria-label="Toggle Smart Reminder"
        />
      </div>

      {/* Status indicators */}
      {mode === "demo" && (
        <div className="rounded-xl bg-secondary/70 px-3 py-2 text-[11px] text-muted-foreground flex items-center gap-2">
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>
            Mode Demo Lokal — toggle & tombol uji menjalankan simulasi logika
            anti-bising.
          </span>
        </div>
      )}

      {isIosNonStandalone && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
          Untuk Web Push di iOS 16.4+, instal dulu via Safari →{" "}
          <strong>Share → Add to Home Screen</strong>.
        </div>
      )}

      {isStandaloneIosSafari && enabled && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Terhubung di iOS Home Screen (Standalone Mode).</span>
        </div>
      )}

      {platform === "android" && enabled && mode === "supabase" && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Aktif di Android (Web Push).</span>
        </div>
      )}

      {/* Reminder time preference */}
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <span className="text-xs font-medium text-muted-foreground">
          Jadwal Pengingat (WIB)
        </span>
        <select
          value={reminderTime}
          onChange={(e) => {
            setReminderTime(e.target.value);
            savePref(enabled, e.target.value);
          }}
          disabled={!enabled}
          className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-border bg-secondary/60 text-foreground outline-none tabular-nums disabled:opacity-40 cursor-pointer"
          aria-label="Jadwal pengingat"
        >
          {REMINDER_TIME_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {t} WIB
            </option>
          ))}
        </select>
      </div>

      {/* Test Reminder Button */}
      <Button
        type="button"
        variant="secondary"
        onClick={() => void handleTestReminder()}
        className="w-full"
      >
        <Bell className="w-3.5 h-3.5" />
        Uji Smart Reminder Sekarang
      </Button>

      {/* iOS-style preview notification banner */}
      {previewBanner && (
        <div
          className={`rounded-2xl p-3.5 border flex items-start gap-3 transition-all ${
            previewBanner.skipped
              ? "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/50 dark:border-emerald-900/70 dark:text-emerald-100"
              : "bg-zinc-950 border-zinc-800 text-zinc-50 dark:bg-zinc-100 dark:border-zinc-200 dark:text-zinc-950"
          }`}
        >
          <div
            className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center ${
              previewBanner.skipped
                ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                : "bg-white/15 dark:bg-zinc-900/10"
            }`}
          >
            {previewBanner.skipped ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Bell className="w-4 h-4" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold truncate">
                {previewBanner.title}
              </p>
              <span className="text-[10px] opacity-60 shrink-0">Sekarang</span>
            </div>
            <p className="text-xs opacity-85 mt-0.5 leading-snug">
              {previewBanner.body}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPreviewBanner(null)}
            className="opacity-60 hover:opacity-100 p-0.5 cursor-pointer"
            aria-label="Tutup pratinjau notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </Card>
  );
}
