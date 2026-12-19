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
The receipt can be in any language or script (Thai, Chinese, Japanese, Korean, Vietnamese, Indonesian, Arabic, European languages and so on). Read it in that language, then give names in English as described below.
- items: every purchased line, in printed order. qty is the quantity (1 if not shown). unit_price is the price of ONE unit BEFORE any discount: if the receipt prints the line total for several units, divide it by qty.
- line_discount: a voucher, promo or discount printed directly under (or beside) an item applies to THAT item. Put its amount, as a positive number, in that item's line_discount (the discount for the whole line, not per unit). 0 if the item has none. Never list these discount lines as items.
- Leave out of items: subtotal, service charge, tax, rounding, total, payment, change, and modifier lines with no price. Tax and service go by many names: SST, GST, VAT, PPN, PB1, ภาษีมูลค่าเพิ่ม, 消費税, 税, 增值税, 부가세, IVA, MwSt, TVA; service: ค่าบริการ, サービス料, 服务费, 봉사료.
- Item names: short and readable, in Title Case, without codes, quantities, or the short size/option letters tills add (e.g. "MOCHA FRAPPUCCINO - V W R" is "Mocha Frappuccino"). If the item is not in English, give the dish's usual English name or a short translation ("ผัดไทยกุ้ง" is "Pad Thai Prawn", "拉麺" is "Ramen", "Bún chả" stays "Bun Cha"); keep well-known dish names as they are rather than translating them word by word.
- original_name: the item name exactly as printed when it is not in English (in its own script), otherwise "".
- Numbers follow the receipt's locale: "25.000" on an Indonesian or Vietnamese receipt is 25000, "12,50" on a European receipt is 12.5, and yen, won, rupiah and dong usually have no cents. Read full-width digits (１２０) as normal digits.
- subtotal: the printed subtotal before service and tax, or 0 if none is printed.
- service_charge and tax: the printed amounts, 0 if absent. service_pct and tax_pct: the printed percentages, 0 if absent.
- discount: only discounts on the whole bill (not tied to one item), as a positive number, 0 if none.
- total: the final amount due, 0 if unreadable.
- store_name: the name customers know the shop by, short, in Title Case, plus the branch if printed (e.g. "Starbucks Kangar Jaya", not "Berjaya Starbucks Coffee Company Sdn Bhd"). Use the Latin-letter name if one is printed, otherwise romanise or translate it. "" if unclear.
- Amounts are plain numbers in the receipt's currency with no symbols or thousands separators.
- currency: the ISO 4217 code of the amounts. Use the printed symbol (RM, S$, Rp, ฿, ₱, ₫, ₩, £, €, 円, 元), and when that is ambiguous (a bare "$" or "¥"), the shop's address, country, language, script, phone format and tax names (SST → MYR, PPN → IDR, Thai script → THB, Japanese kana with ¥ → JPY, simplified Chinese with ¥ → CNY, traditional Chinese with $ in Taiwan → TWD or in Hong Kong → HKD, Hangul → KRW, Vietnamese → VND, VAT with a UK address → GBP). "" if you cannot tell.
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
          original_name: { type: 'string' },
          qty: { type: 'integer' },
          unit_price: { type: 'number' },
          line_discount: { type: 'number' },
        },
        required: ['name', 'original_name', 'qty', 'unit_price', 'line_discount'],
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

const VOICE = `You listen to someone saying what was ordered, for a bill-splitting app. They may speak any language (English, Malay, Manglish, Chinese, Tamil, Thai, Indonesian and so on) or mix them, and may correct themselves; the last thing they say wins. Give item names in English (well-known dish names as they are).
Return only what they said. Never invent items, prices or people.
- items: each thing ordered, in the order said. name: short, readable, Title Case ("teh o ais limau" is "Teh O Ais Limau"). qty: how many (1 if not said). unit_price: the price of ONE unit: if they give the total for several ("three teh tarik, nine ringgit"), divide by qty. 0 if no price was said.
- Spoken numbers become digits: "dua belas" is 12, "twelve fifty" or "twelve ringgit fifty" is 12.5, "lima puluh sen" is 0.5.
- who: the names of the people who had that item, as spoken. Use the spelling from this list when a name matches one of them: {PEOPLE}. ["everyone"] if they say everyone, all, semua or kongsi semua. [] if nobody was named.
- tax_pct and service_pct: only if they say a percentage ("ten percent service", "SST six percent"), else 0.
- currency: the ISO 4217 code if they name one (ringgit or RM is MYR, baht is THB, dollar with Singapore is SGD), else "".
- store_name: the shop or place if they say it, short, Title Case, else "".
- If nothing that sounds like an order was said, return an empty items list.`;

