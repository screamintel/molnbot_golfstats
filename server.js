// server.js
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const tmi = require('tmi.js');

// --- ENV ---
const PORT = Number(process.env.PORT || 3000);
const CHANNEL = process.env.TWITCH_CHANNEL;           // e.g. "molnet"
const TWITCH_USERNAME = process.env.TWITCH_USERNAME;  // bot/broadcaster account
let TWITCH_OAUTH = process.env.TWITCH_OAUTH || "";

if (TWITCH_OAUTH && !TWITCH_OAUTH.startsWith('oauth:')) {
  TWITCH_OAUTH = `oauth:${TWITCH_OAUTH}`;
}

// --- DEFAULT STATE ---
const DEFAULT_STATE = {
  player: 'MOLNBOT - GOLF STATS',
  hole: 12,
  par: 3,
  status: 'FOR BIRDIE',
  score: 0,
  ticker: ''
};

const DATA_FILE = path.join(__dirname, 'state.json');
function loadState() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return { ...DEFAULT_STATE }; }
}
function saveState() {
  try { fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2)); }
  catch (e) { console.error('[saveState] failed:', e.message); }
}
let state = loadState();

// --- WEB SERVER + SOCKET ---
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// No-cache for overlay assets (prevents stale HTML/JS/CSS)
app.use(express.static(path.join(__dirname, 'public'), {
  etag: false,
  lastModified: false,
  setHeaders: (res) => res.set('Cache-Control','no-store')
}));
app.get('/overlay', (req,res) => {
  res.set('Cache-Control','no-store');
  res.sendFile(path.join(__dirname,'overlay.html'));
});


// Minimal admin API (for testing without Twitch)
app.post('/api/state', (req, res) => {
  Object.assign(state, req.body);
  saveState();
  io.emit('state', state);
  res.json(state);
});
app.get('/api/state', (req, res) => res.json(state));

io.on('connection', socket => {
  socket.emit('state', state);
});

// --- TWITCH CHAT (tmi.js) ---
if (CHANNEL && TWITCH_USERNAME && TWITCH_OAUTH) {
  const client = new tmi.Client({
    identity: { username: TWITCH_USERNAME, password: TWITCH_OAUTH },
    channels: [CHANNEL]
  });

  client.connect()
    .then(() => console.log(`[tmi] connected to #${CHANNEL} as ${TWITCH_USERNAME}`))
    .catch(err => console.error('[tmi] connect error:', err));

  const isPrivileged = (tags) => {
    const isBroadcaster = tags.badges && tags.badges.broadcaster === '1';
    const isMod = !!tags.mod;
    return isBroadcaster || isMod;
  };

  client.on('message', (channel, tags, message, self) => {
    if (self || !message.startsWith('!')) return;

    const [rawCmd, ...rest] = message.trim().split(/\s+/);
    const cmd = rawCmd.toLowerCase();
    const argStr = rest.join(' ').trim();

    if (!isPrivileged(tags)) return; // only mods/broadcaster

    const say = (txt) => client.say(channel, txt);

    try {
      switch (cmd) {
        case '!score': {
          const delta = Number(rest[0]);
          if (Number.isFinite(delta)) {
            state.score += delta;
            saveState(); io.emit('state', state);
            say(`Score: ${state.score}`);
          } else {
            say('Usage: !score <number>  e.g. !score -1');
          }
          break;
        }
        case '!setscore': {
          const n = Number(rest[0]);
          if (Number.isFinite(n)) {
            state.score = n;
            saveState(); io.emit('state', state);
            say(`Score set to ${state.score}`);
          } else say('Usage: !setscore <number>');
          break;
        }
        case '!hole': {
          const n = Number(rest[0]);
          if (Number.isFinite(n)) {
            state.hole = n;
            saveState(); io.emit('state', state);
            say(`Hole ${state.hole}`);
          } else say('Usage: !hole <number>');
          break;
        }
        case '!par': {
          const n = Number(rest[0]);
          if (Number.isFinite(n)) {
            state.par = n;
            saveState(); io.emit('state', state);
            say(`Par ${state.par}`);
          } else say('Usage: !par <number>');
          break;
        }
        case '!name': {
          if (argStr) {
            state.player = argStr;
            saveState(); io.emit('state', state);
            say(`Player: ${state.player}`);
          } else say('Usage: !name <PLAYER NAME>');
          break;
        }
        case '!status': {
          state.status = argStr || '';
          saveState(); io.emit('state', state);
          say('Status updated.');
          break;
        }
        case '!ticker': {
          state.ticker = argStr || '';
          saveState(); io.emit('state', state);
          say('Ticker updated.');
          break;
        }
        case '!reset': {
          state = { ...DEFAULT_STATE };
          saveState(); io.emit('state', state);
          say('Overlay reset.');
          break;
        }
        default:
          // ignore unknown commands
          break;
      }
    } catch (err) {
      console.error('[command error]', err);
    }
  });
} else {
  console.warn(
    '[WARN] Missing TWITCH_CHANNEL / TWITCH_USERNAME / TWITCH_OAUTH in .env. ' +
    'Overlay will run, but chat commands are disabled.'
  );
}

// --- START ---
server.listen(PORT, () => {
  console.log(`Overlay server running on http://localhost:${PORT}`);
});
