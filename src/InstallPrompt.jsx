import { useEffect, useState } from 'react';
import { Share, X } from 'lucide-react';

const KEY = 'bayarhub:install';

// Chrome offers install once, early: keep the offer until we're ready to show it.
let offer = null;
const waiting = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offer = e;
    waiting.forEach((fn) => fn());
  });
  window.addEventListener('appinstalled', () => {
    offer = null;
    try {
      localStorage.setItem(KEY, 'installed');
    } catch {
      /* fine */
    }
    waiting.forEach((fn) => fn());
  });
}

const installed = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
// iPhone and iPad (iPadOS says it's a Mac, but has touch). Every iOS browser can add to the home screen from Share.
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const seen = () => {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return true;
  }
};
const welcomed = () => {
  try {
    return !!localStorage.getItem('bayarhub:welcomed');
  } catch {
    return false;
  }
};

/** A one-time card suggesting the home-screen app: an Install button on Android, steps on iPhone. */
export default function InstallPrompt() {
  const [kind, setKind] = useState(null); // 'offer' | 'ios' | null
  const [, bump] = useState(0);

  useEffect(() => {
    if (installed() || seen()) return;
    const refresh = () => bump((n) => n + 1);
    waiting.add(refresh);
    // Give people a moment with the app first; sooner on a group page, where notifications need it.
    const delay = location.pathname.startsWith('/g/') ? 4000 : 12000;
    const t = setInterval(() => {
      if (!welcomed() || document.querySelector('dialog[open]')) return;
      if (offer) setKind('offer');
      else if (isIOS()) setKind('ios');
      else return;
      clearInterval(t);
    }, delay);
    return () => {
      clearInterval(t);
      waiting.delete(refresh);
    };
  }, []);

  if (!kind || seen() || installed() || (kind === 'offer' && !offer)) return null;

  const done = (value = 'dismissed') => {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      /* fine */
    }
    setKind(null);
  };
  const install = async () => {
    const e = offer;
    if (!e) return done();
    e.prompt();
    const { outcome } = await e.userChoice.catch(() => ({ outcome: 'dismissed' }));
    offer = null;
    done(outcome === 'accepted' ? 'installed' : 'dismissed');
  };

  return (
    <aside className="install" role="dialog" aria-labelledby="install-h" aria-describedby="install-p">
      <img className="install-icon" src="/apple-touch-icon.png" alt="" width="44" height="44" />
      <div className="install-text">
        <strong id="install-h">{kind === 'ios' ? 'Put BayarHub on your home screen' : 'Install BayarHub'}</strong>
        <p id="install-p">
          {kind === 'ios' ? (
            <>
              Tap <Share size={14} aria-label="Share" className="install-share" /> Share, then <b>Add to Home Screen</b>. It opens full
              screen and can tell you about new bills.
            </>
          ) : (
            'Opens full screen and tells you about new bills.'
          )}
        </p>
      </div>
      {kind === 'offer' ? (
        <div className="install-actions">
          <button className="btn primary md" onClick={install}>
            Install
          </button>
          <button className="icon-btn" onClick={() => done()} aria-label="Not now">
            <X size={18} />
          </button>
        </div>
      ) : (
        <button className="icon-btn install-close" onClick={() => done()} aria-label="Got it">
          <X size={18} />
        </button>
      )}
    </aside>
  );
}
