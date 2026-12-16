import { db } from "@/lib/db";
import { authenticateDevice } from "@/lib/device-auth";
import { SCAN_TTL_SECONDS } from "@/lib/scan";

// The scale polls this while it waits for an account. Hands over the newest fresh scan once,
// then marks it used. 204 = nothing waiting.
export async function GET(req: Request) {
  const deviceId = authenticateDevice(req);
  if (deviceId instanceof Response) return deviceId;

  const scan = db
    .prepare(
      `SELECT id, code FROM scans
       WHERE device_id = ? AND consumed_at IS NULL AND created_at >= datetime('now', ?)
       ORDER BY id DESC LIMIT 1`,
    )
    .get(deviceId, `-${SCAN_TTL_SECONDS} seconds`) as { id: number; code: string } | undefined;
  if (!scan) return new Response(null, { status: 204 });

  db.prepare("UPDATE scans SET consumed_at = datetime('now') WHERE device_id = ? AND consumed_at IS NULL").run(deviceId);
  return Response.json({ code: scan.code });
}
