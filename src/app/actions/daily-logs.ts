"use server";

import { revalidatePath } from "next/cache";
import { isValidDateStr } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function markZeroSpend(date: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  if (!isValidDateStr(date)) {
    return { success: false, error: "Format tanggal tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  const { error } = await supabase.from("daily_logs").upsert(
    {
      user_id: user.id,
      log_date: date,
      is_zero_spend: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,log_date" }
  );

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/reports");
  return { success: true };
}

export async function unmarkZeroSpend(date: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  if (!isValidDateStr(date)) {
    return { success: false, error: "Format tanggal tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  const { error } = await supabase
    .from("daily_logs")
    .delete()
    .eq("user_id", user.id)
    .eq("log_date", date);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/reports");
  return { success: true };
}
