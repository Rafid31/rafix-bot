// ════════════════════════════════════════════════════════
// RafiX Trader — Telegram Alert Bot Server
// Runs 24/7 on Railway — sends market session alerts
// ════════════════════════════════════════════════════════

const https = require('https');

const BOT_TOKEN = process.env.BOT_TOKEN || '8701910654:AAE5Xcl3tFRGhtArlOXjFQ9EFlnL3IOBl1U';
const CHAT_ID   = process.env.CHAT_ID   || '6063240252';

// ── SESSIONS (UTC times) ─────────────────────────────────
const SESSIONS = [
  {
    name: 'Asian Session',
    openH: 0, openM: 0,
    closeH: 8, closeM: 0,
    pairs: ['USD/JPY', 'AUD/USD', 'NZD/USD'],
    emoji: '🔵'
  },
  {
    name: 'London Session',
    openH: 8, openM: 0,
    closeH: 16, closeM: 0,
    pairs: ['EUR/USD', 'GBP/USD', 'EUR/GBP'],
    emoji: '🟡'
  },
  {
    name: 'New York Session',
    openH: 13, openM: 0,
    closeH: 21, closeM: 0,
    pairs: ['EUR/USD', 'GBP/USD', 'USD/JPY'],
    emoji: '🟢'
  }
];

// UAE = UTC+4
function toUAE(utcH, utcM) {
  const t = utcH * 60 + utcM + 240;
  const h = Math.floor(t / 60) % 24;
  const m = t % 60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}

function isWeekend() {
  const d = new Date().getUTCDay();
  return d === 0 || d === 6;
}

// ── SEND TELEGRAM MESSAGE ────────────────────────────────
function sendMessage(text) {
  return new Promise((resolve) => {
    const body = JSON.stringify({
      chat_id: CHAT_ID,
      text: text,
      parse_mode: 'Markdown',
      disable_web_page_preview: true
    });

    const options = {
      hostname: 'api.telegram.org',
      path: `/bot${BOT_TOKEN}/sendMessage`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const r = JSON.parse(data);
          console.log(`[${new Date().toISOString()}] Message sent: ${r.ok}`);
          resolve(r.ok);
        } catch(e) { resolve(false); }
      });
    });

    req.on('error', (e) => {
      console.error('Send error:', e.message);
      resolve(false);
    });

    req.write(body);
    req.end();
  });
}

// ── MESSAGE BUILDERS ─────────────────────────────────────
function buildDailyBriefing() {
  const now = new Date();
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const dayName = days[now.getUTCDay()];
  const dateStr = `${dayName}, ${now.getUTCDate()} ${months[now.getUTCMonth()]} ${now.getUTCFullYear()}`;
  const weekend = isWeekend();

  let msg = `⚡ *RAFFIX TRADER — DAILY BRIEFING*\n`;
  msg += `📅 ${dateStr}\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━━\n\n`;

  if (weekend) {
    msg += `🔴 *FOREX MARKETS CLOSED TODAY*\n`;
    msg += `Today is ${dayName} — forex is closed.\n\n`;
    msg += `✅ *AVAILABLE FOR TRADING:*\n`;
    msg += `• BTC/USDT — Active 24/7\n`;
    msg += `• ETH/USDT — Active 24/7\n`;
    msg += `• SOL/USDT — Active 24/7\n\n`;
    msg += `📌 *RECOMMENDATION:*\n`;
    msg += `Trade crypto pairs on QX today.\n`;
    msg += `Use 1M chart on TradingView.\n\n`;
    msg += `🟢 Forex reopens Monday 04:00 AM UAE`;
  } else {
    msg += `🟢 *MARKET STATUS: OPEN*\n\n`;
    msg += `📊 *BEST PAIRS TODAY:*\n`;
    msg += `1️⃣ GBP/USD — High volatility\n`;
    msg += `2️⃣ EUR/USD — Most liquid pair\n`;
    msg += `3️⃣ USD/JPY — Good for all sessions\n`;
    msg += `4️⃣ BTC/USDT — 24/7 crypto\n\n`;
    msg += `⏰ *SESSION TIMES (UAE UTC+4):*\n`;
    msg += `🔵 Asian:    04:00 AM — 12:00 PM\n`;
    msg += `🟡 London:   12:00 PM — 08:00 PM\n`;
    msg += `🟢 New York: 05:00 PM — 01:00 AM\n\n`;
    msg += `💡 *BEST TIME TO TRADE:*\n`;
    msg += `12:00 PM — 04:00 PM UAE\n`;
    msg += `(London + NY overlap = max volume)\n\n`;
    msg += `⚠️ *AVOID:* 30 min before big news\n`;
    msg += `Check: ForexFactory.com\n\n`;
    msg += `📱 *YOUR SIGNALS:*\n`;
    msg += `rafix\\-trader\\.netlify\\.app`;
  }

  return msg;
}

