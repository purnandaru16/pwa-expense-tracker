"use client";

import { useState } from "react";
import { CheckCircle2, Download, Smartphone } from "lucide-react";
import { usePwa } from "@/components/PwaProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function InstallPwaCard() {
  const { platform, isStandalone, canInstall, promptInstall } = usePwa();
  const [isPrompting, setIsPrompting] = useState(false);

  const handleInstall = async () => {
    setIsPrompting(true);
    try {
      await promptInstall();
    } finally {
      setIsPrompting(false);
    }
  };

  if (isStandalone) {
    return (
      <Card className="p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Aplikasi Terpasang</p>
            <p className="text-xs text-muted-foreground truncate">
              {platform === "ios"
                ? "Berjalan dari Home Screen iPhone"
                : platform === "android"
                ? "Berjalan dari layar utama Android"
                : "Berjalan dalam mode aplikasi penuh"}
            </p>
          </div>
        </div>
        <Badge variant="emerald" className="shrink-0">
          Standalone
        </Badge>
      </Card>
    );
  }

  if (canInstall) {
    return (
      <Card className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-secondary text-foreground flex items-center justify-center shrink-0 mt-0.5">
            <Download className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">
              Pasang CatatUang di Perangkat
            </p>
            <p className="text-xs text-muted-foreground leading-snug">
              Akses cepat layar penuh dari layar utama dengan pintasan{" "}
              <strong className="text-foreground">Catat</strong> &{" "}
              <strong className="text-foreground">Laporan</strong>.
            </p>
          </div>
        </div>
        <Button
          type="button"
          onClick={() => void handleInstall()}
          disabled={isPrompting}
          className="w-full"
        >
          <Download className="w-4 h-4" />
          {isPrompting ? "Membuka prompt..." : "Install Aplikasi"}
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-4 flex items-start gap-3">
      <div className="w-9 h-9 rounded-xl bg-secondary text-foreground flex items-center justify-center shrink-0 mt-0.5">
        <Smartphone className="w-4 h-4" />
      </div>
      <div className="space-y-0.5 min-w-0">
        <p className="text-sm font-semibold">Install ke Layar Utama</p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {platform === "ios" ? (
            <>
              Di Safari, ketuk{" "}
              <strong className="text-foreground">
                Share → Add to Home Screen
              </strong>{" "}
              untuk membuka mode layar penuh & notifikasi.
            </>
          ) : platform === "android" ? (
            <>
              Di Chrome Android, ketuk menu{" "}
              <strong className="text-foreground">
                ⋮ → Install app / Tambahkan ke layar utama
              </strong>{" "}
              untuk memasang CatatUang.
            </>
          ) : (
            <>
              Buka di Chrome/Edge (Android/Desktop) atau Safari (iPhone) untuk
              memasang CatatUang sebagai aplikasi layar penuh.
            </>
          )}
        </p>
      </div>
    </Card>
  );
}
