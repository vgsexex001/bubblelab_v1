import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

  return createServerClient(url || "https://placeholder.supabase.co", anon || "placeholder", {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component — ignorar
        }
      },
    },
  });
}

export async function getAuthUser(): Promise<User | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export function isAdminUser(user: User | null): boolean {
  if (!user) return false;
  const role = user.app_metadata?.role;
  if (role === "admin") return true;
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim());
  return admins.includes(user.email ?? "");
}