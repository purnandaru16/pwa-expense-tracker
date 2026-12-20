"use client";

import { useState } from "react";
import { CheckCircle2, Download, Smartphone } from "lucide-react";
import { useI18n } from "@/components/LanguageProvider";
import { usePwa } from "@/components/PwaProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function InstallPwaCard() {
  const { platform, isStandalone, canInstall, promptInstall } = usePwa();
  const { t } = useI18n();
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
            <p className="text-sm font-semibold">
              {t.installCard.installedTitle}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {platform === "ios"
                ? t.installCard.installedIos
                : platform === "android"
                ? t.installCard.installedAndroid
                : t.installCard.installedOther}
            </p>
          </div>
        </div>
        <Badge variant="emerald" className="shrink-0">
          {t.installCard.standaloneBadge}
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
            <p className="text-sm font-semibold">{t.installCard.promptTitle}</p>
            <p className="text-xs text-muted-foreground leading-snug">
              {t.installCard.promptDescPrefix}{" "}
              <strong className="text-foreground">
                {t.installCard.promptShortcutAdd}
              </strong>{" "}
              {t.installCard.promptDescMiddle}{" "}
              <strong className="text-foreground">
                {t.installCard.promptShortcutReports}
              </strong>
              .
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
          {isPrompting
            ? t.installCard.promptOpening
            : t.installCard.promptButton}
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
        <p className="text-sm font-semibold">{t.installCard.manualTitle}</p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {platform === "ios" ? (
            <>
              {t.installCard.manualIosPrefix}{" "}
              <strong className="text-foreground">
                {t.installCard.manualIosAction}
              </strong>{" "}
              {t.installCard.manualIosSuffix}
            </>
          ) : platform === "android" ? (
            <>
              {t.installCard.manualAndroidPrefix}{" "}
              <strong className="text-foreground">
                {t.installCard.manualAndroidAction}
              </strong>{" "}
              {t.installCard.manualAndroidSuffix}
            </>
          ) : (
            t.installCard.manualOther
          )}
        </p>
      </div>
    </Card>
  );
}
