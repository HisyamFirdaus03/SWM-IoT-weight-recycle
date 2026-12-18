import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { mytDay } from "@/lib/participants";
import { isSignedIn } from "@/lib/scan";

// Weighings as CSV for Excel: /api/export?dari=2026-12-19&hingga=2026-12-19 (Malaysia dates,
// both inclusive; default today). Staff only. Times are converted to Malaysia time, and names and
// category names are filled in so the file is usable without the database.

const DAY = /^\d{4}-\d{2}-\d{2}$/;

// Malaysia midnight of `day` (+ `addDays`) as SQLite's UTC "YYYY-MM-DD HH:MM:SS".
function utcStart(day: string, addDays = 0): string {
  const t = new Date(`${day}T00:00:00+08:00`).getTime() + addDays * 86400e3;
  return new Date(t).toISOString().slice(0, 19).replace("T", " ");
}

function cell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest) {
  if (!isSignedIn(req)) return new Response("Sign in first", { status: 401 });
  const q = req.nextUrl.searchParams;
  const dari = DAY.test(q.get("dari") ?? "") ? q.get("dari")! : mytDay();
  const hingga = DAY.test(q.get("hingga") ?? "") ? q.get("hingga")! : dari;
  if (hingga < dari) return new Response("'hingga' is before 'dari'", { status: 400 });

  const rows = db
    .prepare(
      `SELECT t.id, datetime(t.created_at, '+8 hours') AS time_myt, t.device_id, t.account_no,
              a.name, t.category_code, c.name AS category, t.weight_kg, t.rp_per_kg, t.rp_earned
       FROM transactions t
       LEFT JOIN accounts a ON a.account_no = t.account_no
       LEFT JOIN categories c ON c.code = t.category_code
       WHERE t.created_at >= ? AND t.created_at < ?
       ORDER BY t.id`,
    )
    .all(utcStart(dari), utcStart(hingga, 1)) as Record<string, unknown>[];

  const header = ["id", "time_myt", "scale", "account_no", "name", "category_code", "category", "weight_kg", "rp_per_kg", "rp_earned"];
  const keys = ["id", "time_myt", "device_id", "account_no", "name", "category_code", "category", "weight_kg", "rp_per_kg", "rp_earned"];
  const lines = [header.join(","), ...rows.map((r) => keys.map((k) => cell(r[k])).join(","))];
  const name = dari === hingga ? `kitarecycle-${dari}.csv` : `kitarecycle-${dari}-to-${hingga}.csv`;

  // The BOM makes Excel read the file as UTF-8 (names with accents stay intact).
  return new Response("\uFEFF" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
