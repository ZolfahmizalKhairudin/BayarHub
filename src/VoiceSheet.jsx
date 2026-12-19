import { useEffect, useRef, useState } from "react";
import { X, Check, AlertTriangle, Mic, RotateCcw, Square } from "lucide-react";
import {
  canRecord,
  hearOrder,
  MAX_SECONDS,
  recordingType,
} from "./lib/voice.js";
import { formatMoney } from "./lib/split.js";

/**
 * Bottom sheet for saying the order out loud: records as soon as it opens,
 * then shows what it heard to confirm. `onAdd(result)` gets the chosen items, each with `who`.
 */
export function VoiceSheet({ open, people, code, onClose, onAdd }) {
  const ref = useRef(null);
  const rec = useRef(null);
  const [state, setState] = useState({ phase: "idle" });
  const [secs, setSecs] = useState(0);
  const [picked, setPicked] = useState([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // Start recording whenever the sheet opens (or "Try again").
  useEffect(() => {
    if (!open) return;
    if (!canRecord()) {
      setState({ phase: "unsupported" });
      return;
    }
    let stopped = false;
    let stream;
    let timer;
    setSecs(0);
    setState({ phase: "starting" });
    navigator.mediaDevices
      .getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      .then((s) => {
        stream = s;
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        const type = recordingType();
        const mr = new MediaRecorder(
          s,
          type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined,
        );
        const chunks = [];
        mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        mr.onstop = () => {
          clearInterval(timer);
          s.getTracks().forEach((t) => t.stop());
          if (stopped) return;
          const blob = new Blob(chunks, {
            type: mr.mimeType || type || "audio/webm",
          });
          if (blob.size < 1000) return setState({ phase: "empty" });
          setState({ phase: "reading" });
          hearOrder(blob, people.map((p) => p.name).filter(Boolean))
            .then((r) => {
              if (stopped) return;
              if (!r.items.length) return setState({ phase: "empty" });
              setPicked(r.items.map(() => true));
              setState({ phase: "review", result: r });
            })
            .catch(() => !stopped && setState({ phase: "error" }));
        };
        rec.current = mr;
        mr.start(1000);
        setState({ phase: "recording" });
        const t0 = Date.now();
        timer = setInterval(() => {
          const n = Math.floor((Date.now() - t0) / 1000);
          setSecs(n);
          if (n >= MAX_SECONDS && mr.state === "recording") mr.stop();
        }, 250);
      })
      .catch(() => !stopped && setState({ phase: "denied" }));
    return () => {
      stopped = true;
      clearInterval(timer);
      if (rec.current?.state === "recording") rec.current.stop();
      rec.current = null;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = () => rec.current?.state === "recording" && rec.current.stop();
  const again = () => setAttempt((n) => n + 1);

  const r = state.result;
  const money = (n) => formatMoney(Math.round(n * 100), r?.currency || code);
  const chosen = r ? r.items.filter((_, i) => picked[i]) : [];
  const nameList = (who) => (who.length ? who.join(", ") : "Nobody named");
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

  return (
    <dialog
      ref={ref}
      className="sheet scan voice"
      onClose={onClose}
      aria-labelledby="voice-h"
    >
      <div className="sheet-inner">
        <div className="sheet-head">
          <h2 id="voice-h">
            <Mic size={20} aria-hidden /> Say the order
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {(state.phase === "starting" || state.phase === "recording") && (
          <div className="voice-rec">
            <p className="voice-tip">
              Say each item, its price and who had it.
              <span>
                &ldquo;Nasi lemak twelve ringgit for Ali. Three teh tarik, two
                fifty each, everyone.&rdquo;
              </span>
            </p>
            <button
              className={
                state.phase === "recording" ? "voice-btn live" : "voice-btn"
              }
              onClick={stop}
              disabled={state.phase !== "recording"}
              aria-label="Stop and read what I said"
            >
              <Square size={26} aria-hidden />
            </button>
            <p className="voice-clock" aria-live="off">
              {state.phase === "recording" ? (
                <>
                  <span className="voice-dot" aria-hidden /> Listening {clock}
                  <small> / 1:00</small>
                </>
              ) : (
                "Starting the mic…"
              )}
            </p>
            <p className="hint">Tap the button when you&rsquo;re done.</p>
          </div>
        )}

        {state.phase === "reading" && (
          <div className="scan-reading" aria-live="polite">
            <div className="scan-progress">
              <strong>Working out the order…</strong>
              <div
                className="bar-track indeterminate"
                role="progressbar"
                aria-label="Working out the order"
              >
                <div className="bar-fill" />
              </div>
            </div>
          </div>
        )}

        {["empty", "error", "denied", "unsupported"].includes(state.phase) && (
          <div className="scan-fail">
            <AlertTriangle size={22} aria-hidden />
            <div>
              <strong>
                {state.phase === "denied"
                  ? "The mic is blocked"
                  : state.phase === "unsupported"
                    ? "This browser can’t record"
                    : state.phase === "error"
                      ? "Couldn’t make that out"
                      : "No items heard"}
              </strong>
              <p>
                {state.phase === "denied"
                  ? "Allow the microphone for this site in your browser settings, then try again."
                  : state.phase === "unsupported"
                    ? "Open BayarHub in Safari or Chrome to use your voice, or type the items instead."
                    : state.phase === "error"
                      ? "Check your connection and try again."
                      : "Say the item name and its price, like “Roti canai, two ringgit”."}
              </p>
            </div>
            {state.phase !== "unsupported" && (
              <button className="btn primary full" onClick={again}>
                <RotateCcw size={18} /> Try again
              </button>
            )}
          </div>
        )}

        {state.phase === "review" && r && (
          <>
            <p className="scan-lead">
              Heard {r.items.length} item{r.items.length === 1 ? "" : "s"}
              {r.name ? ` at ${r.name}` : ""}. Untick anything that&rsquo;s
              wrong; you can fix names and prices after adding.
            </p>
            <ul className="scan-list">
              {r.items.map((it, i) => (
                <li key={i}>
                  <label className={picked[i] ? "scan-row on" : "scan-row"}>
                    <input
                      type="checkbox"
                      checked={picked[i]}
                      onChange={() =>
                        setPicked((p) => p.map((v, j) => (j === i ? !v : v)))
                      }
                    />
                    <span className="tick" aria-hidden>
                      <span className="swap-ico">
                        <Check size={14} />
                      </span>
                    </span>
                    <span className="scan-name">
                      {it.name}
                      {it.qty > 1 && <em> ×{it.qty}</em>}
                      <small>{nameList(it.who)}</small>
                    </span>
                    <span className="scan-price">
                      {it.price > 0 ? (
                        money(it.price * it.qty)
                      ) : (
                        <small>No price</small>
                      )}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            {r.pct != null && (
              <p className="scan-note">
                Tax will be set to <strong>{r.pct}%</strong>.
              </p>
            )}
            <div className="scan-actions">
              <button className="btn secondary" onClick={again}>
                <Mic size={18} /> Say again
              </button>
              <button
                className="btn primary"
                disabled={!chosen.length}
                onClick={() => onAdd({ ...r, items: chosen })}
              >
                Add {chosen.length} item{chosen.length === 1 ? "" : "s"}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
