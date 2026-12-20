import { NextResponse } from "next/server";
import { normalizeLocale } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface PushSubscriptionPayload {
  endpoint?: string;
  locale?: string;
  keys?: {
    p256dh?: string;
    auth?: string;
  };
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

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi (mode demo lokal)." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: PushSubscriptionPayload;
  try {
    body = (await request.json()) as PushSubscriptionPayload;
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const endpoint = body.endpoint?.trim();
  const p256dh = body.keys?.p256dh?.trim();
  const auth = body.keys?.auth?.trim();
  const locale = normalizeLocale(body.locale);

  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json(
      { error: "Data PushSubscription tidak lengkap." },
      { status: 400 }
    );
  }

  const userAgent = (request.headers.get("user-agent") ?? "").slice(0, 255);

  const baseRow = {
    user_id: user.id,
    endpoint,
    p256dh,
    auth,
    user_agent: userAgent,
  };

  let { error } = await supabase
    .from("push_subscriptions")
    .upsert({ ...baseRow, locale }, { onConflict: "endpoint" });

  // Graceful fallback if migration 0002_push_subscription_locale.sql hasn't been run yet
  if (error && isMissingLocaleColumnError(error)) {
    const retry = await supabase
      .from("push_subscriptions")
      .upsert(baseRow, { onConflict: "endpoint" });
    error = retry.error;
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, demo: true });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ ok: true, demo: true });
  }

  let body: { locale?: string; endpoint?: string };
  try {
    body = (await request.json()) as { locale?: string; endpoint?: string };
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const locale = normalizeLocale(body.locale);
  const endpoint = body.endpoint?.trim();

  const query = supabase
    .from("push_subscriptions")
    .update({ locale })
    .eq("user_id", user.id);

  const { error } = endpoint
    ? await query.eq("endpoint", endpoint)
    : await query;

  if (error) {
    if (isMissingLocaleColumnError(error)) {
      return NextResponse.json({ ok: true, migrationPending: true });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi (mode demo lokal)." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let endpoint: string | undefined;
  try {
    const body = (await request.json()) as { endpoint?: string };
    endpoint = body.endpoint?.trim();
  } catch {
    endpoint = undefined;
  }

  const query = supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", user.id);

  const { error } = endpoint ? await query.eq("endpoint", endpoint) : await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
