export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      anonKey &&
      url.startsWith("http") &&
      !url.includes("xxxx.supabase.co") &&
      anonKey.length > 20
  );
}

export function isSupabaseAdminConfigured(): boolean {
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return isSupabaseConfigured() && Boolean(serviceRole && serviceRole.length > 20);
}
