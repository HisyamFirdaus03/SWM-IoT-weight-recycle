"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Device = { id: string; location: string | null };
type Result = { status: "ok" | "notfound" | "error"; title: string; detail: string; at: Date };

// The USB scanner acts as a keyboard: it "types" the QR's text and presses Enter. This page keeps
// its input focused all the time, sends each code to the server for the chosen scale, and shows a
// big tick or cross with a beep so the person in the queue knows it worked.
export function ScanStation({ devices }: { devices: Device[] }) {
  const [deviceId, setDeviceId] = useState(devices[0]?.id ?? "");
  const [last, setLast] = useState<Result | null>(null);
  const [history, setHistory] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const audio = useRef<AudioContext | null>(null);

  // Keep the scan box focused, whatever was clicked.
  useEffect(() => {
    const refocus = () => setTimeout(() => {
      if (document.activeElement?.tagName !== "SELECT") input.current?.focus();
    }, 0);
    refocus();
    document.addEventListener("click", refocus);
    window.addEventListener("focus", refocus);
    return () => {
      document.removeEventListener("click", refocus);
      window.removeEventListener("focus", refocus);
    };
  }, []);

  const beep = useCallback((ok: boolean) => {
    try {
      audio.current ??= new AudioContext();
      const ctx = audio.current;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = ok ? 1320 : 220;
      g.gain.value = 0.15;
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + (ok ? 0.12 : 0.45));
    } catch {}
  }, []);

  async function send(code: string) {
    if (!code || !deviceId) return;
    setBusy(true);
    let r: Result;
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, code }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 401) r = { status: "error", title: "Signed out", detail: "Reload the page and sign in again", at: new Date() };
      else if (!res.ok) r = { status: "error", title: "Not sent", detail: j.error ?? `Server error ${res.status}`, at: new Date() };
      else if (j.found) r = { status: "ok", title: j.name, detail: `${j.accountNo} → ${deviceId}`, at: new Date() };
      else r = { status: "notfound", title: "Account not found", detail: `${j.accountNo} was still sent to ${deviceId}`, at: new Date() };
    } catch {
      r = { status: "error", title: "No connection", detail: "Check the laptop's internet, then scan again", at: new Date() };
    }
    beep(r.status === "ok");
    setLast(r);
    setHistory((h) => [r, ...h].slice(0, 6));
    setBusy(false);
  }

  const tone = {
    ok: { bg: "var(--green-tint)", fg: "var(--green-dark)", mark: "✓" },
    notfound: { bg: "var(--amber-tint)", fg: "var(--amber-ink)", mark: "!" },
    error: { bg: "#FBE7E4", fg: "#8F2B1F", mark: "✕" },
  };
  const t = last ? tone[last.status] : null;

  return (
    <div className="mx-auto w-full max-w-[880px] px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-[26px] font-semibold tracking-tight">Scan station</h1>
          <p className="muted m-0 mt-1.5">Plug the USB scanner into this laptop and keep this page open. Each scan goes to the scale below.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="muted">Scale</span>
          <select
            id="scan-device"
            className="field"
            style={{ width: "auto", height: 36 }}
            value={deviceId}
            onChange={(e) => {
              setDeviceId(e.target.value);
              input.current?.focus();
            }}
          >
            {devices.map((d) => (
              <option key={d.id} value={d.id}>{d.id}{d.location ? ` · ${d.location}` : ""}</option>
            ))}
          </select>
        </label>
      </div>

      <div
        className="panel mt-6 flex min-h-[260px] flex-col items-center justify-center gap-2 p-8 text-center"
        style={t ? { background: t.bg, borderColor: "transparent", color: t.fg } : undefined}
        aria-live="polite"
      >
        {last && t ? (
          <>
            <div className="text-[64px] font-semibold leading-none">{t.mark}</div>
            <div className="text-[30px] font-semibold">{last.title}</div>
            <div className="num text-sm opacity-80">{last.detail}</div>
          </>
        ) : (
          <>
            <div className="text-[26px] font-semibold">Ready to scan</div>
            <div className="muted">Hold the KITARecycle QR on your phone under the scanner</div>
          </>
        )}
      </div>

      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          const code = input.current?.value ?? "";
          if (input.current) input.current.value = "";
          send(code.trim());
        }}
      >
        <label htmlFor="scan-input" className="muted text-sm">Scanner input (or type an account number and press Enter)</label>
        <input
          id="scan-input"
          ref={input}
          className="field num mt-1.5"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder={busy ? "Sending…" : "Waiting for a scan"}
        />
      </form>

      {history.length > 0 && (
        <table className="tbl mt-6">
          <thead><tr><th>Time</th><th>Result</th><th>Details</th></tr></thead>
          <tbody>
            {history.map((h, i) => (
              <tr key={i}>
                <td className="num">{h.at.toLocaleTimeString()}</td>
                <td>{h.status === "ok" ? "✓ " : h.status === "notfound" ? "! " : "✕ "}{h.title}</td>
                <td className="num muted">{h.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
