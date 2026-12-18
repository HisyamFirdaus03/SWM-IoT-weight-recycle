"use client";

import { useEffect, useState, useTransition } from "react";
import { adjust, current, setCount } from "./actions";

// Big buttons for a phone in one hand. Every tap goes to the server straight away and the page
// shows the server's answer, so several staff can count at once without overwriting each other.
export function Counter({ initial, started, day }: { initial: number; started: boolean; day: string }) {
  const [count, setCountState] = useState(initial);
  const [live, setLive] = useState(started);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  // Pick up taps from other phones every 3 s.
  useEffect(() => {
    const t = setInterval(() => { current().then(setCountState).catch(() => {}); }, 3000);
    return () => clearInterval(t);
  }, []);

  const run = (fn: () => Promise<number>) =>
    start(async () => {
      try {
        setCountState(await fn());
        setLive(true);
        setError("");
      } catch {
        setError("Not saved: check the connection and sign-in, then try again.");
      }
    });

  const step = (d: number) => {
    setCountState((c) => Math.max(0, c + d));  // instant feedback; the server's answer replaces it
    run(() => adjust(d));
  };

  return (
    <section className="panel in mx-auto mt-6 flex max-w-md flex-col items-center gap-5 px-6 py-8 text-center">
      <span className="muted text-sm">{day}</span>
      <div className="num text-[96px] font-semibold leading-none tracking-tight" aria-live="polite">{count}</div>
      {/* Always takes its space, so the +1 button doesn't jump up under a thumb after the first tap. */}
      <span className="muted text-sm" style={{ visibility: live ? "hidden" : "visible" }} aria-hidden={live}>
        Not started yet: the board counts people who weighed until the first tap.
      </span>

      <button type="button" className="primary w-full" style={{ height: 96, fontSize: 40 }} onClick={() => step(1)} aria-label="Tambah seorang peserta">
        +1
      </button>
      <div className="grid w-full grid-cols-2 gap-3">
        <button type="button" className="ghost" style={{ height: 56, fontSize: 20 }} onClick={() => step(-1)} disabled={count === 0} aria-label="Tolak seorang peserta">
          −1
        </button>
        <button type="button" className="ghost" style={{ height: 56, fontSize: 20 }} onClick={() => step(5)} aria-label="Tambah lima peserta">
          +5
        </button>
      </div>

      {editing ? (
        <form className="flex w-full gap-2" onSubmit={(e) => {
          e.preventDefault();
          const n = Number(draft);
          if (draft !== "" && Number.isInteger(n) && n >= 0) { run(() => setCount(n)); setEditing(false); }
        }}>
          <input className="field" inputMode="numeric" autoFocus value={draft} onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))} placeholder={String(count)} aria-label="Bilangan peserta" />
          <button type="submit" className="primary">Set</button>
          <button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button>
        </form>
      ) : (
        <button type="button" className="link-btn text-sm" onClick={() => { setDraft(""); setEditing(true); }}>
          Set an exact number…
        </button>
      )}
      {pending && <span className="muted text-xs">Saving…</span>}
      {error && <p role="alert" className="m-0 text-sm" style={{ color: "#8E2414" }}>{error}</p>}
    </section>
  );
}
