"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Wallet } from "lucide-react";
import { toast } from "sonner";
import { signIn, signUp } from "@/app/actions/auth";
import { useI18n } from "@/components/LanguageProvider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface LoginViewProps {
  supabaseConfigured: boolean;
}

export function LoginView({ supabaseConfigured }: LoginViewProps) {
  const router = useRouter();
  const { locale, setLocale, t } = useI18n();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (tab === "signin") {
        const res = await signIn({ email, password });
        if (!res.success) {
          toast.error(res.error ?? t.login.signInFailed);
          return;
        }
        toast.success(t.login.signInSuccess);
        router.push("/");
        router.refresh();
      } else {
        const res = await signUp({ email, password });
        if (!res.success) {
          toast.error(res.error ?? t.login.signUpFailed);
          return;
        }
        if (res.data?.needsConfirmation) {
          toast.success(t.login.checkEmailSuccess);
          setTab("signin");
        } else {
          toast.success(t.login.accountCreatedSuccess);
          router.push("/");
          router.refresh();
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col justify-center space-y-6 relative">
      {/* Compact Language Switcher */}
      <div className="absolute top-[max(1rem,env(safe-area-inset-top))] right-5">
        <div
          className="inline-flex items-center p-0.5 rounded-lg bg-secondary border border-border/60"
          role="group"
          aria-label="Language switcher"
        >
          {(["id", "en"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLocale(code)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase transition-all cursor-pointer touch-manipulation ${
                locale === code
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Brand Header */}
      <div className="text-center space-y-2.5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg">
          <Wallet className="w-7 h-7" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">CatatUang</h1>
          <p className="text-xs text-muted-foreground mt-1">
            {t.login.subtitle}
          </p>
        </div>
      </div>

      {!supabaseConfigured && (
        <div className="rounded-2xl p-4 border border-amber-200 bg-amber-50/90 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-semibold">
                {t.login.supabaseMissingTitle}
              </p>
              <p className="text-[11px] leading-relaxed opacity-90">
                {t.login.supabaseMissingDescBefore}{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                {t.login.supabaseMissingDescMid}{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                {t.login.supabaseMissingDescAfter}
              </p>
            </div>
          </div>
          <Button asChild size="sm" className="w-full">
            <Link href="/">
              {t.login.continueDemo}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {/* Auth Form Card */}
      <Card className="p-5 space-y-4">
        <div className="grid grid-cols-2 p-1 rounded-xl bg-secondary">
          <button
            type="button"
            onClick={() => setTab("signin")}
            className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer touch-manipulation ${
              tab === "signin"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground"
            }`}
          >
            {t.login.signInTab}
          </button>
          <button
            type="button"
            onClick={() => setTab("signup")}
            className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer touch-manipulation ${
              tab === "signup"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground"
            }`}
          >
            {t.login.signUpTab}
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-muted-foreground"
            >
              {t.login.emailLabel}
            </label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder={t.login.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-muted-foreground"
            >
              {t.login.passwordLabel}
            </label>
            <Input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete={
                tab === "signin" ? "current-password" : "new-password"
              }
              placeholder={t.login.passwordPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={isLoading || !supabaseConfigured}
            className="w-full"
          >
            {isLoading
              ? t.login.processing
              : tab === "signin"
              ? t.login.signInBtn
              : t.login.signUpBtn}
          </Button>
        </form>
      </Card>

      <p className="text-center text-[11px] text-muted-foreground">
        {t.login.footerNote}
      </p>
    </div>
  );
}
