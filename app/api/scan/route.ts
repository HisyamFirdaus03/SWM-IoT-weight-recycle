import type { NextRequest } from "next/server";
import { db, type Account } from "@/lib/db";
import { isSignedIn, normalizeAccount } from "@/lib/scan";

// Called by the /scan page when the USB scanner reads a code. Stores it for the chosen scale and
// looks the account up so the page can show the name (or "not found") straight away.
export async function POST(req: NextRequest) {
  if (!isSignedIn(req)) return Response.json({ error: "sign in first" }, { status: 401 });

  let body: { deviceId?: unknown; code?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }
  const deviceId = typeof body.deviceId === "string" ? body.deviceId : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!code || code.length > 64) return Response.json({ error: "empty or too long code" }, { status: 400 });
  if (!db.prepare("SELECT 1 FROM devices WHERE id = ?").get(deviceId))
    return Response.json({ error: "unknown scale" }, { status: 404 });

  // Only the newest scan per scale counts: a double scan replaces the first instead of queueing.
  db.prepare("UPDATE scans SET consumed_at = datetime('now') WHERE device_id = ? AND consumed_at IS NULL").run(deviceId);
  db.prepare("INSERT INTO scans (device_id, code) VALUES (?, ?)").run(deviceId, code);

  const accountNo = normalizeAccount(code);
  const acc = db.prepare("SELECT * FROM accounts WHERE account_no = ?").get(accountNo) as Account | undefined;
  return Response.json({ accountNo, name: acc?.name ?? null, found: !!acc });
}
