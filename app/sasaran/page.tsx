import type { Metadata } from "next";
import { connection } from "next/server";
import { getBoardTargets } from "@/lib/settings";
import { TargetsForm } from "./targets-form";

export const metadata: Metadata = { title: "Sasaran · KITARecycle" };

export default async function SasaranPage() {
  await connection();
  const t = getBoardTargets();
  return (
    <>
      <div className="in">
        <h1 className="m-0 text-[26px] font-semibold tracking-tight">Sasaran</h1>
        <p className="muted m-0 mt-1.5">
          Targets for the event board&apos;s two progress bars. The board picks up a change within a few seconds,
          no reload needed.
        </p>
      </div>
      <TargetsForm kg={t.kg} peserta={t.peserta} />
    </>
  );
}
