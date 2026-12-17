import { formatMoney } from './split.js';
import { currency } from './currencies.js';

const W = 1080;
const PAD = 72;
const FONT = "'Archivo Variable', system-ui, sans-serif";

const C = {
  shell: '#000000',
  white: '#ffffff',
  paper: '#fafaf9',
  ink: '#1a1a1a',
  ink2: '#4a4a4a',
  ink3: '#6b6b6b',
  line: 'rgba(0,0,0,0.12)',
  hub: '#f7971d',
  warn: '#8a4a00',
};

function setFont(ctx, weight, size, stretch = 'normal') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  if ('fontStretch' in ctx) ctx.fontStretch = stretch;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
}

function fit(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t + '…';
}

/**
 * Draw the split as a shareable PNG.
 * @param {{ bill, split, conv, people: Array<{name:string, color:string}>, settle?: string[], settled?: boolean[], payer?: string, rateNote?: string }} data
 * @returns {Promise<Blob>}
 */
export async function renderSplitImage({ bill, split, conv, people, settle = [], settled = [], payer = '', rateNote }) {
  const code = currency(bill.currency).code;
  const fmt = (c) => formatMoney(c, code);
  await Promise.all([
    document.fonts.load(`800 40px ${FONT}`),
    document.fonts.load(`600 40px ${FONT}`),
  ]).catch(() => {});

  // People who owe nothing are left off the picture (the payer always stays).
  const rows = people.map((p, i) => ({ ...p, i })).filter((r) => split.people[r.i].total > 0 || settle[r.i]);
  const hasSettle = rows.some((r) => settle[r.i]);
  const ROW = (conv ? 148 : 124) + (hasSettle ? 44 : 0);
  const headerH = 300;
  const listH = rows.length * ROW;
  const sumH = 64 * 2 + 120 + (conv ? 56 : 0) + (split.unassigned > 0 ? 56 : 0);
  const footH = 120;
  const H = headerH + 56 + listH + 40 + sumH + footH;

  const scale = 1;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.textBaseline = 'alphabetic';

  // paper
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);

  // header: logo lockup, bill name, date
  ctx.fillStyle = C.shell;
  ctx.fillRect(0, 0, W, headerH);
  setFont(ctx, 800, 52);
  ctx.fillStyle = C.white;
  ctx.fillText('Bayar', PAD, 112);
  const bw = ctx.measureText('Bayar').width;
  const hubW = ctx.measureText('hub').width + 28;
  ctx.fillStyle = C.hub;
  roundRect(ctx, PAD + bw + 8, 62, hubW, 66, 12);
  ctx.fill();
  ctx.fillStyle = C.shell;
  ctx.fillText('hub', PAD + bw + 22, 112);

  setFont(ctx, 700, 44);
  ctx.fillStyle = C.white;
  ctx.fillText(fit(ctx, bill.name.trim() || 'Bill split', W - PAD * 2), PAD, 200);
  setFont(ctx, 500, 30);
  ctx.fillStyle = '#b4b4b4';
  const when = new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(
    bill.updatedAt || Date.now(),
  );
  ctx.fillText(
    fit(ctx, `${when} · ${bill.mode === 'equal' ? 'split equally' : 'split by item'}${payer ? ` · paid by ${payer}` : ''}`, W - PAD * 2),
    PAD,
    250,
  );

  // people
  let y = headerH + 56;
  rows.forEach((p, n) => {
    const { i } = p;
    const s = split.people[i];
    const top = y;
    // dot
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(PAD + 11, top + 44, 11, 0, Math.PI * 2);
    ctx.fill();
    // amount (right)
    setFont(ctx, 800, 52, 'expanded');
    ctx.fillStyle = settled[i] ? C.ink3 : C.ink;
    ctx.textAlign = 'right';
    const amt = fmt(s.total);
    ctx.fillText(amt, W - PAD, top + 62);
    const amtW = ctx.measureText(amt).width;
    if (settled[i]) {
      // Paid back: strike the amount through.
      ctx.fillRect(W - PAD - amtW, top + 44, amtW, 5);
    }
    if (conv) {
      setFont(ctx, 700, 30, 'semi-expanded');
      ctx.fillStyle = C.ink3;
      ctx.fillText(`≈ ${formatMoney(conv.people[i], conv.currency)}`, W - PAD, top + 108);
    }
    ctx.textAlign = 'left';
    // name + meta
    setFont(ctx, 700, 40);
    ctx.fillStyle = C.ink;
    ctx.fillText(fit(ctx, p.name, W - PAD * 2 - amtW - 70), PAD + 40, top + 58);
    setFont(ctx, 500, 28);
    ctx.fillStyle = C.ink3;
    const meta =
      bill.mode === 'items'
        ? `${s.lines.length} item${s.lines.length === 1 ? '' : 's'} ${fmt(s.subtotal)} · tax ${fmt(s.tax)}`
        : `share ${fmt(s.subtotal)} · tax ${fmt(s.tax)}`;
    ctx.fillText(fit(ctx, meta, W - PAD * 2 - 40 - (conv ? 260 : 0)), PAD + 40, top + 100);
    if (settle[i]) {
      setFont(ctx, 700, 28);
      ctx.fillStyle = C.ink;
      ctx.fillText(fit(ctx, settle[i], W - PAD * 2 - 40), PAD + 40, top + (conv ? 150 : 142));
    }
    // divider
    y += ROW;
    if (n < rows.length - 1) {
      ctx.fillStyle = C.line;
      ctx.fillRect(PAD, y - 1, W - PAD * 2, 2);
    }
  });

  // totals
  y += 40;
  ctx.fillStyle = C.ink;
  ctx.fillRect(PAD, y, W - PAD * 2, 3);
  y += 64;
  const sumRow = (label, value, strong) => {
    setFont(ctx, strong ? 800 : 500, strong ? 48 : 32, strong ? 'expanded' : 'normal');
    ctx.fillStyle = strong ? C.ink : C.ink2;
    ctx.textAlign = 'left';
    ctx.fillText(label, PAD, y);
    ctx.textAlign = 'right';
    ctx.fillText(value, W - PAD, y);
    ctx.textAlign = 'left';
  };
  sumRow('Subtotal', fmt(split.subtotal));
  y += 64;
  sumRow(`Tax ${Number(bill.taxRate) || 0}%`, fmt(split.tax));
  y += 92;
  sumRow('Total', fmt(split.total), true);
  if (conv) {
    y += 56;
    setFont(ctx, 600, 28);
    ctx.fillStyle = C.ink3;
    ctx.textAlign = 'right';
    ctx.fillText(`≈ ${formatMoney(conv.total, conv.currency)}${rateNote ? ` · ${rateNote}` : ''}`, W - PAD, y);
    ctx.textAlign = 'left';
  }
  if (split.unassigned > 0) {
    y += 56;
    setFont(ctx, 600, 28);
    ctx.fillStyle = C.warn;
    ctx.fillText(`${fmt(split.unassigned)} not assigned to anyone yet`, PAD, y);
  }

  // footer
  setFont(ctx, 600, 26);
  ctx.fillStyle = C.ink3;
  ctx.textAlign = 'center';
  ctx.fillText(`Split with BayarHub · ${location.host}`, W / 2, H - 56);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'));
}
