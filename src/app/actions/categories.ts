"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, Category, CategoryInput } from "@/lib/types";

function normalizeCategory(row: Record<string, unknown>): Category {
  return {
    id: Number(row.id),
    user_id: row.user_id ? String(row.user_id) : null,
    name: String(row.name),
    icon: String(row.icon),
    color: String(row.color),
    is_active: Boolean(row.is_active),
  };
}

function validateCategoryInput(input: CategoryInput): string | null {
  const name = input.name.trim();
  if (!name || name.length > 50) {
    return "Nama kategori wajib diisi (maksimal 50 karakter).";
  }
  if (!input.icon.trim() || input.icon.length > 30) {
    return "Ikon kategori tidak valid.";
  }
  if (!/^#[0-9A-Fa-f]{6}$/.test(input.color)) {
    return "Warna kategori harus berupa kode hex (misal #F97316).";
  }
  return null;
}

export async function createCategory(
  input: CategoryInput
): Promise<ActionResult<Category>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  const validationError = validateCategoryInput(input);
  if (validationError) {
    return { success: false, error: validationError };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  const { data, error } = await supabase
    .from("categories")
    .insert({
      user_id: user.id,
      name: input.name.trim(),
      icon: input.icon.trim(),
      color: input.color,
      is_active: true,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { success: false, error: error?.message ?? "Gagal menambah kategori." };
  }

  revalidatePath("/");
  revalidatePath("/reports");
  revalidatePath("/settings");
  return { success: true, data: normalizeCategory(data as Record<string, unknown>) };
}

export async function updateCategory(
  id: number,
  input: CategoryInput
): Promise<ActionResult<Category>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  const validationError = validateCategoryInput(input);
  if (validationError) {
    return { success: false, error: validationError };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  const { data, error } = await supabase
    .from("categories")
    .update({
      name: input.name.trim(),
      icon: input.icon.trim(),
      color: input.color,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Kategori default sistem tidak dapat diubah.",
    };
  }

  revalidatePath("/");
  revalidatePath("/reports");
  revalidatePath("/settings");
  return { success: true, data: normalizeCategory(data as Record<string, unknown>) };
}

export async function deleteCategory(id: number): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  // Check if category is referenced by any transaction
  const { count } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("category_id", id);

  if ((count ?? 0) > 0) {
    // Soft-deactivate so existing transactions keep their label
    const { error } = await supabase
      .from("categories")
      .update({ is_active: false })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return { success: false, error: error.message };
    }
  } else {
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return { success: false, error: error.message };
    }
  }

  revalidatePath("/");
  revalidatePath("/reports");
  revalidatePath("/settings");
  return { success: true };
}
