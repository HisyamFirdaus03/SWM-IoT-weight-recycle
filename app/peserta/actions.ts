"use server";

import { requireAdmin } from "@/lib/auth";
import { adjustParticipants, getParticipants, setParticipants } from "@/lib/participants";

export async function adjust(delta: number): Promise<number> {
  await requireAdmin();
  if (!Number.isInteger(delta) || Math.abs(delta) > 1000) throw new Error("Bad step");
  return adjustParticipants(delta);
}

export async function setCount(n: number): Promise<number> {
  await requireAdmin();
  if (!Number.isInteger(n) || n < 0 || n > 100000) throw new Error("Bad number");
  return setParticipants(n);
}

// Polled by the page so two staff phones stay in step.
export async function current(): Promise<number> {
  await requireAdmin();
  return getParticipants() ?? 0;
}
