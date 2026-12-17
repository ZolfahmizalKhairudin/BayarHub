import { useCallback, useEffect, useState } from 'react';

// Free, keyless, CORS-enabled sources, tried in order. All publish daily rates.
const SOURCES = [
  {
    name: 'Currency API',
    url: (b) => `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${b.toLowerCase()}.min.json`,
    parse: (json, b) => ({ date: json.date, rates: upper(json[b.toLowerCase()]) }),
  },
  {
    name: 'Currency API',
    url: (b) => `https://latest.currency-api.pages.dev/v1/currencies/${b.toLowerCase()}.min.json`,
    parse: (json, b) => ({ date: json.date, rates: upper(json[b.toLowerCase()]) }),
  },
  {
    name: 'ExchangeRate-API',
    link: 'https://www.exchangerate-api.com',
    url: (b) => `https://open.er-api.com/v6/latest/${b}`,
    parse: (json) => {
      if (json.result !== 'success') throw new Error('bad response');
      return { date: new Date(json.time_last_update_unix * 1000).toISOString().slice(0, 10), rates: json.rates };
    },
  },
];

const FRESH_MS = 3 * 60 * 60 * 1000; // re-check every 3 hours; sources update daily
const cacheKey = (base) => `bayarhub:rates:${base}`;

function upper(obj) {
  if (!obj || typeof obj !== 'object') throw new Error('bad response');
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[k.toUpperCase()] = v;
  return out;
}

function readCache(base) {
  try {
    return JSON.parse(localStorage.getItem(cacheKey(base)));
  } catch {
    return null;
  }
}

async function fetchJson(url, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export async function fetchRates(base) {
  let lastErr;
  for (const src of SOURCES) {
    try {
      const { date, rates } = src.parse(await fetchJson(src.url(base)), base);
      const data = { base, date, rates, source: src.name, link: src.link, fetchedAt: Date.now() };
      try {
        localStorage.setItem(cacheKey(base), JSON.stringify(data));
      } catch {
        /* storage full: still return fresh data */
      }
      return data;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error('No rate source available');
}

/**
 * Latest rates for `base`. Serves the cached copy instantly, refreshes when stale,
 * and keeps the last good rates when offline.
 * status: 'idle' | 'loading' | 'ready' | 'stale' | 'error'
 */
export function useRates(base, enabled) {
  const [state, setState] = useState(() => ({ data: readCache(base), status: 'idle' }));

  const load = useCallback(
    async (force = false) => {
      const cached = readCache(base);
      if (!force && cached && Date.now() - cached.fetchedAt < FRESH_MS) {
        setState({ data: cached, status: 'ready' });
        return;
      }
      setState({ data: cached, status: 'loading' });
      try {
        setState({ data: await fetchRates(base), status: 'ready' });
      } catch {
        setState({ data: cached, status: cached ? 'stale' : 'error' });
      }
    },
    [base],
  );

  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);

  useEffect(() => {
    if (!enabled) return;
    const onOnline = () => load(true);
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [enabled, load]);

  return { ...state, refresh: () => load(true) };
}
