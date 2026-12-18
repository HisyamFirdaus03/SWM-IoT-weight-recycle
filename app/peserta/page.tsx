import type { Metadata } from "next";
import { connection } from "next/server";
import { getParticipants, mytDay } from "@/lib/participants";
import { Counter } from "./counter";

export const metadata: Metadata = { title: "Peserta · KITARecycle" };

export default async function PesertaPage() {
  await connection();
  const started = getParticipants();
  const day = new Date(mytDay() + "T00:00:00+08:00").toLocaleDateString("ms-MY", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kuala_Lumpur",
  });
  return (
    <>
      <div className="in">
        <h1 className="m-0 text-[26px] font-semibold tracking-tight">Peserta</h1>
        <p className="muted m-0 mt-1.5">
          Today&apos;s participant count, shown as PESERTA on the event board. It starts from 0 each day.
        </p>
      </div>
      <Counter initial={started ?? 0} started={started !== null} day={day} />
    </>
  );
}
