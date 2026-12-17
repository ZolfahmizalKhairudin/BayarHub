// Receipt reading. readReceiptAI sends a resized photo to /api/scan (Gemini);
// readReceipt is the on-device fallback: Tesseract loads only when needed and
// the photo stays on the phone.

const MAX_SIDE = 1800;

async function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* fall through to <img> for formats createImageBitmap rejects */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Downscale, greyscale and stretch contrast: thermal receipts are faint and grey. */
export async function prepareImage(file) {
  const src = await loadBitmap(file);
  const w0 = src.width;
  const h0 = src.height;
  const scale = Math.min(1, MAX_SIDE / Math.max(w0, h0));
  const w = Math.round(w0 * scale);
  const h = Math.round(h0 * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0, w, h);
  src.close?.();

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const g = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;
    d[i] = g;
    hist[g | 0]++;
  }
  // Stretch between the 2nd and 98th percentiles.
  const n = w * h;
  let lo = 0;
  let hi = 255;
  for (let acc = 0; lo < 255 && (acc += hist[lo]) < n * 0.02; lo++);
  for (let acc = 0; hi > 0 && (acc += hist[hi]) < n * 0.02; hi--);
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.max(0, Math.min(255, ((d[i] - lo) * 255) / span));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * @param {File} file
 * @param {(p:{stage:string, progress:number}) => void} onProgress
 * @returns {Promise<string>}
 */
export async function readReceipt(file, onProgress = () => {}) {
  onProgress({ stage: 'Preparing photo', progress: 0.02 });
  const canvas = await prepareImage(file);
  onProgress({ stage: 'Loading reader', progress: 0.08 });
  const { createWorker, PSM } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') onProgress({ stage: 'Reading receipt', progress: 0.3 + m.progress * 0.7 });
      else if (typeof m.progress === 'number') onProgress({ stage: 'Loading reader', progress: 0.08 + m.progress * 0.22 });
    },
  });
  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM?.SINGLE_BLOCK ?? '6', // keeps each row's name and price together
      preserve_interword_spaces: '1',
    });
    const { data } = await worker.recognize(canvas);
    onProgress({ stage: 'Done', progress: 1 });
    return data.text || '';
  } finally {
    await worker.terminate();
  }
}

/** A colour JPEG small enough to send (long side 1600px), as base64. */
async function photoForUpload(file) {
  const src = await loadBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(src.width, src.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(src.width * scale);
  canvas.height = Math.round(src.height * scale);
  canvas.getContext('2d').drawImage(src, 0, 0, canvas.width, canvas.height);
  src.close?.();
  const url = canvas.toDataURL('image/jpeg', 0.85);
  return url.slice(url.indexOf(',') + 1);
}

/**
 * Read the receipt with Gemini on the server.
 * Resolves to a parseReceipt()-shaped result; rejects when AI is unavailable.
 */
export async function readReceiptAI(file, onProgress = () => {}) {
  if (!navigator.onLine) throw new Error('offline');
  onProgress({ stage: 'Preparing photo', progress: 0.1 });
  const image = await photoForUpload(file);
  onProgress({ stage: 'Reading with AI', progress: 0.35 });
  // Creep the bar while we wait; the request gives no progress of its own.
  let p = 0.35;
  const tick = setInterval(() => onProgress({ stage: 'Reading with AI', progress: (p += (0.92 - p) * 0.08) }), 300);
  try {
    const res = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image, mime: 'image/jpeg' }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`scan ${res.status}`);
    const { receipt } = await res.json();
    if (!receipt?.items) throw new Error('bad response');
    onProgress({ stage: 'Done', progress: 1 });
    return receipt;
  } finally {
    clearInterval(tick);
  }
}
