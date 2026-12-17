# BayarHub

A mobile-first web app for splitting a bill at the table.

- **Split by item or equally.** Assign each dish to whoever had it. Shared dishes divide among the people who shared them.
- **Tax shared fairly.** One tax rate, split in proportion to what each person spent.
- **Adds up exactly.** Money is handled in whole sen. Rounding leftovers are assigned, so everyone's amounts sum to the bill total.
- **Currency conversion.** 28 currencies, mostly Asian (MYR, SGD, IDR, THB, PHP, VND, CNY, JPY, KRW, INR and more). Daily rates come from free, keyless sources and are cached for offline use. Currencies without cents (Rp, ₫, ¥, ₩) split in whole units.
- **Share to chat.** Sends a text summary through the phone's share menu, or copies it to the clipboard.
- **No sign-up.** Bills are saved in the browser on your device.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173 (also on your local network, for testing on a phone)
npm test         # split and currency maths
npm run build    # static site in dist/
```

Built with React and Vite. Exchange rates come from [fawazahmed0/currency-api](https://github.com/fawazahmed0/exchange-api), with [ExchangeRate-API](https://www.exchangerate-api.com) as a fallback.

## AI receipt scanning

Receipt photos are read by Google Gemini through `api/scan.js`, a Vercel function that keeps the key on the server. Set it once:

```bash
vercel env add GEMINI_API_KEY production
```

`GEMINI_MODEL` is optional (default `gemini-3.5-flash-lite`). Without a key, offline, or in plain `npm run dev`, the app reads the receipt on the phone with Tesseract instead.
