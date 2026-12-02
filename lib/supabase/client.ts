import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error("Supabaseの接続設定が見つかりません。");
  }

  return createBrowserClient(url, key);
}

export function toAuthEmail(userId: string) {
  return `${userId.trim().toLowerCase()}@users.tomopla.invalid`;
}
