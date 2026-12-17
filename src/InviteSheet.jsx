import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Share2, X } from 'lucide-react';

export function InviteSheet({ open, onClose, url, name }) {
  const ref = useRef(null);
  const canvasRef = useRef(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) setCopied(false);
  }, [open]);

  useEffect(() => {
    if (open && canvasRef.current)
      QRCode.toCanvas(canvasRef.current, url, { width: 240, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } }).catch(() => {});
  }, [open, url]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      /* clipboard blocked: the link is on screen to copy by hand */
    }
  };
  const share = async () => {
    try {
      await navigator.share({ title: name, text: `Join "${name}" on BayarHub to see what you owe`, url });
    } catch {
      /* cancelled */
    }
  };

  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-labelledby="invite-h">
      <div className="sheet-inner">
        <div className="sheet-head">
          <h2 id="invite-h">Invite to {name}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <p className="invite-lede">Friends scan this with their phone camera, pick their name, and see what they owe.</p>
        <div className="qr-frame">
          <canvas ref={canvasRef} width={240} height={240} role="img" aria-label="QR code for the group link" />
        </div>
        <p className="invite-url">{url}</p>
        <div className="btn-row">
          <button className="btn secondary md" onClick={copy}>
            <Copy size={18} aria-hidden /> {copied ? 'Copied' : 'Copy link'}
          </button>
          {typeof navigator !== 'undefined' && navigator.share ? (
            <button className="btn primary md" onClick={share}>
              <Share2 size={18} aria-hidden /> Share
            </button>
          ) : (
            <button className="btn primary md" onClick={onClose}>
              Done
            </button>
          )}
        </div>
        <p className="sheet-note">Anyone with this link can see the group&rsquo;s bills.</p>
      </div>
    </dialog>
  );
}
