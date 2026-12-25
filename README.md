# XAUUSD AI Trade Assistant

AI trade assistant untuk XAUUSD M15 — guna Twelve Data API + Telegram Bot.

## Strategi
Confluence of Confluence + Pullback EMA12:
- EMA 12/26 M15
- Donchian 20 M15
- HTF EMA20 H1
- RSI(14) <45 / >55
- Pullback ke EMA12
- SL 2×ATR, TP 4×ATR

## Deploy ke Vercel

1. Fork/clone repo ini
2. Daftar [Vercel](https://vercel.com) dan import repo
3. Set environment variables:
   - `TD_KEY` — Twelve Data API key ([daftar](https://twelvedata.com))
   - `TG_TOKEN` — Telegram Bot token ([@BotFather](https://t.me/BotFather))
   - `TG_CHAT` — Telegram chat ID ([@userinfobot](https://t.me/userinfobot))
4. Deploy

## Guna

1. Buka URL Vercel anda
2. Klik **Analisis** — ambil data XAU/USD M15 dari Twelve Data
3. Lihat isyarat (LONG/SHORT/TUNGGU)
4. Klik **Hantar Telegram** — hantar isyarat ke bot anda

## Amaran
- Bukan nasihat kewangan
- Uji dengan paper trade sebelum akaun sebenar
- Twelve Data percuma: 8 req/min, 800 req/hari
