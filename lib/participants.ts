import { db } from "./db";

// Event-day participant count, set by staff on /peserta. One row per Malaysian calendar day, so
// each event day starts from zero by itself. When a row exists for today, the event board shows
// this number as PESERTA instead of counting accounts that weighed.

// Today's date in Malaysia (UTC+8) as "YYYY-MM-DD".
export function mytDay(at = Date.now()): string {
  return new Date(at + 8 * 3600e3).toISOString().slice(0, 10);
}

// null = nobody has started counting today.
export function getParticipants(day = mytDay()): number | null {
  const row = db.prepare("SELECT count FROM participant_counts WHERE day = ?").get(day) as { count: number } | undefined;
  return row ? row.count : null;
}

// node:sqlite runs synchronously and the server handles one call at a time, so these two
// statements can't interleave with another tap. Never goes below zero.
export function adjustParticipants(delta: number, day = mytDay()): number {
  db.prepare("INSERT OR IGNORE INTO participant_counts (day, count) VALUES (?, 0)").run(day);
  db.prepare("UPDATE participant_counts SET count = MAX(0, count + ?), updated_at = datetime('now') WHERE day = ?")
    .run(Math.trunc(delta), day);
  return getParticipants(day) ?? 0;
}

export function setParticipants(n: number, day = mytDay()): number {
  db.prepare(
    `INSERT INTO participant_counts (day, count, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(day) DO UPDATE SET count = excluded.count, updated_at = datetime('now')`,
  ).run(day, Math.max(0, Math.floor(n)));
  return getParticipants(day) ?? 0;
}
