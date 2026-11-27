import { NextResponse } from "next/server";
import { getActiveAiMode } from "@/lib/ai-extractor";

export async function GET() {
  const aiMode = getActiveAiMode();
  const hasSupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );

  return NextResponse.json({
    ok: true,
    aiMode,
    storageBackend: hasSupabase ? "supabase" : "local",
  });
}
