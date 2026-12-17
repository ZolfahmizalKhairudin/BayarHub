import { useEffect, useRef, useState } from 'react';

const KEY = 'bayarhub:welcomed';

/** The first-visit gate: a joke "you must be this responsible to enter" screen, shown once per phone. */
export default function Welcome() {
  const [show, setShow] = useState(() => {
    try {
      return !localStorage.getItem(KEY);
    } catch {
      return false;
    }
  });
  const gateRef = useRef(null);

  useEffect(() => {
    if (!show) return;
    const html = document.documentElement;
    const was = html.style.overflow;
    html.style.overflow = 'hidden';
    gateRef.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = was;
    };
  }, [show]);

  if (!show) return null;
  const enter = () => {
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch {
      /* private mode: it just shows again next time */
    }
    setShow(false);
  };

  return (
    <div ref={gateRef} tabIndex={-1} className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-h">
      <div className="gate-card">
        <span className="logo gate-logo" role="img" aria-label="BayarHub">
          <span aria-hidden>Bayar</span>
          <span className="hub" aria-hidden>
            hub
          </span>
        </span>
        <h1 id="gate-h">This is a bill&#8209;splitting website</h1>
        <p className="gate-pill">Notice to Users</p>
        <p className="gate-body">
          This website contains money-restricted materials including itemised receipts, service charge and explicit
          depictions of who owes whom. By entering, you affirm that you will pay your share, or the amount agreed in the
          group you are splitting with, and you consent to seeing exactly how much you owe.
        </p>
        <p className="gate-hot">Notice to Friends Who Never Pay</p>

        <div className="gate-actions">
          <button className="gate-btn" onClick={enter}>
            I pay my share - Enter
          </button>
          <button className="gate-btn" onClick={enter}>
            I owe people - Enter anyway
          </button>
        </div>

        <div className="gate-fine">
          <p className="gate-fine-h">Friendship Controls</p>
          <p>
            <span className="gate-hot">Scan the receipt</span>, <span className="gate-hot">tap what you ate</span>, and
            enable Settle up on your group.
          </p>
          <p>
            Start a <span className="gate-hot">group</span> for step-by-step guidance on getting your money back.
          </p>
          <p className="gate-hot strong">Terms of Splitting</p>
          <p>
            <i>
              Visit our <span className="gate-hot">Settle Up Centre</span> for information and resources to support
              financial health and friendships.
            </i>
          </p>
          <p className="gate-hot">Debt Removal</p>
        </div>

        <p className="gate-copy">© BayarHub, 2026</p>
      </div>
    </div>
  );
}
