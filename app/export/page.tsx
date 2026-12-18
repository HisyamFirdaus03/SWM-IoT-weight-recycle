import type { Metadata } from "next";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { mytDay } from "@/lib/participants";

export const metadata: Metadata = { title: "Export · KITARecycle" };

export default async function ExportPage() {
  await connection();
  const today = mytDay();
  const counts = db.prepare("SELECT day, count FROM participant_counts ORDER BY day DESC LIMIT 14").all() as {
    day: string; count: number;
  }[];

  return (
    <>
      <div className="in">
        <h1 className="m-0 text-[26px] font-semibold tracking-tight">Export</h1>
        <p className="muted m-0 mt-1.5">
          Every weighing in the chosen days as a CSV file for Excel: Malaysia time, scale, account, name,
          category, kg and RP. Choose the event day to leave out older test weighings.
        </p>
      </div>

      <form action="/api/export" method="get" className="panel in mt-6 flex flex-wrap items-end gap-4 px-6 py-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="dari" className="text-sm font-medium">From</label>
          <input id="dari" name="dari" type="date" className="field" defaultValue={today} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="hingga" className="text-sm font-medium">To</label>
          <input id="hingga" name="hingga" type="date" className="field" defaultValue={today} required />
        </div>
        <button type="submit" className="primary">Download CSV</button>
      </form>

      {counts.length > 0 && (
        <section className="panel in mt-6 overflow-hidden" aria-label="Participant counts">
          <table className="tbl boxed">
            <thead><tr><th>Day</th><th className="text-right">Peserta (counted on the Peserta page)</th></tr></thead>
            <tbody>
              {counts.map((c) => (
                <tr key={c.day}><td className="num">{c.day}</td><td className="num text-right">{c.count}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
