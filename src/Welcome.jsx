import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';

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
  const [page, setPage] = useState(null); // one of PAGES' keys while reading the small print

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
  // Enter, then open that part of the app (App listens for this).
  const go = (where) => {
    enter();
    window.dispatchEvent(new CustomEvent('bayarhub:go', { detail: where }));
  };
  const read = (key) => {
    setPage(key);
    gateRef.current?.scrollTo({ top: 0 });
  };
  const Link = ({ to, page: p, children, strong }) => (
    <button type="button" className={strong ? 'gate-link strong' : 'gate-link'} onClick={() => (p ? read(p) : go(to))}>
      {children}
    </button>
  );

  if (page) {
    const doc = PAGES[page];
    return (
      <div ref={gateRef} tabIndex={-1} className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-doc-h">
        <div className="gate-card gate-doc">
          <button type="button" className="gate-back" onClick={() => read(null)}>
            <ArrowLeft size={18} aria-hidden /> Back
          </button>
          <span className="logo gate-logo" role="img" aria-label="BayarHub">
            <span aria-hidden>Bayar</span>
            <span className="hub" aria-hidden>
              hub
            </span>
          </span>
          <h1 id="gate-doc-h">{doc.title}</h1>
          {doc.body}
          <div className="gate-actions">
            <button className="gate-btn" onClick={enter}>
              Understood - Enter
            </button>
          </div>
          <p className="gate-copy">© BayarHub, 2026</p>
        </div>
      </div>
    );
  }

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
        <p>
          <Link page="notice">Notice to Friends Who Never Pay</Link>
        </p>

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
            <Link to="scan">Scan the receipt</Link>, <Link to="items">tap what you ate</Link>, and enable Settle up on your
            group.
          </p>
          <p>
            Start a <Link to="group">group</Link> for step-by-step guidance on getting your money back.
          </p>
          <p>
            <Link page="terms" strong>
              Terms of Splitting
            </Link>
          </p>
          <p>
            <i>
              Visit our <Link to="history">Settle Up Centre</Link> for information and resources to support financial
              health and friendships.
            </i>
          </p>
          <p>
            <Link page="removal">Debt Removal</Link>
          </p>
        </div>

        <p className="gate-copy">© BayarHub, 2026</p>
      </div>
    </div>
  );
}

/** The small print, in full. Tongue in cheek, but everything it says about the app is true. */
const PAGES = {
  notice: {
    title: 'Notice to Friends Who Never Pay',
    body: (
      <div className="gate-prose">
        <p>This notice applies to anyone who has ever said &ldquo;I&rsquo;ll pay you back later&rdquo; and meant it at the time.</p>
        <p>BayarHub keeps the receipts. Every bill shows what you ordered, your share of the tax and service charge, and who paid for it.</p>
        <p>
          In a group, <b>Settle up</b> adds every bill together and shows exactly who pays whom, in as few transfers as possible. Everyone in
          the group sees it.
        </p>
        <p>The leaderboard ranks the group by who spent, paid, owes and is owed the most. Placing first in Owes is not an achievement.</p>
        <p>To leave this list, pay your friend and tap &ldquo;I&rsquo;ve paid&rdquo;.</p>
      </div>
    ),
  },
  terms: {
    title: 'Terms of Splitting',
    body: (
      <ol className="gate-prose gate-terms">
        <li>You pay for what you had. Tap your name on each item, or Mine in a group.</li>
        <li>A shared plate is split evenly between everyone on it. If there were three teh tarik and you had two, you pay for two.</li>
        <li>Tax and service charge are shared in proportion to what each person ordered, not evenly.</li>
        <li>Amounts round to the smallest coin of the currency. Leftover sen go to whoever is closest to the next one, never to nobody.</li>
        <li>Whoever paid the bill is owed everyone else&rsquo;s share.</li>
        <li>In a group, only the person who added a bill can change it.</li>
        <li>&ldquo;Later&rdquo; is not a payment method.</li>
      </ol>
    ),
  },
  removal: {
    title: 'Debt Removal',
    body: (
      <div className="gate-prose">
        <p>BayarHub can remove any debt. There is one method, and it always works.</p>
        <ol className="gate-terms">
          <li>Open the group and find yourself in Settle up.</li>
          <li>Pay the person shown, the amount shown, in your bank or e-wallet app.</li>
          <li>Tap &ldquo;I&rsquo;ve paid&rdquo;. The debt comes off for everyone straight away.</li>
        </ol>
        <p>Requests to remove a debt by any other means, including &ldquo;we&rsquo;re friends what&rdquo;, cannot be processed.</p>
      </div>
    ),
  },
};
