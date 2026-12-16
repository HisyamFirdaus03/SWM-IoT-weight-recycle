import type { Metadata } from "next";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { ScanStation } from "./scan-station";

export const metadata: Metadata = { title: "Scan station · KITARecycle" };

export default async function ScanPage() {
  await connection();
  // node:sqlite rows have a null prototype, which client components refuse: copy to plain objects.
  const devices = (db
    .prepare("SELECT id, location FROM devices WHERE id NOT LIKE 'LASER%' ORDER BY id")
    .all() as { id: string; location: string | null }[]).map((d) => ({ id: d.id, location: d.location }));
  return <ScanStation devices={devices} />;
}
