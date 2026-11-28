import express from 'express';
import cors from 'cors';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const DIST_DIR = path.join(__dirname, '..', 'dist');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DEFAULT_TRACKS = [
  { id: 't1', ytId: '5qap5aO4i9A', title: 'Lofi Hip Hop Radio - Beats to Relax/Study', artist: 'Lofi Girl', duration: 'LIVE', thumbnail: 'https://i.ytimg.com/vi/5qap5aO4i9A/hqdefault.jpg', genre: 'Chill' },
  { id: 't2', ytId: 'MVPTGNGiI-4', title: 'Synthwave Radio - Chill Synth / Retro Beats', artist: 'Lofi Girl Synthwave', duration: 'LIVE', thumbnail: 'https://i.ytimg.com/vi/MVPTGNGiI-4/hqdefault.jpg', genre: 'Synthwave' },
  { id: 't3', ytId: '4xDzrJKXOOY', title: 'Synthwave / Outrun Racing Mix', artist: 'RetroWave', duration: 'LIVE', thumbnail: 'https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg', genre: 'Racing' },
  { id: 't4', ytId: 'DWcJFNfaw9c', title: 'Minecraft Calm & Cozy Soundtrack Mix', artist: 'C418 / Ambient', duration: '1:00:00', thumbnail: 'https://i.ytimg.com/vi/DWcJFNfaw9c/hqdefault.jpg', genre: 'Voxel' },
  { id: 't5', ytId: '2Vv-BfVoq4g', title: 'Perfect (Official Music Video)', artist: 'Ed Sheeran', duration: '4:40', thumbnail: 'https://i.ytimg.com/vi/2Vv-BfVoq4g/hqdefault.jpg', genre: 'Pop' },
  { id: 't6', ytId: 'kJQP7kiw5Fk', title: 'Despacito', artist: 'Luis Fonsi ft. Daddy Yankee', duration: '4:42', thumbnail: 'https://i.ytimg.com/vi/kJQP7kiw5Fk/hqdefault.jpg', genre: 'Pop' },
  { id: 't7', ytId: 'JGwWNGJdvx8', title: 'Shape of You', artist: 'Ed Sheeran', duration: '4:24', thumbnail: 'https://i.ytimg.com/vi/JGwWNGJdvx8/hqdefault.jpg', genre: 'Pop' },
  { id: 't8', ytId: 'fRh_vgS2dFE', title: 'Sorry', artist: 'Justin Bieber', duration: '3:26', thumbnail: 'https://i.ytimg.com/vi/fRh_vgS2dFE/hqdefault.jpg', genre: 'Pop' },
  { id: 't9', ytId: 'OPf0YbXqDm0', title: 'Uptown Funk', artist: 'Mark Ronson ft. Bruno Mars', duration: '4:30', thumbnail: 'https://i.ytimg.com/vi/OPf0YbXqDm0/hqdefault.jpg', genre: 'Funk' },
  { id: 't10', ytId: '60ItHLz5WEA', title: 'Faded', artist: 'Alan Walker', duration: '3:33', thumbnail: 'https://i.ytimg.com/vi/60ItHLz5WEA/hqdefault.jpg', genre: 'EDM' },
  { id: 't11', ytId: 'YqeW9_5kURI', title: 'Lean On', artist: 'Major Lazer & DJ Snake', duration: '2:59', thumbnail: 'https://i.ytimg.com/vi/YqeW9_5kURI/hqdefault.jpg', genre: 'EDM' },
  { id: 't12', ytId: 'pRpeEdMmmQ0', title: 'Waka Waka', artist: 'Shakira', duration: '3:31', thumbnail: 'https://i.ytimg.com/vi/pRpeEdMmmQ0/hqdefault.jpg', genre: 'Pop' },
  { id: 't13', ytId: '09R8_2nJtjg', title: 'Sugar', artist: 'Maroon 5', duration: '5:01', thumbnail: 'https://i.ytimg.com/vi/09R8_2nJtjg/hqdefault.jpg', genre: 'Pop' },
  { id: 't14', ytId: 'RgKAFK5djSk', title: 'See You Again', artist: 'Wiz Khalifa ft. Charlie Puth', duration: '3:58', thumbnail: 'https://i.ytimg.com/vi/RgKAFK5djSk/hqdefault.jpg', genre: 'Racing' },
  { id: 't15', ytId: 'CevxZvSJLk8', title: 'Roar', artist: 'Katy Perry', duration: '4:30', thumbnail: 'https://i.ytimg.com/vi/CevxZvSJLk8/hqdefault.jpg', genre: 'Pop' },
  { id: 't16', ytId: 'hT_nvWreIhg', title: 'Counting Stars', artist: 'OneRepublic', duration: '4:44', thumbnail: 'https://i.ytimg.com/vi/hT_nvWreIhg/hqdefault.jpg', genre: 'Rock' }
];