function buildSessionPreOpen(session) {
  const uae = toUAE(session.openH, session.openM);
  return `⏰ *${session.name} in 30 minutes!*\n\n` +
    `Opens at *${uae} UAE*\n\n` +
    `💰 Best pairs:\n${session.pairs.map(p=>`• ${p}`).join('\n')}\n\n` +
    `Open TradingView now and check signals.\n` +
    `rafix\\-trader\\.netlify\\.app`;
}

function buildSessionOpen(session) {
  const uaeOpen  = toUAE(session.openH,  session.openM);
  const uaeClose = toUAE(session.closeH, session.closeM);
  return `${session.emoji} *${session.name.toUpperCase()} IS NOW OPEN!*\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n\n` +
    `🕐 Open:  *${uaeOpen} UAE*\n` +
    `🕐 Close: *${uaeClose} UAE*\n\n` +
    `💰 *Trade these pairs now:*\n` +
    session.pairs.map(p=>`• ${p}`).join('\n') + '\n\n' +
    `⚡ Check your signals:\n` +
    `rafix\\-trader\\.netlify\\.app\n\n` +
    `📊 Use 1M chart for binary options`;
}

function buildSessionClose(session) {
  const uae = toUAE(session.closeH, session.closeM);
  return `🔒 *${session.name} closing in 15 min!*\n\n` +
    `Closes at *${uae} UAE*\n` +
    `Wrap up your open trades.`;
}

// ── ALERT TRACKER ────────────────────────────────────────
const sent = {};

function todayKey() {
  return new Date().toISOString().slice(0,10);
}

function wasSent(key) {
  return sent[`${todayKey()}_${key}`] === true;
}

function markSent(key) {
  sent[`${todayKey()}_${key}`] = true;
  // Clean old keys
  const today = todayKey();
  Object.keys(sent).forEach(k => {
    if (!k.startsWith(today)) delete sent[k];
  });
}

// ── MAIN TICK ────────────────────────────────────────────
async function tick() {
  const now  = new Date();
  const utcH = now.getUTCHours();
  const utcM = now.getUTCMinutes();
  const nowMin = utcH * 60 + utcM;
  const weekend = isWeekend();

  console.log(`[${now.toISOString()}] Tick — UTC ${utcH}:${String(utcM).padStart(2,'0')}`);

  // 1. Daily briefing at 05:00 UTC = 09:00 UAE
  if (utcH === 5 && utcM === 0 && !wasSent('daily')) {
    markSent('daily');
    await sendMessage(buildDailyBriefing());
    console.log('✅ Daily briefing sent');
  }

  if (!weekend) {
    for (const session of SESSIONS) {
      const openMin  = session.openH  * 60 + session.openM;
      const closeMin = session.closeH * 60 + session.closeM;

      // Pre-open alert (-30 min)
      if (nowMin === openMin - 30 && !wasSent(`pre_${session.name}`)) {
        markSent(`pre_${session.name}`);
        await sendMessage(buildSessionPreOpen(session));
        console.log(`✅ Pre-open sent: ${session.name}`);
      }

      // Session open
      if (nowMin === openMin && !wasSent(`open_${session.name}`)) {
        markSent(`open_${session.name}`);
        await sendMessage(buildSessionOpen(session));
        console.log(`✅ Session open sent: ${session.name}`);
      }

      // Session close (-15 min)
      if (nowMin === closeMin - 15 && !wasSent(`close_${session.name}`)) {
        markSent(`close_${session.name}`);
        await sendMessage(buildSessionClose(session));
        console.log(`✅ Session close sent: ${session.name}`);
      }
    }
  }
}

// ── START ────────────────────────────────────────────────
console.log('🚀 RafiX Trader Bot starting...');
console.log(`📱 Sending to Chat ID: ${CHAT_ID}`);
console.log('⏰ Daily briefing: 09:00 AM UAE (05:00 UTC)');
console.log('🟡 London alert: 12:00 PM UAE (08:00 UTC)');
console.log('🟢 New York alert: 05:00 PM UAE (13:00 UTC)');

// Send startup message
sendMessage('🤖 *RafiX Trader Bot Started!*\n\nBot is now running 24/7 on the server.\nYou will receive automatic alerts for all trading sessions.\n\n✅ Online and monitoring...').then(() => {
  console.log('✅ Startup message sent');
});

// Run tick every minute
setInterval(tick, 60 * 1000);
tick(); // run immediately

// Keep alive for Railway
const http = require('http');
http.createServer((req, res) => {
  res.writeHead(200);
  res.end('RafiX Trader Bot is running 24/7 ✅');
}).listen(process.env.PORT || 3000, () => {
  console.log('🌐 Health check server running');
});
