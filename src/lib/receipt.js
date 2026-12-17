// Turn OCR text from a restaurant receipt into items and charges.
// Heuristic by design: the user reviews everything before it is added.

const MONEY = /(-?)(?:RM|S\$|HK\$|NT\$|A\$|US\$|\$|Rp|฿|₱|£|€|₹|Rs\.?|AED)?\s*(\d{1,3}(?:[,\s]\d{3})*(?:[.,]\d{2})|\d+[.,]\d{2})\s*(?:[A-Z]{1,2}|\*)?$/i;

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

// Unambiguous currency marks on receipts (a bare "$" or "¥" is not enough).
const CURRENCY_MARKS = [
  ['MYR', /\bRM\s?\d|\bMYR\b|\bSST\b|\bcukai\b|\bringgit\b/gi],
  ['SGD', /\bS\$|\bSGD\b/gi],
  ['IDR', /\bRp\.?\s?\d|\bIDR\b|\bPPN\b|\bPB1\b/gi],
  ['THB', /฿|\bTHB\b|\bbaht\b/gi],
  ['PHP', /₱|\bPHP\b|\bPhp\s?\d/g],
  ['VND', /₫|\bVND\b|\d\s?đ\b/gi],
  ['HKD', /\bHK\$|\bHKD\b/gi],
  ['TWD', /\bNT\$|\bTWD\b/gi],
  ['KRW', /₩|\bKRW\b/gi],
  ['INR', /₹|\bINR\b|\bRs\.?\s?\d|\bCGST\b|\bSGST\b/gi],
  ['AUD', /\bA\$|\bAUD\b/gi],
  ['USD', /\bUS\$|\bUSD\b/gi],
  ['EUR', /€|\bEUR\b/gi],
  ['GBP', /£|\bGBP\b/gi],
  ['AED', /\bAED\b|\bdirhams?\b/gi],
];

/** The receipt's currency from the marks printed on it, or null if unclear. */
export function detectCurrency(text = '') {
  let best = null;
  let bestN = 0;
  for (const [code, re] of CURRENCY_MARKS) {
    const n = (text.match(re) || []).length;
    if (n > bestN) [best, bestN] = [code, n];
  }
  return best;
}

/** "Berjaya Starbucks Coffee Company Sdn Bhd (462026-H)" -> "Berjaya Starbucks Coffee". */
export function shopName(raw = '') {
  return String(raw)
    .replace(/\([^)]*\d[^)]*\)/g, ' ') // registration numbers
    .replace(/\b(sdn\.?\s*bhd|bhd|berhad|pte\.?\s*ltd|pvt\.?\s*ltd|co\.?\s*,?\s*ltd|ltd|limited|inc|llc|plc|tbk|company|corporation|corp|enterprise|trading)\b\.?/gi, ' ')
    .replace(/^\s*(pt|cv)\.?\s+/i, '')
    .replace(/[\s,.&-]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 40);
}

/** Drop trailing till codes: "Mocha Frappuccino - V W R" -> "Mocha Frappuccino". */
export function itemName(raw = '') {
  return String(raw)
    .replace(/\s+[-–]\s*(?:[A-Z0-9]{1,2}\b\s*)+$/i, '')
    .trim()
    .slice(0, 50);
}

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

const r2 = (n) => Math.round(n * 100) / 100;

/**
 * Turn lines of {name, qty, line, off} (line = what was paid for the line after
 * its own vouchers) into items priced per unit. A bill-wide discount is spread
 * over the items by value, so the items add up to what was really charged;
 * skipped when it only repeats the item vouchers already taken off.
 */
export function settleItems(lines, discount = 0) {
  let items = lines.filter((it) => it.line > 0);
  const gross = items.reduce((s, it) => s + it.line, 0);
  const lineOff = items.reduce((s, it) => s + it.off, 0);
  const repeatsVouchers = lineOff > 0 && Math.abs(lineOff - discount) < 0.05;
  if (discount > 0 && gross > discount && !repeatsVouchers) {
    items = items.map((it) => {
      const share = (it.line / gross) * discount;
      return { ...it, line: it.line - share, off: it.off + share };
    });
  }
  return items.map(({ line, off, ...it }) => ({
    ...it,
    price: r2(line / it.qty),
    ...(off >= 0.005 ? { off: r2(off) } : {}),
  }));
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
  const lines_ = []; // {name, qty, line, off}
  let lastItem = null; // the item a voucher line right below it applies to

  for (const line of lines) {
    const m = line.match(moneyRe);
    if (!m) {
      // The store name is usually the first wordy line above any prices.
      if (!seenMoney && !out.name && /[A-Za-z]{3,}/.test(line) && line.length <= 40 && !SKIP.some((r) => r.test(line))) {
        out.name = shopName(line.replace(/[^\p{L}\p{N}&'’ .()-]/gu, ''));
      }
      continue;
    }
    seenMoney = true;
    const amount = parseAmount(m[2], whole) * (m[1] === '-' ? -1 : 1);
    if (!Number.isFinite(amount)) continue;
    const label = line.slice(0, m.index).trim();
    const pct = label.match(PERCENT);

    // A negative line right under an item is that item's voucher or discount.
    if (amount < 0 && lastItem && !SUBTOTAL.test(label) && !TOTAL.test(label) && !TAX.test(label) && !SERVICE.test(label)) {
      lastItem.off += Math.min(lastItem.line, -amount);
      lastItem.line = Math.max(0, lastItem.line + amount);
      continue;
    }
    lastItem = null;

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
    const name = itemName(cleanName(rest));
    if (!/[A-Za-z]{2,}/.test(name)) continue;
    const q = Math.min(99, Math.max(1, qty));
    const lineTotal = unit != null ? unit * q : amount;
    lastItem = { name: name.slice(0, 50), qty: q, line: r2(lineTotal), off: 0 };
    lines_.push(lastItem);
  }

  out.items = settleItems(lines_, out.discount);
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
  // No charges printed and the total is just the items: no tax on this receipt.
  if (base > 0 && r.total != null && Math.abs(r.total - base) < 0.01 && r.taxPct == null && r.servicePct == null) return 0;
  if (r.taxPct != null || r.servicePct != null) {
    const s = (r.servicePct ?? 0) / 100;
    const t = (r.taxPct ?? 0) / 100;
    return Math.round(((1 + s) * (1 + t) - 1) * 10000) / 100;
  }
  return null;
}
