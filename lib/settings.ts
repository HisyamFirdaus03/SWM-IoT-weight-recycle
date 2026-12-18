import { db } from "./db";

// The event board's targets (its two progress bars), edited on /sasaran. Defaults match the board's own.
export const DEFAULT_TARGETS = { kg: 500, peserta: 1000 };

function get(key: string): string | null {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

function set(key: string, value: string) {
  db.prepare(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  ).run(key, value);
}

export function getBoardTargets(): { kg: number; peserta: number } {
  const kg = Number(get("board_target_kg"));
  const peserta = Number(get("board_target_peserta"));
  return {
    kg: kg > 0 ? kg : DEFAULT_TARGETS.kg,
    peserta: peserta > 0 ? peserta : DEFAULT_TARGETS.peserta,
  };
}

export function setBoardTargets(kg: number, peserta: number) {
  set("board_target_kg", String(kg));
  set("board_target_peserta", String(peserta));
}
