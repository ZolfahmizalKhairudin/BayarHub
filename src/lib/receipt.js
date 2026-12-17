// Turn OCR text from a restaurant receipt into items and charges.
// Heuristic by design: the user reviews everything before it is added.

const MONEY = /(-?)(?:RM|S\$|\$|Rp|฿|₱)?\s*(\d{1,3}(?:[,\s]\d{3})*(?:[.,]\d{2})|\d+[.,]\d{2})\s*(?:[A-Z]{1,2}|\*)?$/i;

// Whole-unit currencies (Rp, ₫, ¥, ₩) print "25.000" or "25,000" with no decimals.
const MONEY_WHOLE = /(-?)(?:Rp\.?|IDR|VND|¥|₩|₫|JPY|KRW)?\s*(\d{1,3}(?:[.,\s]\d{3})+|\d{2,7})\s*(?:[A-Z]{1,2}|\*|đ|₫)?$/i;

const SKIP = [
  /\b(sub\s*-?\s*total|subtotal|jumlah\s*kecil)\b/i,
  /\b(grand\s*total|total|jumlah|amount\s*due|nett?)\b/i,
  /\b(round(ing)?|pembundaran|adj(ustment)?)\b/i,
  /\b(cash|tunai|change|baki|balance|tender(ed)?|paid|payment|bayaran)\b/i,
  /\b(visa|master\s*card|mastercard|amex|debit|credit|card|e-?wallet|tng|touch\s*'?n\s*go|grabpay|boost|duitnow|qr)\b/i,
  /\b(tel|phone|fax|invoice|inv|receipt|resit|bill\s*no|order\s*no|table|meja|pax|cashier|server|date|time|tarikh|masa)\b/i,
  /\b(reg(istration)?\s*no|sst\s*(reg|id|no)|gst\s*(reg|id|no)|co\.?\s*no|tin)\b/i,
  /\b(qty|item\s*count|no\.?\s*of\s*items|total\s*items)\b/i,
];

const SERVICE = /\b(service\s*charge|svc\s*chg|svc|s\s*\/\s*c|serv(ice)?\s*chg|caj\s*perkhidmatan)\b/i;
const TAX = /\b(sst|gst|vat|tax|cukai|service\s*tax|ppn|pb1)\b/i;
const DISCOUNT = /\b(disc(ount)?|diskaun|promo|voucher|less)\b/i;
const SUBTOTAL = /\b(sub\s*-?\s*total|subtotal|jumlah\s*kecil)\b/i;
const TOTAL = /\b(grand\s*total|total|jumlah|amount\s*due|nett?\s*total)\b/i;
const PERCENT = /(\d{1,2}(?:\.\d{1,2})?)\s*%/;

export function parseAmount(raw, whole = false) {
  let s = raw.replace(/\s/g, '');
  if (whole) return parseFloat(s.replace(/[.,]/g, ''));
  // "1.234,50" or "12,50" (comma decimals) vs "1,234.50"
  if (/,\d{2}$/.test(s) && !/\.\d{2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : NaN;
}

function cleanName(name) {
  return name
    .replace(/^[\s\-*#.:|]+/, '')
    .replace(/^\d{3,}\s+/, '') // item codes like "1023 Nasi Lemak"
    .replace(/[\s.:|*_-]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Pull "2 x 3.50", "2 @ 3.50", "2X", or a leading "2 " quantity out of a line. */
function splitQty(text) {
  let m = text.match(/(\d{1,2})\s*[x×@]\s*(?:RM\s*)?(\d+[.,]\d{2})(?!\d)/i);
  if (m) return { qty: +m[1], unit: parseAmount(m[2]), rest: text.replace(m[0], ' ') };
  m = text.match(/^\s*(\d{1,2})\s*[x×]\s+/i) || text.match(/\s(\d{1,2})\s*[x×]\s*$/i);
  if (m) return { qty: +m[1], unit: null, rest: text.replace(m[0], ' ') };
  m = text.match(/^\s*(\d{1,2})\s+(?=[A-Za-z])/);
  if (m && +m[1] > 0) return { qty: +m[1], unit: null, rest: text.slice(m[0].length) };
  return { qty: 1, unit: null, rest: text };
}

/**
 * @param {string} text raw OCR text
 * @returns {{
 *   name: string, items: Array<{name:string, qty:number, price:number}>,
 *   itemsTotal:number, subtotal:number|null, tax:number, taxPct:number|null,
 *   service:number, servicePct:number|null, discount:number, total:number|null
 * }}
 */
export function parseReceipt(text, { decimals = 2 } = {}) {
  const whole = decimals === 0;
  const moneyRe = whole ? MONEY_WHOLE : MONEY;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/[|]/g, ' ').replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean);

  const out = { name: '', items: [], itemsTotal: 0, subtotal: null, tax: 0, taxPct: null, service: 0, servicePct: null, discount: 0, total: null };
  let seenMoney = false;

  for (const line of lines) {
    const m = line.match(moneyRe);
    if (!m) {
      // The store name is usually the first wordy line above any prices.
      if (!seenMoney && !out.name && /[A-Za-z]{3,}/.test(line) && line.length <= 40 && !SKIP.some((r) => r.test(line))) {
        out.name = line.replace(/[^\p{L}\p{N}&'’ .-]/gu, '').trim();
      }
      continue;
    }
    seenMoney = true;
    const amount = parseAmount(m[2], whole) * (m[1] === '-' ? -1 : 1);
    if (!Number.isFinite(amount)) continue;
    const label = line.slice(0, m.index).trim();
    const pct = label.match(PERCENT);

    if (SERVICE.test(label)) {
      out.service += amount;
      if (pct) out.servicePct = +pct[1];
      continue;
    }
    if (TAX.test(label)) {
      out.tax += amount;
      if (pct) out.taxPct = +pct[1];
      continue;
    }
    if (DISCOUNT.test(label)) {
      out.discount += Math.abs(amount);
      continue;
    }
    if (SUBTOTAL.test(label)) {
      out.subtotal = amount;
      continue;
    }
    if (TOTAL.test(label)) {
      // Keep the largest "total"; receipts often repeat it (total, nett total, amount due).
      out.total = Math.max(out.total ?? 0, amount);
      continue;
    }
    if (SKIP.some((r) => r.test(label))) continue;
    if (amount <= 0 || amount > (whole ? 1e9 : 100000)) continue;

    const { qty, unit, rest } = splitQty(label);
    const name = cleanName(rest);
    if (!/[A-Za-z]{2,}/.test(name)) continue;
    const price = unit ?? amount / Math.max(1, qty);
    out.items.push({ name: name.slice(0, 50), qty: Math.min(99, qty), price: Math.round(price * 100) / 100 });
  }

  out.itemsTotal = Math.round(out.items.reduce((s, it) => s + it.price * it.qty, 0) * 100) / 100;
  return out;
}

/**
 * The single tax % that makes BayarHub's total match the receipt:
 * every printed charge (service + tax) over the item subtotal.
 */
export function effectiveTaxPct(r) {
  const base = r.subtotal ?? r.itemsTotal;
  const charges = r.tax + r.service;
  if (base > 0 && charges > 0) return Math.round((charges / base) * 10000) / 100;
  if (r.taxPct != null || r.servicePct != null) {
    const s = (r.servicePct ?? 0) / 100;
    const t = (r.taxPct ?? 0) / 100;
    return Math.round(((1 + s) * (1 + t) - 1) * 10000) / 100;
  }
  return null;
}