const DEFAULT_DB = {
  users: {},
  sessions: {},
  playlists: [
    {
      id: 'pl-asphalt-nitro',
      name: 'Asphalt Nitro Rush',
      owner: 'APEX-SYSTEM',
      isPublic: true,
      tracks: [DEFAULT_TRACKS[2], DEFAULT_TRACKS[9], DEFAULT_TRACKS[10], DEFAULT_TRACKS[13]]
    },
    {
      id: 'pl-voxel-chill',
      name: 'Voxel Craft & Chill',
      owner: 'APEX-SYSTEM',
      isPublic: true,
      tracks: [DEFAULT_TRACKS[3], DEFAULT_TRACKS[0], DEFAULT_TRACKS[1]]
    }
  ],
  likedTracks: {},
  messages: {
    global: [
      {
        id: 'm-welcome',
        room: 'global',
        sender: 'APEX-SYSTEM',
        color: '#10b981',
        text: 'Welcome to APEX-VERSE! Race in Circuit/Arcade, build in Voxel Sandbox, stream YT music in Streamify, and chat or DM in real time.',
        ts: Date.now()
      }
    ],
    racing: [],
    voxel: [],
    dms: {}
  },
  forumThreads: [
    {
      id: 'th-1',
      category: 'Racing',
      title: 'Best drift line on the Neon Canyon Arcade track?',
      body: 'Hit the double nitro bottle after Turn 2 and hold drift through the neon tunnel for an instant Shockwave boost!',
      author: 'APEX-SYSTEM',
      createdAt: Date.now() - 3600000,
      upvotes: [],
      replies: [
        {
          id: 'rep-1',
          author: 'APEX-SYSTEM',
          body: 'Also try Pro Circuit mode with cockpit camera for Real Racing style braking zones.',
          createdAt: Date.now() - 1800000
        }
      ]
    },
    {
      id: 'th-2',
      category: 'Voxel',
      title: 'Shared Multiplayer Castle Build',
      body: 'Everyone in the Voxel Sandbox shares the same persistent world! Grab Glowstone and Glass from your hotbar (keys 1-9).',
      author: 'APEX-SYSTEM',
      createdAt: Date.now() - 7200000,
      upvotes: [],
      replies: []
    }
  ],
  voxelEdits: {},
  raceRecords: []
};

function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      return { ...DEFAULT_DB, ...JSON.parse(raw) };
    }
  } catch (e) {
    console.error('Failed to load DB, using default:', e);
  }
  return structuredClone(DEFAULT_DB);
}

let db = loadDb();
let saveTimeout = null;
function saveDb() {
  if (saveTimeout) return;
  saveTimeout = setTimeout(() => {
    saveTimeout = null;
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    } catch (e) {
      console.error('Failed to save DB:', e);
    }
  }, 250);
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function randomColor(username) {
  const colors = ['#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899', '#3b82f6', '#ef4444'];
  let sum = 0;
  for (let i = 0; i < username.length; i++) sum += username.charCodeAt(i);
  return colors[sum % colors.length];
}

function getUserFromReq(req) {
  const auth = req.headers.authorization || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token || !db.sessions[token]) return null;
  const username = db.sessions[token];
  return db.users[username] ? { username, color: db.users[username].color } : null;
}

