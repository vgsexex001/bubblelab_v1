export function getPublicAppUrl(fallbackOrigin: string): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`.replace(/\/$/, "");
  }
  return fallbackOrigin.replace(/\/$/, "");
}

export function requireCronAuth(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return process.env.NODE_ENV === "development";
  }
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

export function assertProductionEnv(): string[] {
  const missing: string[] = [];
  if (process.env.NODE_ENV !== "production") return missing;

  for (const key of [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "VENOPAG_WEBHOOK_SECRET",
    "CRON_SECRET",
  ]) {
    if (!process.env[key]) missing.push(key);
  }
  return missing;
}