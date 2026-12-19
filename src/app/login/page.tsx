import { LoginView } from "@/components/LoginView";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  return <LoginView supabaseConfigured={isSupabaseConfigured()} />;
}