function dmKey(a, b) {
  return [a, b].sort((x, y) => x.localeCompare(y)).join('::');
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// --- AUTH ROUTES ---
app.post('/api/auth/register', (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  if (!/^[a-zA-Z0-9_-]{3,20}$/.test(username)) {
    return res.status(400).json({ error: 'Username must be 3-20 chars (letters, numbers, _ or -).' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }
  const existingKey = Object.keys(db.users).find((u) => u.toLowerCase() === username.toLowerCase());
  if (existingKey) {
    return res.status(409).json({ error: 'Username already taken.' });
  }
  const { hash, salt } = hashPassword(password);
  const color = randomColor(username);
  db.users[username] = { username, passwordHash: hash, salt, color, createdAt: Date.now() };
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = username;
  saveDb();
  res.json({ token, user: { username, color } });
});

app.post('/api/auth/login', (req, res) => {
  const usernameInput = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  const matchedKey = Object.keys(db.users).find((u) => u.toLowerCase() === usernameInput.toLowerCase());
  if (!matchedKey) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }
  const user = db.users[matchedKey];
  const { hash } = hashPassword(password, user.salt);
  if (hash !== user.passwordHash) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = user.username;
  saveDb();
  res.json({ token, user: { username: user.username, color: user.color } });
});

app.get('/api/auth/me', (req, res) => {
  const user = getUserFromReq(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  res.json({ user });
});

app.get('/api/users', (req, res) => {
  const users = Object.values(db.users).map((u) => ({
    username: u.username,
    color: u.color,
    online: activeUsers.has(u.username)
  }));
  res.json({ users });
});

// --- MUSIC / SPOTIFY-STYLE ROUTES ---
app.get('/api/music/catalog', (req, res) => {
  res.json({ tracks: DEFAULT_TRACKS });
});

app.get('/api/music/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const apiKey = String(req.query.apiKey || process.env.YT_API_KEY || '').trim();

  if (!q) return res.json({ tracks: DEFAULT_TRACKS, source: 'catalog' });

  // Direct YouTube URL or 11-char ID support
  const ytMatch = q.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/) ||
                  (q.match(/^[a-zA-Z0-9_-]{11}$/) ? [q, q] : null);
  if (ytMatch) {
    const ytId = ytMatch[1];
    return res.json({
      source: 'direct-url',
      tracks: [
        {
          id: `yt-${ytId}`,
          ytId,
          title: `YouTube Track (${ytId})`,
          artist: 'YouTube Synced',
          duration: 'YT',
          thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
          genre: 'YouTube'
        }
      ]
    });
  }

  // If user provided a YouTube Data API v3 key, perform real live YouTube search
  if (apiKey) {
    try {
      const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=20&q=${encodeURIComponent(q)}&key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url);
      const data = await resp.json();
      if (data.items && Array.isArray(data.items)) {
        const tracks = data.items.map((item) => ({
          id: `yt-${item.id.videoId}`,
          ytId: item.id.videoId,
          title: item.snippet.title,
          artist: item.snippet.channelTitle,
          duration: 'YT',
          thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url,
          genre: 'YouTube Live'
        }));
        return res.json({ tracks, source: 'youtube-api' });
      }
      if (data.error) {
        return res.status(400).json({ error: data.error.message || 'YouTube API error' });
      }
    } catch (err) {
      return res.status(500).json({ error: 'Failed to reach YouTube Data API' });
    }
  }

  // Local catalog + playlist track search fallback
  const lower = q.toLowerCase();
  const allTracks = [...DEFAULT_TRACKS];
  for (const pl of db.playlists) {
    for (const t of pl.tracks) {
      if (!allTracks.some((x) => x.ytId === t.ytId)) allTracks.push(t);
    }
  }
  const filtered = allTracks.filter(
    (t) =>
      t.title.toLowerCase().includes(lower) ||
      t.artist.toLowerCase().includes(lower) ||
      (t.genre || '').toLowerCase().includes(lower)
  );
  res.json({ tracks: filtered, source: 'catalog' });
});

