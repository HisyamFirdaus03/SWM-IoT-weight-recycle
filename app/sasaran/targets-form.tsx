"use client";

import { useState, useTransition } from "react";
import { saveTargets } from "./actions";

export function TargetsForm({ kg, peserta }: { kg: number; peserta: number }) {
  const [kgDraft, setKg] = useState(String(kg));
  const [pDraft, setP] = useState(String(peserta));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const changed = kgDraft !== String(kg) || pDraft !== String(peserta);

  const save = () =>
    start(async () => {
      const r = await saveTargets(Number(kgDraft), Number(pDraft));
      setMsg(r.ok ? { ok: true, text: "Saved. The board shows the new targets within a few seconds." } : { ok: false, text: r.error });
    });

  return (
    <form className="panel in mt-6 flex flex-wrap items-end gap-4 px-6 py-5" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="flex flex-[1_1_180px] flex-col gap-1.5">
        <label htmlFor="kg" className="text-sm font-medium">Sasaran berat (kg)</label>
        <input id="kg" className="field num" inputMode="decimal" value={kgDraft}
          onChange={(e) => { setKg(e.target.value.replace(/[^\d.]/g, "")); setMsg(null); }} />
      </div>
      <div className="flex flex-[1_1_180px] flex-col gap-1.5">
        <label htmlFor="ps" className="text-sm font-medium">Sasaran peserta</label>
        <input id="ps" className="field num" inputMode="numeric" value={pDraft}
          onChange={(e) => { setP(e.target.value.replace(/\D/g, "")); setMsg(null); }} />
      </div>
      <button type="submit" className="primary" disabled={pending || !changed || !kgDraft || !pDraft}>
        {pending ? "Saving…" : "Save targets"}
      </button>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className="m-0 w-full text-sm" style={{ color: msg.ok ? "var(--green)" : "#8E2414" }}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
