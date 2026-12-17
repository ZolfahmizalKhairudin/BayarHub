// On-device receipt OCR. Tesseract loads only when someone scans, and the
// photo never leaves the phone (only the OCR engine and language data are fetched).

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