app.get('/api/music/playlists', (req, res) => {
  const user = getUserFromReq(req);
  const playlists = db.playlists.filter((p) => p.isPublic || (user && p.owner === user.username));
  const liked = user ? db.likedTracks[user.username] || [] : [];
  res.json({ playlists, liked });
});

app.post('/api/music/playlists', (req, res) => {
  const user = getUserFromReq(req);
  if (!user) return res.status(401).json({ error: 'Login required' });
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Playlist name required' });
  const pl = {
    id: `pl-${crypto.randomUUID().slice(0, 8)}`,
    name,
    owner: user.username,
    isPublic: req.body?.isPublic !== false,
    tracks: []
  };
  db.playlists.push(pl);
  saveDb();
  res.json({ playlist: pl });
});

app.post('/api/music/playlists/:id/tracks', (req, res) => {
  const user = getUserFromReq(req);
  if (!user) return res.status(401).json({ error: 'Login required' });
  const pl = db.playlists.find((p) => p.id === req.params.id);
  if (!pl) return res.status(404).json({ error: 'Playlist not found' });
  const track = req.body?.track;
  if (!track || !track.ytId) return res.status(400).json({ error: 'Invalid track' });
  if (!pl.tracks.some((t) => t.ytId === track.ytId)) {
    pl.tracks.push(track);
    saveDb();
  }
  res.json({ playlist: pl });
});

app.delete('/api/music/playlists/:id/tracks/:ytId', (req, res) => {
  const user = getUserFromReq(req);
  if (!user) return res.status(401).json({ error: 'Login required' });
  const pl = db.playlists.find((p) => p.id === req.params.id);
  if (!pl) return res.status(404).json({ error: 'Playlist not found' });
  pl.tracks = pl.tracks.filter((t) => t.ytId !== req.params.ytId);
  saveDb();
  res.json({ playlist: pl });
});

app.post('/api/music/liked', (req, res) => {
  const user = getUserFromReq(req);
  if (!user) return res.status(401).json({ error: 'Login required' });
  const track = req.body?.track;
  if (!track || !track.ytId) return res.status(400).json({ error: 'Invalid track' });
  const list = db.likedTracks[user.username] || [];
  const exists = list.some((t) => t.ytId === track.ytId);
  db.likedTracks[user.username] = exists ? list.filter((t) => t.ytId !== track.ytId) : [track, ...list];
  saveDb();
  res.json({ liked: db.likedTracks[user.username] });
});

// --- CHAT & FORUM REST ROUTES ---
app.get('/api/chat/history', (req, res) => {
  const user = getUserFromReq(req);
  const room = String(req.query.room || 'global');
  if (room.startsWith('dm:')) {
    if (!user) return res.status(401).json({ error: 'Login required' });
    const target = room.slice(3);
    const key = dmKey(user.username, target);
    return res.json({ messages: db.messages.dms[key] || [] });
  }
  res.json({ messages: db.messages[room] || [] });
});

app.get('/api/forum/threads', (req, res) => {
  res.json({ threads: db.forumThreads });
});

// --- RACING LEADERBOARD ---
app.get('/api/race/records', (req, res) => {
  res.json({ records: db.raceRecords.slice(0, 30) });
});

app.post('/api/race/records', (req, res) => {
  const user = getUserFromReq(req);
  if (!user) return res.status(401).json({ error: 'Login required' });
  const { mode, carId, bestLapMs, totalMs } = req.body || {};
  db.raceRecords.push({
    username: user.username,
    mode,
    carId,
    bestLapMs: Number(bestLapMs) || 0,
    totalMs: Number(totalMs) || 0,
    createdAt: Date.now()
  });
  db.raceRecords.sort((a, b) => a.bestLapMs - b.bestLapMs);
  db.raceRecords = db.raceRecords.slice(0, 50);
  saveDb();
  res.json({ records: db.raceRecords.slice(0, 30) });
});

// --- VOXEL WORLD SNAPSHOT ---
app.get('/api/voxel/edits', (req, res) => {
  res.json({ edits: db.voxelEdits });
});

