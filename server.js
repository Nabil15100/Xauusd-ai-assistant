// server.js — Vercel serverless function
// npm install axios
const axios = require('axios');

const TD_KEY = process.env.TD_KEY;
const TG_TOKEN = process.env.TG_TOKEN;
const TG_CHAT = process.env.TG_CHAT;

module.exports = async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  // Route: /api/xau
  if (req.url === '/api/xau' && req.method === 'GET') {
    try {
      const r = await axios.get('https://api.twelvedata.com/time_series', {
        params: {
          symbol: 'XAU/USD',
          interval: '15min',
          outputsize: 200,
          apikey: TD_KEY
        }
      });
      return res.status(200).json(r.data);
    } catch (e) {
      return res.status(500).json({ status: 'error', message: e.message });
    }
  }

  // Route: /api/telegram
  if (req.url === '/api/telegram' && req.method === 'POST') {
    try {
      const { text } = req.body;
      if (!text) return res.status(400).json({ error: 'text required' });
      await axios.post(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
        chat_id: TG_CHAT,
        text,
        parse_mode: 'HTML'
      });
      return res.status(200).json({ ok: true });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(404).json({ error: 'Not found' });
};
