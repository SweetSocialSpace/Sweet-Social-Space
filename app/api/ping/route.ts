import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const zipParam = searchParams.get("zip") || searchParams.get("zip_code") || "GLOBAL";
    const zipCode = zipParam || "GLOBAL";

    const supabase = await createClient();
    const now = Date.now();
    const hourAgo = new Date(now - 60 * 60 * 1000).toISOString();
    const dayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();

    const scoped = (q: any) => (zipCode !== "GLOBAL" ? q.eq("zip_code", zipCode) : q);

    // Count last 60 minutes (original behavior)
    const { count, error } = await scoped(
      supabase.from("posts").select("id", { count: "exact", head: true }).gte("created_at", hourAgo)
    );
    if (error) console.error("Ping API error:", error);

    // Count last 24 hours
    const { count: count24h } = await scoped(
      supabase.from("posts").select("id", { count: "exact", head: true }).gte("created_at", dayAgo)
    );

    // The actual recent posts, for the pop-up
    const { data: rows } = await scoped(
      supabase.from("posts").select("*").gte("created_at", dayAgo)
        .order("created_at", { ascending: false }).limit(20)
    );

    const recent = (rows || []).map((p: any) => ({
      id: p.id,
      title: p.title || null,
      body: (p.body || p.content || p.message || p.text || "").slice(0, 200) || null,
      type: p.type || p.category || null,
      zip_code: p.zip_code || null,
      created_at: p.created_at,
      minutesAgo: Math.max(0, Math.round((now - new Date(p.created_at).getTime()) / 60000)),
    }));

    // Activity by hour, last 6 hours (oldest → newest)
    const { data: stamps } = await scoped(
      supabase.from("posts").select("created_at")
        .gte("created_at", new Date(now - 6 * 60 * 60 * 1000).toISOString())
        .order("created_at", { ascending: false }).limit(500)
    );
    const hourly = [5, 4, 3, 2, 1, 0].map(h => {
      const start = now - (h + 1) * 60 * 60 * 1000;
      const end = now - h * 60 * 60 * 1000;
      return {
        hoursAgo: h,
        label: new Date(end).toLocaleTimeString([], { hour: "numeric" }),
        count: (stamps || []).filter((s: any) => {
          const t = new Date(s.created_at).getTime();
          return t >= start && t < end;
        }).length,
      };
    });

    return NextResponse.json({
      ok: true,
      zip: zipCode,
      status: "live",
      count: count || 0,
      count24h: count24h || 0,
      recent,
      hourly,
      street: zipCode !== "GLOBAL" ? "your area" : "GLOBAL",
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("Ping API fallback:", err);
    return NextResponse.json({
      ok: true,
      zip: "GLOBAL",
      status: "live",
      count: 0,
      count24h: 0,
      recent: [],
      hourly: [],
      street: "unknown",
      fallback: true,
      error: err?.message,
    });
  }
}

export async function POST(req: NextRequest) {
  return GET(req);
}