// Serve built frontend if present
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// --- WEBSOCKET REAL-TIME SERVER ---
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// username -> Set<ws>
const activeUsers = new Map();
// ws -> { username, color, raceRoom, voxelActive }
const clients = new Map();
// raceRoom -> Map<username, state>
const racePlayers = { circuit: new Map(), arcade: new Map() };
// voxel -> Map<username, state>
const voxelPlayers = new Map();

function broadcastAll(payload, filterFn = null) {
  const str = JSON.stringify(payload);
  for (const [ws, meta] of clients.entries()) {
    if (ws.readyState === 1 && (!filterFn || filterFn(meta, ws))) {
      ws.send(str);
    }
  }
}

function broadcastOnlineUsers() {
  const list = Array.from(activeUsers.keys());
  broadcastAll({ type: 'online_users', users: list });
}

wss.on('connection', (ws) => {
  clients.set(ws, { username: null, color: '#10b981', raceRoom: null, voxelActive: false });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    const meta = clients.get(ws);
    if (!meta) return;

    if (msg.type === 'auth') {
      const username = db.sessions[msg.token];
      if (!username || !db.users[username]) {
        ws.send(JSON.stringify({ type: 'auth_error', error: 'Invalid session' }));
        return;
      }
      meta.username = username;
      meta.color = db.users[username].color;
      if (!activeUsers.has(username)) activeUsers.set(username, new Set());
      activeUsers.get(username).add(ws);
      ws.send(JSON.stringify({ type: 'auth_ok', username, color: meta.color }));
      broadcastOnlineUsers();
      return;
    }

    if (!meta.username) return;

    // --- CHAT & DIRECT MESSAGES ---
    if (msg.type === 'chat_send') {
      const text = String(msg.text || '').trim().slice(0, 1000);
      if (!text) return;
      const room = String(msg.room || 'global');
      const entry = {
        id: `m-${crypto.randomUUID().slice(0, 8)}`,
        room,
        sender: meta.username,
        color: meta.color,
        text,
        ts: Date.now()
      };

      if (room.startsWith('dm:')) {
        const target = room.slice(3);
        const key = dmKey(meta.username, target);
        if (!db.messages.dms[key]) db.messages.dms[key] = [];
        db.messages.dms[key].push(entry);
        if (db.messages.dms[key].length > 200) db.messages.dms[key].shift();
        saveDb();
        // Deliver to both sender and recipient
        broadcastAll(
          { type: 'chat_message', message: entry },
          (m) => m.username === meta.username || m.username === target
        );
      } else {
        if (!db.messages[room]) db.messages[room] = [];
        db.messages[room].push(entry);
        if (db.messages[room].length > 200) db.messages[room].shift();
        saveDb();
        broadcastAll({ type: 'chat_message', message: entry });
      }
      return;
    }

    // --- FORUM ---
    if (msg.type === 'forum_create') {
      const title = String(msg.title || '').trim().slice(0, 140);
      const body = String(msg.body || '').trim().slice(0, 4000);
      const category = String(msg.category || 'General');
      if (!title || !body) return;
      const thread = {
        id: `th-${crypto.randomUUID().slice(0, 8)}`,
        category,
        title,
        body,
        author: meta.username,
        authorColor: meta.color,
        createdAt: Date.now(),
        upvotes: [],
        replies: []
      };
      db.forumThreads.unshift(thread);
      saveDb();
      broadcastAll({ type: 'forum_update', threads: db.forumThreads });
      return;
    }

    if (msg.type === 'forum_reply') {
      const thread = db.forumThreads.find((t) => t.id === msg.threadId);
      const body = String(msg.body || '').trim().slice(0, 2000);
      if (!thread || !body) return;
      thread.replies.push({
        id: `rep-${crypto.randomUUID().slice(0, 8)}`,
        author: meta.username,
        authorColor: meta.color,
        body,
        createdAt: Date.now()
      });
      saveDb();
      broadcastAll({ type: 'forum_update', threads: db.forumThreads });
      return;
    }

    if (msg.type === 'forum_upvote') {
      const thread = db.forumThreads.find((t) => t.id === msg.threadId);
      if (!thread) return;
      const idx = thread.upvotes.indexOf(meta.username);
      if (idx === -1) thread.upvotes.push(meta.username);
      else thread.upvotes.splice(idx, 1);
      saveDb();
      broadcastAll({ type: 'forum_update', threads: db.forumThreads });
      return;
    }

    // --- RACING MULTIPLAYER ---
    if (msg.type === 'race_join') {
      const room = msg.mode === 'arcade' ? 'arcade' : 'circuit';
      meta.raceRoom = room;
      ws.send(JSON.stringify({
        type: 'race_players',
        mode: room,
        players: Array.from(racePlayers[room].values())
      }));
      return;
    }

    if (msg.type === 'race_state') {
      const room = msg.mode === 'arcade' ? 'arcade' : 'circuit';
      meta.raceRoom = room;
      const state = {
        username: meta.username,
        color: msg.carColor || meta.color,
        carId: msg.carId || 'apex-gt',
        x: msg.x,
        y: msg.y,
        z: msg.z,
        rotY: msg.rotY,
        speed: msg.speed,
        nitro: !!msg.nitro,
        lap: msg.lap || 1
      };
      racePlayers[room].set(meta.username, state);
      broadcastAll(
        { type: 'race_player_update', mode: room, player: state },
        (m) => m.raceRoom === room && m.username !== meta.username
      );
      return;
    }

    if (msg.type === 'race_leave') {
      if (meta.raceRoom) {
        const room = meta.raceRoom;
        racePlayers[room].delete(meta.username);
        broadcastAll(
          { type: 'race_player_left', mode: room, username: meta.username },
          (m) => m.raceRoom === room
        );
        meta.raceRoom = null;
      }
      return;
    }

    // --- VOXEL SANDBOX MULTIPLAYER ---
    if (msg.type === 'voxel_join') {
      meta.voxelActive = true;
      ws.send(JSON.stringify({
        type: 'voxel_snapshot',
        edits: db.voxelEdits,
        players: Array.from(voxelPlayers.values())
      }));
      return;
    }

    if (msg.type === 'voxel_move') {
      meta.voxelActive = true;
      const pState = {
        username: meta.username,
        color: meta.color,
        x: msg.x,
        y: msg.y,
        z: msg.z,
        rotY: msg.rotY
      };
      voxelPlayers.set(meta.username, pState);
      broadcastAll(
        { type: 'voxel_player_move', player: pState },
        (m) => m.voxelActive && m.username !== meta.username
      );
      return;
    }

    if (msg.type === 'voxel_block') {
      const { key, blockType } = msg;
      if (typeof key !== 'string') return;
      if (blockType === null || blockType === 0) {
        db.voxelEdits[key] = 0; // explicitly air (carved)
      } else {
        db.voxelEdits[key] = blockType;
      }
      saveDb();
      broadcastAll(
        { type: 'voxel_block_update', key, blockType: db.voxelEdits[key], by: meta.username },
        (m) => m.voxelActive && m.username !== meta.username
      );
      return;
    }

    if (msg.type === 'voxel_leave') {
      meta.voxelActive = false;
      voxelPlayers.delete(meta.username);
      broadcastAll(
        { type: 'voxel_player_left', username: meta.username },
        (m) => m.voxelActive
      );
    }
  });

  ws.on('close', () => {
    const meta = clients.get(ws);
    clients.delete(ws);
    if (!meta || !meta.username) return;
    const set = activeUsers.get(meta.username);
    if (set) {
      set.delete(ws);
      if (set.size === 0) {
        activeUsers.delete(meta.username);
        if (meta.raceRoom) {
          racePlayers[meta.raceRoom].delete(meta.username);
          broadcastAll(
            { type: 'race_player_left', mode: meta.raceRoom, username: meta.username },
            (m) => m.raceRoom === meta.raceRoom
          );
        }
        if (meta.voxelActive) {
          voxelPlayers.delete(meta.username);
          broadcastAll(
            { type: 'voxel_player_left', username: meta.username },
            (m) => m.voxelActive
          );
        }
        broadcastOnlineUsers();
      }
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`APEX-VERSE server listening on http://localhost:${PORT}`);
});
