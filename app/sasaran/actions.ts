"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { setBoardTargets } from "@/lib/settings";

export type SaveResult = { ok: true } | { ok: false; error: string };

export async function saveTargets(kg: number, peserta: number): Promise<SaveResult> {
  await requireAdmin();
  if (!Number.isFinite(kg) || kg <= 0 || kg > 1_000_000) return { ok: false, error: "Sasaran kg must be more than 0." };
  if (!Number.isInteger(peserta) || peserta <= 0 || peserta > 1_000_000)
    return { ok: false, error: "Sasaran peserta must be a whole number more than 0." };
  setBoardTargets(Math.round(kg * 10) / 10, peserta);
  revalidatePath("/sasaran");
  return { ok: true };
}
