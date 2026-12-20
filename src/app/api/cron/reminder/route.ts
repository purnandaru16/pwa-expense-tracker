import { NextResponse } from "next/server";
import { sendNotification, setVapidDetails } from "web-push";
import { APP_TIMEZONE } from "@/lib/constants";
import { getTodayDateStr } from "@/lib/format";
import { getReminderPushPayload, normalizeLocale } from "@/lib/i18n";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface StoredSubscription {
  id: number;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  locale?: string | null;
}

function isMissingLocaleColumnError(error: {
  code?: string;
  message?: string;
}): boolean {
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  return (
    code === "42703" ||
    code === "PGRST204" ||
    (msg.includes("locale") &&
      (msg.includes("column") || msg.includes("schema cache")))
  );
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase service role belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT ?? "mailto:admin@catatuang.app";

  if (!vapidPublicKey || !vapidPrivateKey) {
    return NextResponse.json(
      { error: "VAPID keys belum dikonfigurasi." },
      { status: 503 }
    );
  }

  // Initialize VAPID strictly inside handler to prevent build-time errors
  setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

  const supabase = createAdminClient();
  const todayStr = getTodayDateStr(APP_TIMEZONE);

  const [initialSubsRes, txRes, logRes] = await Promise.all([
    supabase
      .from("push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth, locale"),
    supabase
      .from("transactions")
      .select("user_id")
      .eq("transaction_date", todayStr),
    supabase
      .from("daily_logs")
      .select("user_id")
      .eq("log_date", todayStr)
      .eq("is_zero_spend", true),
  ]);

  // Graceful fallback if migration 0002_push_subscription_locale.sql hasn't been run yet
  let subsData: StoredSubscription[] | null =
    (initialSubsRes.data as StoredSubscription[] | null) ?? null;
  let subsError = initialSubsRes.error;
  if (subsError && isMissingLocaleColumnError(subsError)) {
    const fallbackRes = await supabase
      .from("push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth");
    subsData = (fallbackRes.data as StoredSubscription[] | null) ?? null;
    subsError = fallbackRes.error;
  }

  if (subsError || txRes.error || logRes.error) {
    return NextResponse.json(
      {
        error:
          subsError?.message ??
          txRes.error?.message ??
          logRes.error?.message ??
          "Database query failed",
      },
      { status: 500 }
    );
  }

  const usersWithActivity = new Set<string>();
  for (const row of txRes.data ?? []) {
    usersWithActivity.add(String(row.user_id));
  }
  for (const row of logRes.data ?? []) {
    usersWithActivity.add(String(row.user_id));
  }

  const subscriptions = subsData ?? [];

  let sent = 0;
  let skipped = 0;
  let removed = 0;
  let failed = 0;

  for (const sub of subscriptions) {
    if (usersWithActivity.has(sub.user_id)) {
      skipped += 1;
      continue;
    }

    const subLocale = normalizeLocale(sub.locale);
    const payload = JSON.stringify(getReminderPushPayload(subLocale));

    try {
      await sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        payload
      );
      sent += 1;
    } catch (err) {
      const statusCode =
        typeof err === "object" && err !== null && "statusCode" in err
          ? Number((err as { statusCode?: number }).statusCode)
          : 0;

      if (statusCode === 410 || statusCode === 404) {
        await supabase.from("push_subscriptions").delete().eq("id", sub.id);
        removed += 1;
      } else {
        failed += 1;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    date: todayStr,
    totalSubscriptions: subscriptions.length,
    sent,
    skipped,
    removed,
    failed,
  });
}
