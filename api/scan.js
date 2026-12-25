const axios = require('axios');

const TD_KEY = process.env.TD_KEY;
const TG_TOKEN = process.env.TG_TOKEN;
const TG_CHAT = process.env.TG_CHAT;

const CONFIG = {
  emaFast: 12, emaSlow: 26, donchian: 20,
  rsiPeriod: 14, rsiLow: 45, rsiHigh: 55
};

function ema(v, p) {
  const k = 2 / (p + 1); const o = [v[0]];
  for (let i = 1; i < v.length; i++) o.push(v[i] * k + o[i-1] * (1 - k));
  return o;
}
function rsi(v, p) {
  const o = new Array(v.length).fill(50);
  let g = 0, l = 0;
  for (let i = 1; i < v.length; i++) {
    const d = v[i] - v[i-1];
    const gg = Math.max(d, 0), ll = Math.max(-d, 0);
    if (i <= p) {
      g += gg; l += ll;
      if (i === p) { g /= p; l /= p; o[i] = l === 0 ? 100 : 100 - 100/(1 + g/l); }
    } else {
      g = (g*(p-1) + gg)/p; l = (l*(p-1) + ll)/p;
      o[i] = l === 0 ? 100 : 100 - 100/(1 + g/l);
    }
  }
  return o;
}
function donchian(bars, p) {
  const hi = new Array(bars.length).fill(0);
  const lo = new Array(bars.length).fill(0);
  for (let i = p; i < bars.length; i++) {
    let h = -Infinity, l = Infinity;
    for (let j = i - p; j < i; j++) {
      h = Math.max(h, bars[j].high);
      l = Math.min(l, bars[j].low);
    }
    hi[i] = h; lo[i] = l;
  }
  return { hi, lo };
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');

  // Ujian: ?test=1 hantar mesej ujian ke Telegram
  const isTest = req.query && req.query.test === '1';
  if (isTest) {
    try {
      await axios.post(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
        chat_id: TG_CHAT,
        text: '✅ Ujian Telegram — XAUUSD AI Trade Assistant berfungsi!',
        parse_mode: 'HTML'
      });
      return res.status(200).json({ test: true, sent: true });
    } catch (e) {
      return res.status(500).json({ test: true, sent: false, error: e.message });
    }
  }

  try {
    // 1. Ambil data Twelve Data
    const r = await axios.get('https://api.twelvedata.com/time_series', {
      params: {
        symbol: 'XAU/USD', interval: '15min',
        outputsize: 200, apikey: TD_KEY
      }
    });
    if (r.data.status === 'error') {
      return res.status(400).json({ error: r.data.message });
    }
    const bars = r.data.values.map(v => ({
      dt: new Date(v.datetime),
      open: +v.open, high: +v.high, low: +v.low, close: +v.close
    })).reverse();

    // 2. Kira indikator
    const closes = bars.map(b => b.close);
    const ema12 = ema(closes, CONFIG.emaFast);
    const ema26 = ema(closes, CONFIG.emaSlow);
    const rsi14 = rsi(closes, CONFIG.rsiPeriod);
    const don = donchian(bars, CONFIG.donchian);

    // HTF H1
    const h1Map = new Map();
    for (const b of bars) {
      const k = b.dt.toISOString().slice(0, 13);
      if (!h1Map.has(k)) h1Map.set(k, []);
      h1Map.get(k).push(b.close);
    }
    const h1Keys = Array.from(h1Map.keys()).sort();
    const h1Closes = h1Keys.map(k => { const a = h1Map.get(k); return a[a.length-1]; });
    const h1Ema20 = h1Closes.length >= 20 ? ema(h1Closes, 20) : null;
    const h1Bull = h1Ema20 ? h1Closes[h1Closes.length-1] > h1Ema20[h1Ema20.length-1] : null;

    const i = bars.length - 1;
    const b = bars[i];
    const last = {
      close: b.close, ema12: ema12[i], ema26: ema26[i],
      rsi: rsi14[i], donHi: don.hi[i], donLo: don.lo[i], h1Bull
    };

    // 3. Semak syarat
    const checks = {
      ema: last.ema12 > last.ema26 ? 'long' : 'short',
      don: last.close > last.donHi ? 'long' : (last.close < last.donLo ? 'short' : 'none'),
      htf: last.h1Bull === true ? 'long' : (last.h1Bull === false ? 'short' : 'none'),
      rsi: last.rsi < CONFIG.rsiLow ? 'long' : (last.rsi > CONFIG.rsiHigh ? 'short' : 'none'),
      pullback: (last.close > last.ema12 && b.low <= last.ema12) ? 'long' :
                (last.close < last.ema12 && b.high >= last.ema12) ? 'short' : 'none'
    };
    const keys = ['ema','don','htf','rsi','pullback'];
    const allLong = keys.every(k => checks[k] === 'long');
    const allShort = keys.every(k => checks[k] === 'short');

    // 4. Hantar Telegram jika ada isyarat
    if (allLong || allShort) {
      const side = allLong ? 'LONG' : 'SHORT';
      const msg = `<b>XAUUSD ${side}</b>\nHarga: ${last.close.toFixed(2)}\nRSI: ${last.rsi.toFixed(1)}\nEMA12: ${last.ema12.toFixed(2)}\nEMA26: ${last.ema26.toFixed(2)}`;
      await axios.post(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
        chat_id: TG_CHAT, text: msg, parse_mode: 'HTML'
      });
      return res.status(200).json({ signal: side, sent: true });
    }

    return res.status(200).json({ signal: 'TUNGGU', sent: false });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};
