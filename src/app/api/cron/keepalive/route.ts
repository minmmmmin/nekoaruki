import { createServiceClient } from "@/lib/supabase/server";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

// Supabase の無料プランは一定期間アクセスがないと休止するため、Vercel Cron から定期的に呼び出す
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const serviceClient = await createServiceClient();

  // 読み取りだけでは休止の予告が届いたため、書き込みも行う
  const [read, write] = await Promise.all([
    supabase.from("posts").select("post_id").limit(1),
    serviceClient
      .from("keepalive")
      .upsert({ id: 1, pinged_at: new Date().toISOString() }),
  ]);

  const error = read.error ?? write.error;
  if (error) {
    console.error("keepalive failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
