import type { NextRequest } from "next/server";
import { authConfigured, SESSION_COOKIE, verifySessionToken } from "./session";

// How long a scan waits for its scale. Older scans are ignored so a forgotten one never
// lands on the next person in the queue.
export const SCAN_TTL_SECONDS = 60;

// Same rule as the scale firmware's normalizeAccount(): "4787" -> "SWMM00004787",
// anything else (a full account number or another QR) is upper-cased as is.
export function normalizeAccount(raw: string): string {
  const s = raw.trim().toUpperCase();
  if (/^\d+$/.test(s)) return "SWMM" + s.padStart(8, "0");
  return s;
}

// /api is outside the admin proxy, so routes used by admin pages check the session themselves.
export function isSignedIn(req: NextRequest): boolean {
  if (!authConfigured()) return process.env.NODE_ENV !== "production";
  return verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
}
