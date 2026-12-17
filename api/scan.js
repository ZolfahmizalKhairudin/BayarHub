// Reads a receipt photo with Gemini and returns it in the same shape as
// parseReceipt() in src/lib/receipt.js. The API key stays on the server.
import { GoogleGenAI } from '@google/genai';
import { settleItems, shopName, itemName } from '../src/lib/receipt.js';
import { isCurrency } from '../src/lib/currencies.js';

export const config = { maxDuration: 30 };

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const MAX_BASE64 = 4_000_000; // Vercel caps request bodies at 4.5 MB

const SYSTEM = `You read photos of restaurant and shop receipts for a bill-splitting app.
Return only what is printed on the receipt. Never invent items or amounts.
- items: every purchased line, in printed order. qty is the quantity (1 if not shown). unit_price is the price of ONE unit BEFORE any discount: if the receipt prints the line total for several units, divide it by qty.
- line_discount: a voucher, promo or discount printed directly under (or beside) an item applies to THAT item. Put its amount, as a positive number, in that item's line_discount (the discount for the whole line, not per unit). 0 if the item has none. Never list these discount lines as items.
- Leave out of items: subtotal, service charge, tax (SST, GST, VAT, PPN, PB1), rounding, total, payment, change, and modifier lines with no price.
- Item names: short and readable, in Title Case, without codes, quantities, or the short size/option letters tills add (e.g. "MOCHA FRAPPUCCINO - V W R" is "Mocha Frappuccino").
- subtotal: the printed subtotal before service and tax, or 0 if none is printed.
- service_charge and tax: the printed amounts, 0 if absent. service_pct and tax_pct: the printed percentages, 0 if absent.
- discount: only discounts on the whole bill (not tied to one item), as a positive number, 0 if none.
- total: the final amount due, 0 if unreadable.
- store_name: the name customers know the shop by, short, in Title Case, plus the branch if printed (e.g. "Starbucks Kangar Jaya", not "Berjaya Starbucks Coffee Company Sdn Bhd"). "" if unclear.
- Amounts are plain numbers in the receipt's currency with no symbols or thousands separators.
- currency: the ISO 4217 code of the amounts. Use the printed symbol (RM, S$, Rp, ฿, ₱, £, €), and when that is ambiguous (a bare "$" or "¥"), the shop's address, country, language, phone format and tax names (SST → MYR, PPN → IDR, VAT with a UK address → GBP). "" if you cannot tell.
- If the image is not a receipt, return an empty items list.`;

const SCHEMA = {
  type: 'object',
  properties: {
    store_name: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          qty: { type: 'integer' },
          unit_price: { type: 'number' },
          line_discount: { type: 'number' },
        },
        required: ['name', 'qty', 'unit_price', 'line_discount'],
      },
    },
    subtotal: { type: 'number' },
    service_charge: { type: 'number' },
    service_pct: { type: 'number' },
    tax: { type: 'number' },
    tax_pct: { type: 'number' },
    discount: { type: 'number' },
    total: { type: 'number' },
    currency: { type: 'string' },
  },
  required: ['store_name', 'items', 'subtotal', 'service_charge', 'service_pct', 'tax', 'tax_pct', 'discount', 'total', 'currency'],
};

const num = (v) => (Number.isFinite(+v) ? Math.round(+v * 100) / 100 : 0);

/** Map Gemini's answer onto parseReceipt()'s shape (prices after vouchers). */
export function toReceipt(g) {
  const discount = Math.abs(num(g?.discount));
  const lines = (Array.isArray(g?.items) ? g.items.slice(0, 80) : []).map((it) => {
    const qty = Math.min(99, Math.max(1, Math.round(+it?.qty || 1)));
    const full = num(it?.unit_price) * qty;
    const off = Math.min(full, Math.abs(num(it?.line_discount)));
    return { name: itemName(it?.name), qty, line: full - off, off };
  }).filter((it) => it.name);
  const items = settleItems(lines, discount);
  const itemsTotal = num(items.reduce((s, it) => s + it.price * it.qty, 0));
  return {
    name: shopName(g?.store_name),
    items,
    itemsTotal,
    subtotal: num(g?.subtotal) || null,
    tax: num(g?.tax),
    taxPct: num(g?.tax_pct) || null,
    service: num(g?.service_charge),
    servicePct: num(g?.service_pct) || null,
    discount,
    total: num(g?.total) || null,
    currency: isCurrency(String(g?.currency ?? '').toUpperCase()) ? String(g.currency).toUpperCase() : null,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'AI scanning is not set up' });

  // Only the app itself may use this endpoint.
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) return res.status(403).json({ error: 'Forbidden' });

  const { image, mime = 'image/jpeg' } = req.body ?? {};
  if (typeof image !== 'string' || !image || image.length > MAX_BASE64) {
    return res.status(400).json({ error: 'Send one photo under 3 MB' });
  }
  if (!/^image\/(jpeg|png|webp)$/.test(mime)) return res.status(400).json({ error: 'Unsupported image type' });

  try {
    const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const interaction = await client.interactions.create({
      model: MODEL,
      store: false,
      system_instruction: SYSTEM,
      input: [
        { type: 'image', data: image, mime_type: mime },
        { type: 'text', text: 'Read this receipt.' },
      ],
      response_format: { type: 'text', mime_type: 'application/json', schema: SCHEMA },
    });
    const parsed = JSON.parse(interaction.output_text ?? '');
    return res.status(200).json({ receipt: toReceipt(parsed), model: MODEL });
  } catch (err) {
    console.error('scan failed', err?.status ?? '', err?.message ?? err);
    return res.status(502).json({ error: 'The AI could not read this photo' });
  }
}
