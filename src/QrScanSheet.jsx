import { useEffect, useRef, useState } from 'react';
import { ImageUp, X } from 'lucide-react';
import { groupCodeIn } from './lib/route.js';

/** The group code in a scanned QR: a BayarHub group link, or just the code. */
export function groupCodeFrom(text) {
  const t = String(text ?? '').trim();
  try {
    return groupCodeIn(new URL(t).pathname);
  } catch {
    return /^[a-z0-9]{8,16}$/.test(t) ? t : null;
  }
}

/** Finds a QR code in an image or video frame. Native detector where there is one, jsQR elsewhere (iPhone). */
async function makeReader() {
  if ('BarcodeDetector' in window) {
    try {
      const formats = await window.BarcodeDetector.getSupportedFormats?.();
      if (!formats || formats.includes('qr_code')) {
        const det = new window.BarcodeDetector({ formats: ['qr_code'] });
        return async (source) => (await det.detect(source))[0]?.rawValue ?? null;
      }
    } catch {
      /* fall through to jsQR */
    }
  }
  const { default: jsQR } = await import('jsqr');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return async (source) => {
    const w = source.videoWidth || source.naturalWidth || source.width;
    const h = source.videoHeight || source.naturalHeight || source.height;
    if (!w || !h) return null;
    const scale = Math.min(1, 800 / Math.max(w, h)); // smaller frames decode faster
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' })?.data ?? null;
  };
}

export function QrScanSheet({ open, onClose, onFound }) {
  const ref = useRef(null);
  const videoRef = useRef(null);
  const photoRef = useRef(null);
  const readerRef = useRef(null);
  const [status, setStatus] = useState('starting'); // starting | scanning | denied | none
  const [note, setNote] = useState('');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const found = (text) => {
    const code = groupCodeFrom(text);
    if (code) {
      onFound(code);
      return true;
    }
    setNote('That QR code isn’t a BayarHub group. Try the one on the leader’s phone.');
    return false;
  };

  useEffect(() => {
    if (!open) return;
    let stream;
    let stopped = false;
    let timer;
    setStatus('starting');
    setNote('');
    (async () => {
      try {
        readerRef.current ??= await makeReader();
        if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        const v = videoRef.current;
        v.srcObject = stream;
        await v.play().catch(() => {});
        setStatus('scanning');
        let last = '';
        const tick = async () => {
          if (stopped) return;
          try {
            const text = v.readyState >= 2 ? await readerRef.current(v) : null;
            if (text && text !== last) {
              last = text;
              if (found(text)) return;
            }
          } catch {
            /* a bad frame: try the next one */
          }
          timer = setTimeout(tick, 120);
        };
        tick();
      } catch (e) {
        if (!stopped) setStatus(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'denied' : 'none');
      }
    })();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const fromPhoto = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setNote('');
    try {
      readerRef.current ??= await makeReader();
      const img = await createImageBitmap(f);
      const text = await readerRef.current(img);
      if (!text) setNote('No QR code found in that photo. Get closer and try again.');
      else found(text);
    } catch {
      setNote('Couldn’t read that photo.');
    }
  };

  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-labelledby="qrscan-h">
      <div className="sheet-inner">
        <div className="sheet-head">
          <h2 id="qrscan-h">Join a group</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <p className="invite-lede">Point your camera at the QR code on the leader&rsquo;s phone.</p>
        <div className={`qr-view ${status}`}>
          <video ref={videoRef} playsInline muted autoPlay aria-label="Camera view" />
          {status === 'scanning' && <span className="qr-aim" aria-hidden />}
          {status !== 'scanning' && (
            <p className="qr-msg">
              {status === 'starting'
                ? 'Starting the camera…'
                : status === 'denied'
                  ? 'Camera access is blocked. Allow it in your browser settings, or scan from a photo.'
                  : 'No camera found. Scan from a photo instead.'}
            </p>
          )}
        </div>
        <p className="qr-note" role="status">
          {note}
        </p>
        <button className="btn secondary md full" onClick={() => photoRef.current?.click()}>
          <ImageUp size={18} aria-hidden /> Scan from a photo
        </button>
        <input ref={photoRef} type="file" accept="image/*" hidden onChange={fromPhoto} />
      </div>
    </dialog>
  );
}
