// Voice entry: record a short clip on the phone, then have the server turn it into items.

export const MAX_SECONDS = 60;

/** Can this browser record audio at all? */
export const canRecord = () =>
  typeof window !== "undefined" &&
  !!navigator.mediaDevices?.getUserMedia &&
  typeof window.MediaRecorder !== "undefined";

/** The best format this browser records in (Safari gives mp4, Chrome and Firefox webm/ogg). */
export function recordingType() {
  for (const t of [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ]) {
    if (MediaRecorder.isTypeSupported?.(t)) return t;
  }
  return "";
}

const toBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () =>
      resolve(String(r.result).slice(String(r.result).indexOf(",") + 1));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

/** Send the clip; resolves to the receipt-shaped order with `who` on each item. */
export async function hearOrder(blob, people) {
  if (!navigator.onLine) throw new Error("offline");
  const audio = await toBase64(blob);
  const res = await fetch("/api/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ audio, mime: blob.type || "audio/webm", people }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`voice ${res.status}`);
  const { receipt } = await res.json();
  if (!receipt?.items) throw new Error("bad response");
  return receipt;
}

const EVERYONE = new Set([
  "everyone",
  "all",
  "semua",
  "everybody",
  "all of us",
  "kongsi semua",
]);
const norm = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

/**
 * Match spoken names to the bill's people.
 * Returns { ids, everyone, unknown }: unknown names didn't match anyone.
 */
export function matchPeople(who, people) {
  const ids = [];
  const unknown = [];
  let everyone = false;
  for (const raw of who ?? []) {
    const n = norm(raw);
    if (!n) continue;
    if (EVERYONE.has(n)) {
      everyone = true;
      continue;
    }
    const hit =
      people.find((p) => norm(p.name) === n) ??
      people.find(
        (p) =>
          norm(p.name) &&
          (norm(p.name).startsWith(n) || n.startsWith(norm(p.name))),
      ) ??
      people.find(
        (p) => norm(p.name).split(" ")[0] === n.split(" ")[0] && norm(p.name),
      );
    if (hit) {
      if (!ids.includes(hit.id)) ids.push(hit.id);
    } else if (!unknown.some((u) => norm(u) === n))
      unknown.push(String(raw).trim());
  }
  return { ids, everyone, unknown };
}
