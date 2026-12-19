"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Wallet } from "lucide-react";
import { toast } from "sonner";
import { signIn, signUp } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface LoginViewProps {
  supabaseConfigured: boolean;
}

export function LoginView({ supabaseConfigured }: LoginViewProps) {
  const router = useRouter();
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
          toast.error(res.error ?? "Gagal masuk");
          return;
        }
        toast.success("Berhasil masuk");
        router.push("/");
        router.refresh();
      } else {
        const res = await signUp({ email, password });
        if (!res.success) {
          toast.error(res.error ?? "Gagal mendaftar");
          return;
        }
        if (res.data?.needsConfirmation) {
          toast.success("Cek email kamu untuk verifikasi akun.");
          setTab("signin");
        } else {
          toast.success("Akun berhasil dibuat");
          router.push("/");
          router.refresh();
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col justify-center space-y-6">
      {/* Brand Header */}
      <div className="text-center space-y-2.5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg">
          <Wallet className="w-7 h-7" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">CatatUang</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Pencatat pengeluaran harian minimalis ala Dime
          </p>
        </div>
      </div>

      {!supabaseConfigured && (
        <div className="rounded-2xl p-4 border border-amber-200 bg-amber-50/90 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-semibold">
                Supabase Belum Dikonfigurasi
              </p>
              <p className="text-[11px] leading-relaxed opacity-90">
                Isi <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                dan{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                di <code className="font-mono">.env.local</code> untuk
                mengaktifkan sinkronisasi cloud & auth.
              </p>
            </div>
          </div>
          <Button asChild size="sm" className="w-full">
            <Link href="/">
              Lanjutkan dalam Mode Demo Lokal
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
            Masuk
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
            Daftar
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="text-xs font-semibold text-muted-foreground"
            >
              Email
            </label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="kamu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="text-xs font-semibold text-muted-foreground"
            >
              Password
            </label>
            <Input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete={
                tab === "signin" ? "current-password" : "new-password"
              }
              placeholder="Minimal 6 karakter"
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
              ? "Memproses..."
              : tab === "signin"
              ? "Masuk"
              : "Buat Akun"}
          </Button>
        </form>
      </Card>

      <p className="text-center text-[11px] text-muted-foreground">
        Data pengeluaran pribadi dilindungi Supabase Auth & Row Level Security.
      </p>
    </div>
  );
}