const VOICE_SCHEMA = {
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
          who: { type: 'array', items: { type: 'string' } },
        },
        required: ['name', 'qty', 'unit_price', 'who'],
      },
    },
    tax_pct: { type: 'number' },
    service_pct: { type: 'number' },
    currency: { type: 'string' },
  },
  required: ['store_name', 'items', 'tax_pct', 'service_pct', 'currency'],
};

const AUDIO_MIME = { 'audio/webm': 'audio/webm', 'audio/ogg': 'audio/ogg', 'audio/mp4': 'audio/m4a', 'audio/m4a': 'audio/m4a', 'audio/aac': 'audio/aac', 'audio/mpeg': 'audio/mpeg', 'audio/wav': 'audio/wav' };

const num = (v) => (Number.isFinite(+v) ? Math.round(+v * 100) / 100 : 0);

/** Map Gemini's answer onto parseReceipt()'s shape (prices after vouchers). */
export function toReceipt(g) {
  const discount = Math.abs(num(g?.discount));
  const lines = (Array.isArray(g?.items) ? g.items.slice(0, 80) : []).map((it) => {
    const qty = Math.min(99, Math.max(1, Math.round(+it?.qty || 1)));
    const full = num(it?.unit_price) * qty;
    const off = Math.min(full, Math.abs(num(it?.line_discount)));
    const name = itemName(it?.name);
    const original = String(it?.original_name ?? '').trim().slice(0, 50);
    return { name, ...(original && original !== name ? { original } : {}), qty, line: full - off, off };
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

/** Map the spoken order onto the receipt shape, with who had each item. */
export function toVoice(g) {
  const items = (Array.isArray(g?.items) ? g.items.slice(0, 80) : [])
    .map((it) => ({
      name: itemName(it?.name),
      qty: Math.min(99, Math.max(1, Math.round(+it?.qty || 1))),
      price: Math.max(0, num(it?.unit_price)),
      who: (Array.isArray(it?.who) ? it.who : []).map((w) => String(w).trim().slice(0, 40)).filter(Boolean).slice(0, 40),
    }))
    .filter((it) => it.name);
  const pct = num(g?.tax_pct) + num(g?.service_pct);
  return {
    name: shopName(g?.store_name),
    items,
    itemsTotal: num(items.reduce((s, it) => s + it.price * it.qty, 0)),
    subtotal: null,
    tax: 0,
    taxPct: num(g?.tax_pct) || null,
    service: 0,
    servicePct: num(g?.service_pct) || null,
    discount: 0,
    total: null,
    pct: pct > 0 ? pct : null,
    currency: isCurrency(String(g?.currency ?? '').toUpperCase()) ? String(g.currency).toUpperCase() : null,
  };
}

/** A spoken order: { audio (base64), mime, people (names on the bill) }. */
async function hearOrder(req, res) {
  const { audio, mime = '', people = [] } = req.body ?? {};
  if (typeof audio !== 'string' || !audio || audio.length > MAX_BASE64) return res.status(400).json({ error: 'Keep it under a minute' });
  const type = AUDIO_MIME[String(mime).split(';')[0].trim().toLowerCase()];
  if (!type) return res.status(400).json({ error: 'Unsupported audio type' });
  const names = (Array.isArray(people) ? people : []).map((n) => String(n).trim().slice(0, 40)).filter(Boolean).slice(0, 40);
  try {
    const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const interaction = await client.interactions.create({
      model: MODEL,
      store: false,
      system_instruction: VOICE.replace('{PEOPLE}', names.length ? JSON.stringify(names) : '(none yet)'),
      input: [
        { type: 'audio', data: audio, mime_type: type },
        { type: 'text', text: 'What was ordered?' },
      ],
      response_format: { type: 'text', mime_type: 'application/json', schema: VOICE_SCHEMA },
    });
    const parsed = JSON.parse(interaction.output_text ?? '');
    return res.status(200).json({ receipt: toVoice(parsed) });
  } catch (err) {
    console.error('voice failed', err?.status ?? '', err?.message ?? err);
    return res.status(502).json({ error: 'Couldn’t make out the order' });
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'AI scanning is not set up' });

  // Only the app itself may use this endpoint.
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) return res.status(403).json({ error: 'Forbidden' });

  if (req.body?.audio) return hearOrder(req, res);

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
