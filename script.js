(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const c = $('c'), g = c.getContext('2d');
  const stage = $('stage');

  // ---------- CONSTANTS ----------
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const PEER_PREFIX = 'toc-cricket-v2-';
  // 9 outfielders + 1 bowler + 1 wicketkeeper = FULL 11 PLAYERS on the field!
  const FIELDERS = [
    [0.32, 0.70], // Slip / Short 3rd
    [0.12, 0.56], // Point
    [0.24, 0.44], // Cover
    [0.35, 0.34], // Mid-Off
    [0.65, 0.34], // Mid-On
    [0.76, 0.44], // Mid-Wicket
    [0.88, 0.56], // Square Leg
    [0.14, 0.25], // Long Off
    [0.86, 0.25]  // Long Leg
  ];
  const FIELD_POS = ['Short Third', 'Point', 'Cover', 'Mid-Off', 'Mid-On', 'Mid-Wicket', 'Square Leg', 'Long Off', 'Long Leg'];
  const ROLES = ['BAT', 'WK', 'AR', 'BOWL'];
  // Real-inspired players with playful spelling twists (15-player selectable pool!)
  const PLAYER_POOL_15 = [
    { name: 'Virat Koli',     role: 'BAT'  },
    { name: 'Rohit Shrma',    role: 'BAT'  },
    { name: 'Shubman Gil',    role: 'BAT'  },
    { name: 'Surya Ydav',     role: 'BAT'  },
    { name: 'KL Rahull',      role: 'BAT'  },
    { name: 'Rinku Sngh',     role: 'BAT'  },
    { name: 'MS Doni',        role: 'WK'   },
    { name: 'Rishabh Pnt',    role: 'WK'   },
    { name: 'Sanju Samsn',    role: 'WK'   },
    { name: 'Hardik Pndya',   role: 'AR'   },
    { name: 'Ravindra Jdeja', role: 'AR'   },
    { name: 'Axar Ptel',      role: 'AR'   },
    { name: 'Jasprit Bumra',  role: 'BOWL' },
    { name: 'Mohd Shami',     role: 'BOWL' },
    { name: 'Kuldeep Ydav',   role: 'BOWL' }
  ];
  // Opponent pool (real-inspired international players with slight spelling twists)
  const OPP_NAME_POOL = [
    'Pat Cumins', 'Ben Stokz', 'Jos Butlr', 'Kane Wiliamson', 'Mitchell Strc',
    'Glenn Maxwel', 'Rashid Khn', 'Babar Azm', 'Shaheen Afrdi', 'Trent Boultz',
    'David Warnr', 'Travis Hed', 'Steve Smth', 'Kagiso Rabda', 'Heinrich Klasen'
  ];
  const OPP_PRESETS = [
    { name: 'Royal Challengers', code: 'RCB', color: '#dc2626' },
    { name: 'Mumbai Strikers',   code: 'MUM', color: '#2563eb' },
    { name: 'Chennai Kings',     code: 'CSK', color: '#eab308' },
    { name: 'Kolkata Knights',   code: 'KKR', color: '#7c3aed' },
    { name: 'Gujarat Titans',    code: 'GT',  color: '#059669' },
    { name: 'Sunrisers XI',      code: 'SRH', color: '#ea580c' }
  ];

  function defaultTeam() {
    return {
      name: 'Bharat XI',
      code: 'BHR',
      color: '#2563eb',
      captain: 1,
      players: PLAYER_POOL_15.slice(0, 11).map(p => ({ name: p.name, role: p.role }))
    };
  }

  function makeRandomTeam(preset) {
    const pool = OPP_NAME_POOL.slice().sort(() => Math.random() - 0.5);
    const roles = ['BAT','BAT','BAT','BAT','WK','AR','AR','BOWL','BOWL','BOWL','BOWL'];
    const p = preset || OPP_PRESETS[Math.floor(Math.random() * OPP_PRESETS.length)];
    return {
      name: p.name,
      code: p.code,
      color: p.color,
      captain: Math.floor(Math.random() * 4),
      players: roles.map((role, i) => ({ name: pool[i % pool.length], role }))
    };
  }

  function sanitizeTeam(t) {
    const d = defaultTeam();
    if (!t || !Array.isArray(t.players) || t.players.length !== 11) return d;
    return {
      name: String(t.name || d.name).trim().slice(0, 18) || d.name,
      code: String(t.code || d.code).trim().toUpperCase().slice(0, 3) || d.code,
      color: /^#[0-9a-f]{6}$/i.test(t.color || '') ? t.color : d.color,
      captain: Math.max(0, Math.min(10, Number(t.captain) || 0)),
      players: t.players.map((pl, i) => ({
        name: String((pl && pl.name) || d.players[i].name).trim().slice(0, 14) || d.players[i].name,
        role: ROLES.includes(pl && pl.role) ? pl.role : d.players[i].role
      }))
    };
  }

  let myTeam = defaultTeam();
  let squadPool = PLAYER_POOL_15.map(p => ({ name: p.name, role: p.role }));
  try {
    const saved = localStorage.getItem('toc-team-v2');
    if (saved) myTeam = sanitizeTeam(JSON.parse(saved));
  } catch (e) {}
  let oppTeam = makeRandomTeam(OPP_PRESETS.find(p => p.color !== myTeam.color) || OPP_PRESETS[1]);

  function saveMyTeam(t) {
    myTeam = sanitizeTeam(t);
    try { localStorage.setItem('toc-team-v2', JSON.stringify(myTeam)); } catch (e) {}
  }

  function battingTeam() {
    if (mode === 'solo') return myTeam;
    const batRole = inn === 1 ? room.firstBatterRole : (room.firstBatterRole === 'host' ? 'guest' : 'host');
    const me = room.isHost ? 'host' : 'guest';
    return batRole === me ? myTeam : oppTeam;
  }
  function bowlingTeam() {
    if (mode === 'solo') return oppTeam;
    return battingTeam() === myTeam ? oppTeam : myTeam;
  }
  function currentBowlerIdx(team) {
    const bowlerIds = team.players
      .map((pl, idx) => (pl.role === 'BOWL' || pl.role === 'AR') ? idx : -1)
      .filter(i => i >= 0);
    const list = bowlerIds.length ? bowlerIds : [10, 9, 8, 7];
    const overNum = Math.floor(balls / 6);
    return list[overNum % list.length];
  }
  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
  }
  const DELIVERY_SPECS = {
    fast:   { label: 'Fast',   baseDur: 670, swing: 0.12, bounce: 0.57 },
    swing:  { label: 'Swing',  baseDur: 780, swing: 0.85, bounce: 0.50 },
    slow:   { label: 'Slower', baseDur: 1080, swing: 0.18, bounce: 0.45 },
    yorker: { label: 'Yorker', baseDur: 650, swing: 0.08, bounce: 0.74 }
  };

  // ---------- AUDIO ENGINE (Procedural Web Audio) ----------
  let audioCtx = null;
  let soundOn = true;
  try { soundOn = localStorage.getItem('toc-sound') !== '0'; } catch (e) {}
  $('btn-sound').textContent = soundOn ? '🔊' : '🔇';

  function ensureAudio() {
    if (!soundOn) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function tone(freq, endFreq, dur, type = 'sine', gainVal = 0.12) {
    const ctx = ensureAudio(); if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    gn.gain.setValueAtTime(0.001, t);
    gn.gain.linearRampToValueAtTime(gainVal, t + 0.01);
    gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(gn); gn.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noiseBurst(dur, filterFreq, gainVal = 0.15, q = 1) {
    const ctx = ensureAudio(); if (!ctx) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    const src = ctx.createBufferSource(); src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = filterFreq; flt.Q.value = q;
    const gn = ctx.createGain(); gn.gain.value = gainVal;
    src.connect(flt); flt.connect(gn); gn.connect(ctx.destination);
    src.start(t);
  }

  const sfx = {
    click: () => tone(520, 680, 0.06, 'triangle', 0.06),
    join: () => { tone(523, 523, 0.1, 'triangle', 0.1); setTimeout(() => tone(659, 659, 0.12, 'triangle', 0.1), 90); setTimeout(() => tone(784, 784, 0.18, 'triangle', 0.12), 180); },
    bounce: () => { tone(190, 90, 0.06, 'sine', 0.09); noiseBurst(0.04, 650, 0.05, 1.5); },
    swing: () => noiseBurst(0.11, 520, 0.07, 1.2),
    bat: (power = 1) => {
      tone(220 + power * 60, 85, 0.09, 'triangle', 0.14 + power * 0.08);
      noiseBurst(0.07, 1300 + power * 500, 0.18 + power * 0.08, 1.4);
    },
    crowdCheer: (big = false) => {
      const ctx = ensureAudio(); if (!ctx) return;
      const t = ctx.currentTime, dur = big ? 1.4 : 0.85;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin(Math.min(1, i / (ctx.sampleRate * 0.16)) * Math.PI * 0.5) * Math.pow(1 - i / len, 1.2);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = big ? 950 : 780; flt.Q.value = 0.7;
      const gn = ctx.createGain(); gn.gain.value = big ? 0.2 : 0.12;
      src.connect(flt); flt.connect(gn); gn.connect(ctx.destination);
      src.start(t);
    },
    wicket: () => {
      tone(340, 110, 0.14, 'sawtooth', 0.14);
      noiseBurst(0.18, 1600, 0.22, 1.8);
      setTimeout(() => noiseBurst(0.12, 950, 0.12, 1.2), 70);
      setTimeout(() => tone(210, 95, 0.35, 'triangle', 0.09), 120);
    },
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.22, 'triangle', 0.12), i * 110));
      sfx.crowdCheer(true);
    }
  };

  $('btn-sound').addEventListener('click', () => {
    soundOn = !soundOn;
    $('btn-sound').textContent = soundOn ? '🔊' : '🔇';
    try { localStorage.setItem('toc-sound', soundOn ? '1' : '0'); } catch (e) {}
    if (soundOn) sfx.click();
  });

  // Fullscreen toggle (hides browser bar on Android/Chrome & desktop)
  const fsBtn = $('btn-fs');
  const rootEl = document.documentElement;
  const reqFs = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
  if (!reqFs) {
    fsBtn.style.display = 'none';
  } else {
    const syncFsIcon = () => {
      const active = !!(document.fullscreenElement || document.webkitFullscreenElement);
      fsBtn.textContent = active ? '⤫' : '⛶';
      fsBtn.title = active ? 'Exit Full Screen' : 'Full Screen';
      setTimeout(() => { if (typeof resizeCanvas === 'function') resizeCanvas(); }, 100);
    };
    fsBtn.addEventListener('click', () => {
      sfx.click();
      const active = document.fullscreenElement || document.webkitFullscreenElement;
      if (!active) {
        const fn = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
        if (fn) Promise.resolve(fn.call(rootEl)).catch(() => {});
      } else {
        const ex = document.exitFullscreen || document.webkitExitFullscreen;
        if (ex) Promise.resolve(ex.call(document)).catch(() => {});
      }
    });
    document.addEventListener('fullscreenchange', syncFsIcon);
    document.addEventListener('webkitfullscreenchange', syncFsIcon);
  }

  // ---------- TOAST & TIMER HELPERS ----------
  let toastTimer = null;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  let timers = [];
  function after(fn, ms) {
    const id = setTimeout(() => {
      timers = timers.filter(x => x !== id);
      fn();
    }, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  // ---------- GAME STATE ----------
  let targetRuns = 24;
  function rollRandomChallenge() {
    maxW = Math.floor(Math.random() * 9) + 2; // 2 to 10 wickets (real XI)
    if (maxW <= 4) {
      targetRuns = Math.floor(Math.random() * 15) + 18; // 18 to 32 runs
    } else if (maxW <= 7) {
      targetRuns = Math.floor(Math.random() * 17) + 26; // 26 to 42 runs
    } else {
      targetRuns = Math.floor(Math.random() * 19) + 34; // 34 to 52 runs
    }
  }

  let playerName = 'Player';
  try { playerName = localStorage.getItem('toc-name') || 'Player'; } catch (e) {}
  $('player-name').value = playerName;

  let mode = 'solo'; // 'solo' | 'room'
  let maxW = 3;
  let totalBalls = 12;
  let inn = 1; // 1 or 2
  let firstInningsScore = 0;
  let runs = 0, wk = 0, balls = 0;
  let boundaries = { f: 0, s: 0 };
  let history = []; // per ball pills
  let p1Stats = null, p2Stats = null;
  let batCard = []; // 11-player live batting scorecard
  let strikerIdx = 0, nonStrikerIdx = 1, nextBatIdx = 2;

  // Game phase: 'idle' | 'ready' | 'choosing' (bowler picking) | 'ball' | 'wait' | 'innings' | 'gameover'
  let state = 'idle';

  // Current delivery
  let deliv = null; // { t0, dur, line, swing, bounce, type, bounced, seq }
  let delivSeq = 0;
  let waitingResult = false;
  let bowlerCountdownId = null;
  let bowlerSecsLeft = 8;
  let selectedType = 'fast';
  let shotDir = 'str'; // 'off' | 'str' | 'leg'
  let shotLoft = false; // false = GROUND (safe carpet shots), true = LOFT (power/sixes)

  // Animation state
  let swingAt = -9999;
  let swingPower = 0;
  let shot = null; // { t, to, fieldIdx, chase, runs, dur, peak }
  let banner = null; // { text, color, t }
  let bowledAnim = null; // { t, active }
  let particles = [];
  let crowdBoost = 0;
  let trail = [];
  let lastPopups = []; // floating timing badges on canvas
  let impactFlash = 0;
  let lastMissedSeq = -1;
  let lastResultSeq = -1;
  let lastReceivedBowlSeq = -1;
  let runPlay = null; // live running-between-wickets & fielder chase/throw state

  // ---------- ROOM MULTIPLAYER STATE ----------
  const MQTT_BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt'
  ];
  const MQTT_TOPIC_NS = 'toc-cricket-v3';
  const MY_CLIENT_ID = 'toc_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36).slice(-4);
  const room = {
    active: false,
    isHost: false,
    code: '',
    transport: 'online', // 'server' | 'online' (MQTT WSS) | 'local'
    client: null,
    bc: null,
    es: null,
    connected: false,
    guestId: '',
    myName: playerName,
    oppName: 'Opponent',
    cfg: { overs: 2, wickets: 3, first: 'host' },
    firstBatterRole: 'host', // 'host' | 'guest' (computed at match start)
    rematchMine: false,
    rematchOpp: false
  };

  function myRole() {
    if (mode !== 'room') return 'bat';
    const batRole = inn === 1 ? room.firstBatterRole : (room.firstBatterRole === 'host' ? 'guest' : 'host');
    const me = room.isHost ? 'host' : 'guest';
    return batRole === me ? 'bat' : 'bowl';
  }
  function batterName() {
    if (mode === 'solo') return 'You';
    const batRole = inn === 1 ? room.firstBatterRole : (room.firstBatterRole === 'host' ? 'guest' : 'host');
    const me = room.isHost ? 'host' : 'guest';
    return batRole === me ? room.myName : room.oppName;
  }
  function bowlerName() {
    if (mode !== 'room') return 'Bowler';
    return batterName() === room.myName ? room.oppName : room.myName;
  }
  function goal() {
    if (mode === 'solo') return targetRuns;
    return inn === 2 ? firstInningsScore + 1 : Infinity;
  }
  function maxBalls() {
    return mode === 'room' ? room.cfg.overs * 6 : 12;
  }
  function maxWkts() {
    return mode === 'room' ? room.cfg.wickets : maxW;
  }

  function genCode() {
    let s = '';
    for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    return s;
  }

  // ---------- NETWORKING (Dual-Broker MQTT over WSS + Server Long-Poll + BroadcastChannel fallback) ----------
  let pollGen = 0;
  let pollCtrl = null;
  let roomPingId = null;
  let pendingOnlineMsgs = [];
  let seenMids = new Set();
  let midSeq = 0;
  let mqttGen = 0;

  function nextMid() {
    return `${MY_CLIENT_ID}_${++midSeq}`;
  }
  function rememberMid(mid) {
    if (!mid) return true;
    if (seenMids.has(mid)) return false;
    seenMids.add(mid);
    if (seenMids.size > 250) {
      const first = seenMids.values().next().value;
      seenMids.delete(first);
    }
    return true;
  }
  function mqttTopic(code, toRole) {
    return `${MQTT_TOPIC_NS}/${code}/to-${toRole}`;
  }
  function startRoomPing() {
    stopRoomPing();
    roomPingId = setInterval(() => {
      if (room.active && room.transport === 'online' && room.client && room.client.connected) {
        try {
          const toRole = room.isHost ? 'guest' : 'host';
          room.client.publish(mqttTopic(room.code, toRole), JSON.stringify({ type: 'PING', t: Date.now(), sender: MY_CLIENT_ID, mid: nextMid() }), { qos: 0, retain: false });
        } catch (e) {}
      }
    }, 8000);
  }
  function stopRoomPing() {
    if (roomPingId) { clearInterval(roomPingId); roomPingId = null; }
  }
  function flushPendingOnlineMsgs() {
    if (!room.client || !room.client.connected || !pendingOnlineMsgs.length) return;
    const queue = pendingOnlineMsgs;
    pendingOnlineMsgs = [];
    const toRole = room.isHost ? 'guest' : 'host';
    const topic = mqttTopic(room.code, toRole);
    for (const payload of queue) {
      try { room.client.publish(topic, payload, { qos: 1, retain: false }); } catch (e) {}
    }
  }
  function closeRoomNet() {
    pollGen++;
    mqttGen++;
    stopRoomPing();
    pendingOnlineMsgs = [];
    seenMids.clear();
    room.guestId = '';
    if (pollCtrl) { try { pollCtrl.abort(); } catch (e) {} pollCtrl = null; }
    if (room.es) { try { room.es.close(); } catch (e) {} room.es = null; }
    if (room.client) { try { room.client.end(true); } catch (e) {} room.client = null; }
    if (room.bc) { try { room.bc.close(); } catch (e) {} room.bc = null; }
    room.connected = false;
  }

  function netSend(msg, attempt = 0) {
    if (!room.active) return;
    if (room.transport === 'server') {
      fetch('/api/room/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: room.code, role: room.isHost ? 'host' : 'guest', msg })
      }).then(res => {
        if (!res.ok && res.status >= 500 && attempt < 3 && room.active) {
          setTimeout(() => netSend(msg, attempt + 1), attempt === 0 ? 250 : 600);
        }
      }).catch(() => {
        if (attempt < 3 && room.active) {
          setTimeout(() => netSend(msg, attempt + 1), attempt === 0 ? 250 : 600);
        }
      });
    } else if (room.transport === 'online') {
      const toRole = room.isHost ? 'guest' : 'host';
      const topic = mqttTopic(room.code, toRole);
      const wrapped = Object.assign({ sender: MY_CLIENT_ID, mid: nextMid() }, msg);
      const payload = JSON.stringify(wrapped);
      if (room.client && room.client.connected) {
        try { room.client.publish(topic, payload, { qos: 1, retain: false }); }
        catch (e) {
          if (attempt < 2 && room.active) setTimeout(() => netSend(msg, attempt + 1), 250);
        }
      } else if (msg.type !== 'PING' && msg.type !== 'BYE') {
        if (pendingOnlineMsgs.length < 24) pendingOnlineMsgs.push(payload);
        if (attempt < 4 && room.active) setTimeout(() => flushPendingOnlineMsgs(), 350);
      }
    } else if (room.transport === 'local' && room.bc) {
      try { room.bc.postMessage(Object.assign({ _from: room.isHost ? 'host' : 'guest' }, msg)); } catch (e) {}
    }
  }

  function openServerStream(code, role) {
    const myGen = ++pollGen;
    (async function loop() {
      while (room.active && room.transport === 'server' && myGen === pollGen) {
        try {
          const ctrl = new AbortController();
          pollCtrl = ctrl;
          const res = await fetch(
            `/api/room/poll?code=${encodeURIComponent(code)}&role=${encodeURIComponent(role)}`,
            { signal: ctrl.signal, cache: 'no-store' }
          );
          if (myGen !== pollGen) return;
          if (res.status === 404) {
            handleOpponentLeft();
            return;
          }
          if (!res.ok) {
            await new Promise(r => setTimeout(r, 600));
            continue;
          }
          const data = await res.json();
          if (data && Array.isArray(data.msgs)) {
            for (const msg of data.msgs) {
              if (myGen !== pollGen) return;
              handleNetMsg(msg);
            }
          }
        } catch (e) {
          if (myGen !== pollGen) return;
          await new Promise(r => setTimeout(r, 500));
        }
      }
    })();
  }

  function waitForMQTT(timeoutMs = 7000) {
    return new Promise(resolve => {
      if (window.mqtt && typeof window.mqtt.connect === 'function') return resolve(true);
      const t0 = Date.now();
      const iv = setInterval(() => {
        if (window.mqtt && typeof window.mqtt.connect === 'function') { clearInterval(iv); resolve(true); }
        else if (Date.now() - t0 > timeoutMs) { clearInterval(iv); resolve(false); }
      }, 100);
    });
  }

  function connectMqtt(code, myRoleName, onMessage, brokerIdx = 0) {
    const myGen = ++mqttGen;
    return new Promise((resolve, reject) => {
      const tryBroker = (idx) => {
        if (myGen !== mqttGen || !room.active) return reject(new Error('cancelled'));
        if (idx >= MQTT_BROKERS.length) return reject(new Error('all-brokers-failed'));
        const url = MQTT_BROKERS[idx];
        let done = false;
        let client;
        try {
          client = window.mqtt.connect(url, {
            clientId: `${MY_CLIENT_ID}_${Math.random().toString(16).slice(2, 6)}`,
            clean: true,
            connectTimeout: 4500,
            keepalive: 25,
            reconnectPeriod: 1500
          });
        } catch (e) {
          return tryBroker(idx + 1);
        }
        const failTimer = setTimeout(() => {
          if (!done) {
            done = true;
            try { client.end(true); } catch (e) {}
            tryBroker(idx + 1);
          }
        }, 5000);

        const subTopic = mqttTopic(code, myRoleName);
        client.on('connect', () => {
          if (myGen !== mqttGen || !room.active) { try { client.end(true); } catch (e) {} return; }
          client.subscribe(subTopic, { qos: 1 }, err => {
            if (err) {
              if (!done) {
                done = true; clearTimeout(failTimer);
                try { client.end(true); } catch (e) {}
                tryBroker(idx + 1);
              }
              return;
            }
            if (!done) {
              done = true; clearTimeout(failTimer);
              room.client = client;
              flushPendingOnlineMsgs();
              startRoomPing();
              resolve(client);
            } else {
              // Auto-reconnect succeeded! Flush queued messages
              flushPendingOnlineMsgs();
            }
          });
        });

        client.on('message', (topic, buf) => {
          if (myGen !== mqttGen || !room.active) return;
          if (topic !== subTopic) return;
          let data;
          try { data = JSON.parse(typeof buf === 'string' ? buf : new TextDecoder().decode(buf)); }
          catch (e) { return; }
          if (!data || data.sender === MY_CLIENT_ID) return;
          if (!rememberMid(data.mid)) return;
          onMessage(data);
        });

        client.on('error', () => {
          if (!done) {
            done = true; clearTimeout(failTimer);
            try { client.end(true); } catch (e) {}
            tryBroker(idx + 1);
          }
        });
      };
      tryBroker(brokerIdx);
    });
  }

  function setupLocalHost(code) {
    if (!('BroadcastChannel' in window)) {
      showRoomErr('room-err', 'Networking unavailable in this browser.');
      return;
    }
    room.transport = 'local';
    room.bc = new BroadcastChannel('toc-bc-' + code);
    room.bc.onmessage = e => {
      const m = e.data;
      if (!m || m._from === 'host') return;
      if (m.type === 'HELLO' && !room.connected) {
        room.connected = true;
        room.oppName = sanitizeName(m.name);
        netSend({ type: 'WELCOME', name: room.myName, cfg: room.cfg, team: myTeam });
        onOpponentJoined();
      } else if (m.type === 'HELLO' && room.connected) {
        // reject second joiner
        room.bc.postMessage({ _from: 'host', type: 'FULL' });
      } else {
        handleNetMsg(m);
      }
    };
    showLobby();
  }

  function setupLocalJoin(code) {
    if (!('BroadcastChannel' in window)) {
      showRoomErr('room-err', 'Offline & BroadcastChannel unavailable.');
      $('btn-join-room').disabled = false;
      $('btn-join-room').textContent = '🚀 Join Room';
      return;
    }
    room.transport = 'local';
    room.bc = new BroadcastChannel('toc-bc-' + code);
    let answered = false;
    const tout = setTimeout(() => {
      if (!answered) {
        closeRoomNet();
        showRoomErr('room-err', `Room ${code} not found (online & local tabs).`);
        $('btn-join-room').disabled = false;
        $('btn-join-room').textContent = '🚀 Join Room';
      }
    }, 1800);
    room.bc.onmessage = e => {
      const m = e.data;
      if (!m || m._from === 'guest') return;
      if (m.type === 'WELCOME') {
        answered = true; clearTimeout(tout);
        room.connected = true;
        room.oppName = sanitizeName(m.name);
        room.cfg = m.cfg || room.cfg;
        $('btn-join-room').disabled = false;
        $('btn-join-room').textContent = '🚀 Join Room';
        onJoinedLobby();
      } else if (m.type === 'FULL') {
        answered = true; clearTimeout(tout);
        closeRoomNet();
        showRoomErr('room-err', 'Room is already full.');
        $('btn-join-room').disabled = false;
        $('btn-join-room').textContent = '🚀 Join Room';
      } else {
        handleNetMsg(m);
      }
    };
    room.bc.postMessage({ _from: 'guest', type: 'HELLO', name: room.myName, team: myTeam });
  }

  function sanitizeName(n) {
    return (String(n || 'Player').trim().slice(0, 16)) || 'Player';
  }

  async function createRoom() {
    hideRoomErr();
    room.myName = sanitizeName($('player-name').value);
    savePlayerName(room.myName);
    closeRoomNet();
    const code = genCode();
    room.active = true;
    room.isHost = true;
    room.code = code;
    room.oppName = 'Waiting…';
    room.rematchMine = false;
    room.rematchOpp = false;
    $('btn-create-room').disabled = true;
    $('btn-create-room').textContent = 'Creating room…';

    // Call room server directly when served by our Node server (skip on static Cloudflare Pages / Netlify / GitHub Pages)
    const isStaticHost = /\.(pages\.dev|netlify\.app|github\.io)$/i.test(location.hostname);
    if (location.protocol.startsWith('http') && !isStaticHost) {
      try {
        const res = await fetch('/api/room/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: room.myName, cfg: room.cfg })
        });
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (data && data.ok && data.code) {
            room.transport = 'server';
            room.code = data.code;
            openServerStream(data.code, 'host');
            $('btn-create-room').disabled = false;
            $('btn-create-room').textContent = '✨ Create Room';
            showLobby();
            return;
          }
          showRoomErr('room-err', (data && data.error) || 'Could not create room.');
          $('btn-create-room').disabled = false;
          $('btn-create-room').textContent = '✨ Create Room';
          return;
        }
      } catch (e) {
        // Network error — fall through to PeerJS/Local fallback only if server unreachable
      }
    }

    const hasMqtt = await waitForMQTT(7000);
    if (!hasMqtt) {
      $('btn-create-room').disabled = false;
      $('btn-create-room').textContent = '✨ Create Room';
      setupLocalHost(code);
      toast('Online server blocked — Local Tabs only');
      return;
    }

    try {
      room.transport = 'online';
      await connectMqtt(code, 'host', data => handleNetMsg(data));
      $('btn-create-room').disabled = false;
      $('btn-create-room').textContent = '✨ Create Room';
      showLobby();
    } catch (e) {
      if (e && e.message === 'cancelled') return;
      room.active = false;
      $('btn-create-room').disabled = false;
      $('btn-create-room').textContent = '✨ Create Room';
      showRoomErr('room-err', 'Could not reach online room server. Check internet & retry.');
    }
  }

  async function joinRoom() {
    hideRoomErr();
    const raw = $('join-code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (raw.length !== 5) {
      showRoomErr('room-err', 'Please enter a valid 5-letter room code.');
      return;
    }
    room.myName = sanitizeName($('player-name').value);
    savePlayerName(room.myName);
    closeRoomNet();
    room.active = true;
    room.isHost = false;
    room.code = raw;
    room.rematchMine = false;
    room.rematchOpp = false;
    $('btn-join-room').disabled = true;
    $('btn-join-room').textContent = 'Connecting…';

    // Call room server directly when served by our Node server (skip on static Cloudflare Pages / Netlify / GitHub Pages)
    if (location.protocol.startsWith('http') && !/\.(pages\.dev|netlify\.app|github\.io)$/i.test(location.hostname)) {
      try {
        const res = await fetch('/api/room/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: raw, name: room.myName })
        });
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (!data || !data.ok) {
            closeRoomNet();
            room.active = false;
            showRoomErr('room-err', (data && data.error) || `Room ${raw} not found.`);
            $('btn-join-room').disabled = false;
            $('btn-join-room').textContent = '🚀 Join Room';
            return;
          }
          room.transport = 'server';
          room.code = data.code;
          room.connected = true;
          room.oppName = sanitizeName(data.hostName);
          room.cfg = data.cfg || room.cfg;
          openServerStream(data.code, 'guest');
          $('btn-join-room').disabled = false;
          $('btn-join-room').textContent = '🚀 Join Room';
          onJoinedLobby();
          return;
        }
      } catch (e) {
        // Fall through only on unreachable server
      }
    }

    const hasMqtt = await waitForMQTT(7000);
    if (!hasMqtt) {
      setupLocalJoin(raw);
      return;
    }

    try {
      room.transport = 'online';
      let settled = false;
      let helloRetry = null;
      let waitTimer = null;
      const clearJoinTimers = () => {
        if (helloRetry) { clearInterval(helloRetry); helloRetry = null; }
        if (waitTimer) { clearTimeout(waitTimer); waitTimer = null; }
      };

      await connectMqtt(raw, 'guest', data => {
        if (data && data.type === 'WELCOME') {
          if (data.target && data.target !== MY_CLIENT_ID) return;
          if (room.connected) return;
          settled = true;
          clearJoinTimers();
          room.connected = true;
          room.oppName = sanitizeName(data.name);
          room.cfg = data.cfg || room.cfg;
          if (data.team) oppTeam = sanitizeTeam(data.team);
          $('btn-join-room').disabled = false;
          $('btn-join-room').textContent = '🚀 Join Room';
          onJoinedLobby();
        } else if (data && data.type === 'FULL') {
          if (data.target && data.target !== MY_CLIENT_ID) return;
          if (room.connected) return;
          settled = true;
          clearJoinTimers();
          closeRoomNet();
          room.active = false;
          showRoomErr('room-err', 'That room is already full.');
          $('btn-join-room').disabled = false;
          $('btn-join-room').textContent = '🚀 Join Room';
        } else {
          handleNetMsg(data);
        }
      });

      const sendHello = () => {
        if (!room.connected && room.active) {
          netSend({ type: 'HELLO', name: room.myName, team: myTeam });
        }
      };
      sendHello();
      let tries = 0;
      helloRetry = setInterval(() => {
        tries++;
        if (room.connected || tries >= 7 || !room.active) { clearInterval(helloRetry); helloRetry = null; return; }
        sendHello();
      }, 800);

      waitTimer = setTimeout(() => {
        if (!settled && room.active) {
          settled = true;
          clearJoinTimers();
          closeRoomNet();
          // Briefly check local same-device tabs before reporting not found
          setupLocalJoin(raw);
        }
      }, 6500);
    } catch (e) {
      if (e && e.message === 'cancelled') return;
      closeRoomNet();
      room.active = false;
      showRoomErr('room-err', 'Could not reach online room server. Check internet & retry.');
      $('btn-join-room').disabled = false;
      $('btn-join-room').textContent = '🚀 Join Room';
    }
  }

  function handleNetMsg(m) {
    if (!m || !m.type) return;
    switch (m.type) {
      case 'PING':
        break;
      case 'HELLO':
        if (room.isHost) {
          if (room.connected && room.guestId && m.sender && m.sender !== room.guestId) {
            netSend({ type: 'FULL', target: m.sender });
            break;
          }
          if (m.team) oppTeam = sanitizeTeam(m.team);
          if (!room.connected) {
            room.connected = true;
            room.guestId = m.sender || '';
            room.oppName = sanitizeName(m.name);
            netSend({ type: 'WELCOME', target: m.sender || '', name: room.myName, cfg: room.cfg, team: myTeam });
            onOpponentJoined();
          } else if (m.sender && m.sender === room.guestId) {
            // Re-send WELCOME if guest's retry arrived before WELCOME reached guest
            netSend({ type: 'WELCOME', target: m.sender, name: room.myName, cfg: room.cfg, team: myTeam });
          }
        }
        break;
      case 'WELCOME':
        if (m.team) oppTeam = sanitizeTeam(m.team);
        break;
      case 'CFG':
        room.cfg = m.cfg;
        syncLobbyUI();
        break;
      case 'START_MATCH':
        room.cfg = m.cfg;
        room.firstBatterRole = m.firstBatterRole;
        if (m.hostTeam && !room.isHost) oppTeam = sanitizeTeam(m.hostTeam);
        if (m.guestTeam && room.isHost) oppTeam = sanitizeTeam(m.guestTeam);
        startRoomMatch();
        break;
      case 'BOWL':
        receiveDelivery(m);
        break;
      case 'BALL_RESULT':
        if (myRole() === 'bowl') applyBallResult(m, false);
        break;
      case 'NEXT_INNINGS':
        if (state === 'innings') startInnings2();
        break;
      case 'REACT':
        spawnEmoji(m.emoji, false);
        break;
      case 'REMATCH_REQ':
        room.rematchOpp = true;
        if (room.rematchMine) {
          if (room.isHost) hostStartRematch();
        } else {
          $('sum-primary').textContent = 'Accept Rematch! 🔁';
          toast(`${room.oppName} wants a rematch!`);
        }
        break;
      case 'BYE':
        handleOpponentLeft();
        break;
    }
  }

  function handleOpponentLeft() {
    if (!room.active) return;
    const wasInGame = mode === 'room' && $('room-overlay').hidden;
    room.connected = false;
    room.oppName = 'Disconnected';
    clearTimers();
    stopBowlerTimer();
    if (wasInGame) {
      $('summary-overlay').hidden = false;
      $('sum-icon').textContent = '📡';
      $('sum-title').textContent = 'Opponent Left';
      $('sum-sub').textContent = 'The room connection ended.';
      $('sum-compare').style.display = 'none';
      $('sum-primary').textContent = 'Back to Home';
      $('sum-primary').onclick = () => leaveRoomToHome();
      $('sum-secondary').style.display = 'none';
      updatePill();
    } else {
      syncLobbyUI();
      showRoomErr('lobby-err', 'Opponent disconnected. Waiting for someone to join…');
    }
    toast('Opponent disconnected');
  }

  function onOpponentJoined() {
    sfx.join();
    syncLobbyUI();
    toast(`${room.oppName} joined the room!`);
  }

  function onJoinedLobby() {
    sfx.join();
    showLobby();
    toast(`Joined room ${room.code}!`);
  }

  function leaveRoomToHome() {
    if (room.active) {
      netSend({ type: 'BYE' });
    }
    clearTimers();
    stopBowlerTimer();
    closeRoomNet();
    room.active = false;
    room.code = '';
    mode = 'solo';
    state = 'idle';
    $('summary-overlay').hidden = true;
    $('room-overlay').hidden = true;
    $('home-overlay').hidden = false;
    $('sum-secondary').style.display = '';
    $('react-bar').classList.remove('show');
    $('bowl-controls').classList.remove('show');
    updatePill();
    resetMatchVars();
    hud();
  }

  function savePlayerName(n) {
    try { localStorage.setItem('toc-name', n); } catch (e) {}
  }

  // ---------- UI HELPERS ----------
  function showRoomErr(id, msg) {
    const el = $(id);
    el.textContent = msg;
    el.hidden = false;
  }
  function hideRoomErr() {
    $('room-err').hidden = true;
    $('lobby-err').hidden = true;
  }

  function showLobby() {
    hideRoomErr();
    $('room-setup').style.display = 'none';
    $('room-lobby').style.display = 'flex';
    $('room-panel-title').textContent = room.isHost ? 'Room Lobby (Host)' : 'Room Lobby';
    $('lobby-code').textContent = room.code;
    const badge = $('lobby-net-badge');
    if (room.transport === 'server') {
      badge.textContent = '● Live Room Server';
      badge.className = 'conn-badge';
    } else if (room.transport === 'local') {
      badge.textContent = '● Local Tabs';
      badge.className = 'conn-badge local';
    } else {
      badge.textContent = '● Live Online';
      badge.className = 'conn-badge';
    }
    syncLobbyUI();
  }

  function syncLobbyUI() {
    const hostName = room.isHost ? room.myName : room.oppName;
    const guestName = room.isHost ? (room.connected ? room.oppName : 'Waiting…') : room.myName;
    $('slot-host-name').textContent = hostName;
    $('slot-guest-name').textContent = guestName;
    $('slot-host').classList.toggle('ready', true);
    $('slot-guest').classList.toggle('ready', room.connected);
    $('slot-guest-state').textContent = room.connected ? 'Joined · Ready' : 'Share code';
    $('slot-guest-state').classList.toggle('pulse', !room.connected);

    // Sync config chips
    document.querySelectorAll('#cfg-overs .chip').forEach(b => {
      b.classList.toggle('active', +b.dataset.v === room.cfg.overs);
      b.disabled = !room.isHost;
    });
    document.querySelectorAll('#cfg-wkts .chip').forEach(b => {
      b.classList.toggle('active', +b.dataset.v === room.cfg.wickets);
      b.disabled = !room.isHost;
    });
    document.querySelectorAll('#cfg-first .chip').forEach(b => {
      b.classList.toggle('active', b.dataset.v === room.cfg.first);
      b.disabled = !room.isHost;
    });

    const btn = $('btn-start-room');
    if (room.isHost) {
      btn.disabled = !room.connected;
      btn.textContent = room.connected ? '🏏 Start Match' : 'Waiting for opponent…';
    } else {
      btn.disabled = true;
      btn.textContent = 'Waiting for host to start…';
    }
  }

  function updatePill() {
    const dot = $('conn-dot');
    const txt = $('pill-text');
    if (mode === 'solo') {
      dot.className = 'dot';
      txt.innerHTML = `Quick Chase · Random`;
    } else {
      dot.className = room.connected ? 'dot' : 'dot off';
      const r = myRole();
      const tag = `<span class="role-tag ${r === 'bowl' ? 'bowl' : ''}">${r === 'bat' ? 'BAT' : 'BOWL'}</span>`;
      txt.innerHTML = `Room ${room.code} ${tag}`;
    }
  }

  function setStatus(msg, cls = '') {
    const el = $('status-bar');
    el.textContent = msg;
    el.className = cls;
  }

  function hud() {
    const mb = maxBalls(), mw = maxWkts();
    const gVal = goal();
    const bTeam = battingTeam(), blTeam = bowlingTeam();
    if (mode === 'solo') {
      $('sb-title').textContent = `${bTeam.code} vs ${blTeam.code}`;
    } else {
      $('sb-title').textContent = `${bTeam.code} (${batterName()})`;
    }
    $('sb-score').textContent = `${runs}/${wk}`;
    $('sb-overs').textContent = `${Math.floor(balls / 6)}.${balls % 6} / ${Math.floor(mb / 6)} ov`;

    if (gVal === Infinity) {
      $('sb-mid-label').textContent = 'Target';
      $('sb-need').textContent = 'SET';
      $('sb-rrr').textContent = balls ? `RR ${(runs * 6 / balls).toFixed(1)}` : '1st Inn';
    } else {
      const need = Math.max(0, gVal - runs);
      const left = Math.max(0, mb - balls);
      $('sb-mid-label').textContent = 'Need';
      $('sb-need').textContent = need;
      $('sb-rrr').textContent = left > 0 ? `RRR ${(need * 6 / left).toFixed(1)}` : '—';
    }
    $('sb-balls').textContent = Math.max(0, mb - balls);
    $('sb-wkts').textContent = `${Math.max(0, mw - wk)} wkts left`;

    // Live batters & bowler strip
    const sCard = batCard[strikerIdx];
    const nsCard = batCard[nonStrikerIdx];
    const bIdx = currentBowlerIdx(blTeam);
    const bowlP = blTeam.players[bIdx] || { name: 'Bowler' };
    // Use crisp compact surname for players strip on narrow mobile screens
    const shortBat = n => n.replace(/\s*\(C\)$/, '').split(' ').slice(-1)[0];
    if (sCard && nsCard) {
      $('ps-bat1').innerHTML = `<b>${escHtml(shortBat(sCard.name))}*</b> ${sCard.runs}(${sCard.balls})`;
      $('ps-bat2').textContent = `${shortBat(nsCard.name)} ${nsCard.runs}(${nsCard.balls})`;
      $('ps-bowl').textContent = `🎯 ${shortBat(bowlP.name)}`;
    }
    updatePill();
  }

  function renderBallPills() {
    const row = $('balls-row');
    row.innerHTML = '';
    history.forEach((item, idx) => {
      if (idx > 0 && idx % 6 === 0) {
        const sep = document.createElement('span');
        sep.className = 'over-sep';
        row.appendChild(sep);
      }
      const p = document.createElement('span');
      p.className = 'ball-pill ' + (item.out ? 'w' : item.runs === 6 ? 'six' : item.runs === 4 ? 'four' : item.runs > 0 ? 'run' : '');
      p.textContent = item.out ? 'W' : item.runs;
      row.appendChild(p);
    });
  }

  function resetInningsVars() {
    clearTimers();
    stopBowlerTimer();
    runs = 0; wk = 0; balls = 0;
    boundaries = { f: 0, s: 0 };
    history = [];
    deliv = null;
    shot = null;
    banner = null;
    bowledAnim = null;
    trail = [];
    runPlay = null;
    waitingResult = false;
    lastMissedSeq = -1;
    const bt = battingTeam();
    batCard = bt.players.map((pl, idx) => ({
      name: pl.name + (idx === bt.captain ? ' (C)' : ''),
      role: pl.role,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      outText: idx < 2 ? 'not out' : '',
      batted: idx < 2
    }));
    strikerIdx = 0;
    nonStrikerIdx = 1;
    nextBatIdx = 2;
    renderBallPills();
    hud();
  }

  function resetMatchVars() {
    inn = 1;
    firstInningsScore = 0;
    p1Stats = null;
    p2Stats = null;
    delivSeq = 0;
    lastResultSeq = -1;
    lastReceivedBowlSeq = -1;
    resetInningsVars();
  }

  function updateControlsVisibility() {
    $('react-bar').classList.toggle('show', mode === 'room');
    const showBowl = mode === 'room' && myRole() === 'bowl' && state === 'choosing';
    $('bowl-controls').classList.toggle('show', showBowl);
    const isBattingTurn = mode !== 'room' || myRole() === 'bat';
    const showBat = isBattingTurn && (state === 'wait' || state === 'ball' || state === 'choosing');
    $('bat-controls').classList.toggle('show', showBat);
  }

  function updateActionBtn() {
    const btn = $('action-btn');
    btn.disabled = false;
    btn.className = '';
    if (mode === 'room') {
      const r = myRole();
      if (state === 'choosing') {
        if (r === 'bowl') {
          btn.textContent = '🎯 Bowl Ball';
          btn.className = 'bowl-mode';
        } else {
          btn.textContent = `Waiting for ${bowlerName()}…`;
          btn.disabled = true;
        }
      } else if (state === 'ball') {
        if (r === 'bat') {
          btn.textContent = '🏏 SWING!';
        } else {
          btn.textContent = 'Delivery in flight…';
          btn.disabled = true;
        }
      } else if (state === 'running' && r === 'bat' && runPlay) {
        btn.className = 'run-mode';
        const nextR = runPlay.completedRuns + (runPlay.running ? 2 : 1);
        btn.textContent = runPlay.queuedExtra ? `🏃 Running for ${runPlay.completedRuns + 2}…` : (nextR === 1 ? '🏃 TAKE RUN!' : `🏃 RUN! (Go for ${Math.min(4, nextR)})`);
        btn.disabled = runPlay.completedRuns >= 4 || (runPlay.running && runPlay.queuedExtra) || runPlay.phase === 'done' || runPlay.phase === 'settle';
      } else {
        btn.textContent = r === 'bat' ? 'Get Ready…' : 'Next Ball…';
        btn.disabled = true;
      }
      return;
    }

    // Solo
    if (state === 'idle') {
      btn.className = 'gold-mode';
      btn.textContent = `Start Chase (${targetRuns} in 12)`;
    } else if (state === 'ball') {
      btn.textContent = '🏏 SWING!';
    } else if (state === 'running' && runPlay) {
      btn.className = 'run-mode';
      const nextR = runPlay.completedRuns + (runPlay.running ? 2 : 1);
      btn.textContent = runPlay.queuedExtra ? `🏃 Running for ${runPlay.completedRuns + 2}…` : (nextR === 1 ? '🏃 TAKE RUN!' : `🏃 RUN! (Go for ${Math.min(4, nextR)})`);
      btn.disabled = runPlay.completedRuns >= 4 || (runPlay.running && runPlay.queuedExtra) || runPlay.phase === 'done' || runPlay.phase === 'settle';
    } else {
      btn.textContent = 'Watch…';
      btn.disabled = true;
    }
  }

  // ---------- HOME & ROOM BUTTON EVENTS ----------
  $('btn-home').addEventListener('click', () => {
    sfx.click();
    if (mode === 'room' && room.active) {
      if (confirm('Leave the current multiplayer room?')) leaveRoomToHome();
      return;
    }
    clearTimers();
    state = 'idle';
    $('summary-overlay').hidden = true;
    $('home-overlay').hidden = false;
  });

  // Clicking Play Solo opens Create Your Team (pick 11 from 15 or write custom) first!
  $('pick-solo').addEventListener('click', () => {
    sfx.click();
    openTeamBuilderForSolo();
  });

  // ---------- 15-PLAYER POOL -> PLAYING XI TEAM BUILDER ----------
  let draftTeam = null;
  let customRole = 'BAT';

  function startSoloMatchWithTeam() {
    mode = 'solo';
    oppTeam = makeRandomTeam(OPP_PRESETS.filter(p => p.color !== myTeam.color)[Math.floor(Math.random() * (OPP_PRESETS.length - 1))] || OPP_PRESETS[1]);
    rollRandomChallenge();
    resetMatchVars();
    state = 'idle';
    $('home-overlay').hidden = true;
    $('team-overlay').hidden = true;
    setStatus(`${myTeam.code} vs ${oppTeam.code}: chase ${targetRuns} with ${maxW} wkt${maxW === 1 ? '' : 's'}!`, 'gold');
    updateControlsVisibility();
    updateActionBtn();
    hud();
  }

  function syncTeamCounters() {
    const n = draftTeam.players.length;
    const cnt = $('squad-count');
    cnt.textContent = `${n}/11 XI`;
    cnt.classList.toggle('warn', n !== 11);
    $('xi-tab-num').textContent = n;
    const btn = $('btn-save-team');
    btn.textContent = n === 11 ? '🏏 Start Match (11/11)' : `Select ${11 - n} more (${n}/11)`;
    btn.disabled = n !== 11;
  }

  function renderPoolGrid() {
    const poolEl = $('pool-list');
    poolEl.innerHTML = '';
    const selectedNames = new Set(draftTeam.players.map(p => p.name.toLowerCase()));
    squadPool.forEach((pl) => {
      const isSel = selectedNames.has(pl.name.toLowerCase());
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pool-card' + (isSel ? ' selected' : '');
      btn.innerHTML = `<span class="pname">${isSel ? '✓ ' : ''}${escHtml(pl.name)}</span><span class="prole ${pl.role}">${pl.role}</span>`;
      btn.addEventListener('click', () => {
        sfx.click();
        const idx = draftTeam.players.findIndex(p => p.name.toLowerCase() === pl.name.toLowerCase());
        if (idx >= 0) {
          draftTeam.players.splice(idx, 1);
          if (draftTeam.captain >= draftTeam.players.length) draftTeam.captain = 0;
        } else {
          if (draftTeam.players.length >= 11) {
            toast('Already 11 selected! Remove one first.');
            return;
          }
          draftTeam.players.push({ name: pl.name, role: pl.role });
        }
        renderPoolGrid();
        renderXiList();
        syncTeamCounters();
      });
      poolEl.appendChild(btn);
    });
  }

  function renderXiList() {
    const list = $('squad-list');
    list.innerHTML = '';
    draftTeam.players.forEach((pl, i) => {
      const row = document.createElement('div');
      row.className = 'squad-row';
      row.innerHTML = `
        <span class="sq-num">${i + 1}</span>
        <input class="sq-name" maxlength="14" value="${escHtml(pl.name)}" data-i="${i}" aria-label="Player ${i + 1} name">
        <button class="role-chip ${pl.role}" data-i="${i}" title="Tap to change role">${pl.role}</button>
        <button class="cap-btn ${draftTeam.captain === i ? 'active' : ''}" data-i="${i}" title="Set Captain">★</button>
      `;
      list.appendChild(row);
    });
    list.querySelectorAll('.sq-name').forEach(inp => {
      inp.addEventListener('input', e => {
        draftTeam.players[+e.target.dataset.i].name = e.target.value;
      });
    });
    list.querySelectorAll('.role-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.click();
        const i = +btn.dataset.i;
        const next = ROLES[(ROLES.indexOf(draftTeam.players[i].role) + 1) % ROLES.length];
        draftTeam.players[i].role = next;
        btn.textContent = next;
        btn.className = `role-chip ${next}`;
      });
    });
    list.querySelectorAll('.cap-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.click();
        draftTeam.captain = +btn.dataset.i;
        list.querySelectorAll('.cap-btn').forEach((b, j) => b.classList.toggle('active', j === draftTeam.captain));
      });
    });
  }

  function renderTeamEditor() {
    $('team-name-in').value = draftTeam.name;
    $('team-code-in').value = draftTeam.code;
    document.querySelectorAll('#kit-colors .kit-swatch').forEach(sw => {
      sw.classList.toggle('active', sw.dataset.col.toLowerCase() === draftTeam.color.toLowerCase());
    });
    renderPoolGrid();
    renderXiList();
    syncTeamCounters();
  }

  function openTeamBuilderForSolo() {
    draftTeam = sanitizeTeam(JSON.parse(JSON.stringify(myTeam)));
    // Ensure any previously written custom players also appear in the pool
    draftTeam.players.forEach(p => {
      if (!squadPool.some(q => q.name.toLowerCase() === p.name.toLowerCase())) {
        squadPool.unshift({ name: p.name, role: p.role });
      }
    });
    // Default to Select (15) tab
    document.querySelectorAll('[data-ttab]').forEach(b => b.classList.toggle('active', b.dataset.ttab === 'pool'));
    $('ttab-pool').style.display = 'flex';
    $('ttab-xi').style.display = 'none';
    renderTeamEditor();
    $('team-overlay').hidden = false;
  }

  document.querySelectorAll('[data-ttab]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.click();
      document.querySelectorAll('[data-ttab]').forEach(b => b.classList.toggle('active', b === btn));
      const isPool = btn.dataset.ttab === 'pool';
      $('ttab-pool').style.display = isPool ? 'flex' : 'none';
      $('ttab-xi').style.display = isPool ? 'none' : 'flex';
      if (isPool) renderPoolGrid(); else renderXiList();
    });
  });

  $('custom-pl-role').addEventListener('click', () => {
    sfx.click();
    customRole = ROLES[(ROLES.indexOf(customRole) + 1) % ROLES.length];
    $('custom-pl-role').textContent = customRole;
    $('custom-pl-role').className = `role-chip ${customRole}`;
  });

  function addCustomPlayer() {
    const raw = $('custom-pl-name').value.trim().slice(0, 14);
    if (!raw) { toast('Write a player name first!'); return; }
    sfx.click();
    if (!squadPool.some(p => p.name.toLowerCase() === raw.toLowerCase())) {
      squadPool.unshift({ name: raw, role: customRole });
    }
    if (!draftTeam.players.some(p => p.name.toLowerCase() === raw.toLowerCase())) {
      if (draftTeam.players.length >= 11) {
        draftTeam.players.pop(); // swap out last player so adding feels effortless
        toast(`Added ${raw} (replaced #11)!`);
      } else {
        toast(`Added ${raw} to Playing XI!`);
      }
      draftTeam.players.push({ name: raw, role: customRole });
    }
    $('custom-pl-name').value = '';
    renderPoolGrid();
    renderXiList();
    syncTeamCounters();
  }
  $('btn-add-custom').addEventListener('click', addCustomPlayer);
  $('custom-pl-name').addEventListener('keydown', e => { if (e.key === 'Enter') addCustomPlayer(); });

  $('team-close').addEventListener('click', () => { sfx.click(); $('team-overlay').hidden = true; });
  $('team-name-in').addEventListener('input', e => {
    draftTeam.name = e.target.value;
    const auto = e.target.value.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase();
    if (auto.length === 3 && !$('team-code-in').dataset.edited) {
      draftTeam.code = auto;
      $('team-code-in').value = auto;
    }
  });
  $('team-code-in').addEventListener('input', e => {
    e.target.dataset.edited = '1';
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    draftTeam.code = e.target.value;
  });
  document.querySelectorAll('#kit-colors .kit-swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      sfx.click();
      draftTeam.color = sw.dataset.col;
      document.querySelectorAll('#kit-colors .kit-swatch').forEach(b => b.classList.toggle('active', b === sw));
    });
  });
  $('btn-rand-team').addEventListener('click', () => {
    sfx.click();
    const picked = squadPool.slice().sort(() => Math.random() - 0.5).slice(0, 11);
    draftTeam.players = picked.map(p => ({ name: p.name, role: p.role }));
    draftTeam.captain = 0;
    renderTeamEditor();
    toast('🎲 Picked 11 players randomly!');
  });
  $('btn-reset-team').addEventListener('click', () => {
    sfx.click();
    squadPool = PLAYER_POOL_15.map(p => ({ name: p.name, role: p.role }));
    draftTeam = defaultTeam();
    delete $('team-code-in').dataset.edited;
    renderTeamEditor();
  });
  $('btn-save-team').addEventListener('click', () => {
    if (draftTeam.players.length !== 11) {
      toast(`Please select ${11 - draftTeam.players.length} more player(s)!`);
      return;
    }
    sfx.click();
    saveMyTeam(draftTeam);
    startSoloMatchWithTeam();
  });

  $('pick-room').addEventListener('click', () => {
    sfx.click();
    $('room-overlay').hidden = false;
    $('room-setup').style.display = 'flex';
    $('room-lobby').style.display = 'none';
    $('room-panel-title').textContent = 'Multiplayer Room';
    hideRoomErr();
  });

  $('room-close').addEventListener('click', () => {
    sfx.click();
    if (room.active && $('room-lobby').style.display !== 'none') {
      leaveRoomToHome();
      return;
    }
    $('room-overlay').hidden = true;
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.click();
      hideRoomErr();
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      const isCreate = btn.dataset.tab === 'create';
      $('tab-create').style.display = isCreate ? 'flex' : 'none';
      $('tab-join').style.display = isCreate ? 'none' : 'flex';
      if (!isCreate) setTimeout(() => $('join-code').focus(), 60);
    });
  });

  $('btn-create-room').addEventListener('click', () => { sfx.click(); createRoom(); });
  $('btn-join-room').addEventListener('click', () => { sfx.click(); joinRoom(); });
  $('join-code').addEventListener('input', e => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  });
  $('join-code').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom(); });

  $('btn-copy-code').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(room.code); toast(`Copied code: ${room.code}`); }
    catch (e) { toast(`Room code: ${room.code}`); }
    sfx.click();
  });

  $('btn-copy-link').addEventListener('click', async () => {
    let text = room.code;
    if (location.protocol.startsWith('http')) {
      const url = new URL(location.href);
      url.searchParams.set('room', room.code);
      text = url.toString();
      try { await navigator.clipboard.writeText(text); toast('Invite link copied!'); }
      catch (e) { toast(`Share code: ${room.code}`); }
    } else {
      try { await navigator.clipboard.writeText(room.code); toast('Code copied! Send HTML file + code'); }
      catch (e) { toast(`Share code: ${room.code}`); }
    }
    sfx.click();
  });

  $('btn-leave-room').addEventListener('click', () => { sfx.click(); leaveRoomToHome(); });

  // Lobby settings (Host only)
  function bindCfgGroup(id, key) {
    document.querySelectorAll(`#${id} .chip`).forEach(ch => {
      ch.addEventListener('click', () => {
        if (!room.isHost) return;
        sfx.click();
        room.cfg[key] = key === 'first' ? ch.dataset.v : +ch.dataset.v;
        syncLobbyUI();
        netSend({ type: 'CFG', cfg: room.cfg });
      });
    });
  }
  bindCfgGroup('cfg-overs', 'overs');
  bindCfgGroup('cfg-wkts', 'wickets');
  bindCfgGroup('cfg-first', 'first');

  $('btn-start-room').addEventListener('click', () => {
    if (!room.isHost || !room.connected) return;
    sfx.click();
    let fb = room.cfg.first;
    if (fb === 'toss') fb = Math.random() < 0.5 ? 'host' : 'guest';
    room.firstBatterRole = fb;
    netSend({ type: 'START_MATCH', cfg: room.cfg, firstBatterRole: fb, hostTeam: myTeam });
    startRoomMatch();
  });

  // Bowl type selector
  document.querySelectorAll('.btype').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.click();
      selectedType = btn.dataset.t;
      document.querySelectorAll('.btype').forEach(b => b.classList.toggle('active', b === btn));
    });
  });

  // Quick emoji reactions
  document.querySelectorAll('.react-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const emoji = btn.dataset.e;
      spawnEmoji(emoji, true);
      netSend({ type: 'REACT', emoji });
      sfx.click();
    });
  });

  function spawnEmoji(emoji, self) {
    const el = document.createElement('div');
    el.className = 'float-emoji';
    el.textContent = emoji;
    el.style.left = (self ? 20 + Math.random() * 25 : 55 + Math.random() * 25) + '%';
    $('fx-layer').appendChild(el);
    setTimeout(() => el.remove(), 1900);
  }

  // ---------- MATCH FLOW ----------
  function startRoomMatch() {
    mode = 'room';
    room.rematchMine = false;
    room.rematchOpp = false;
    $('home-overlay').hidden = true;
    $('room-overlay').hidden = true;
    $('summary-overlay').hidden = true;
    resetMatchVars();
    enterNextBall();
  }

  function hostStartRematch() {
    const prevFirst = room.firstBatterRole;
    const nextFirst = prevFirst === 'host' ? 'guest' : 'host';
    room.firstBatterRole = nextFirst;
    netSend({ type: 'START_MATCH', cfg: room.cfg, firstBatterRole: nextFirst, hostTeam: myTeam });
    startRoomMatch();
  }

  function enterNextBall() {
    clearTimers();
    stopBowlerTimer();
    shot = null;
    banner = null;
    bowledAnim = null;
    trail = [];
    waitingResult = false;
    hud();

    if (mode === 'room') {
      state = 'choosing';
      updateControlsVisibility();
      updateActionBtn();
      if (myRole() === 'bowl') {
        setStatus(`Your turn to bowl to ${batterName()}!`, 'cyan');
        startBowlerTimer();
      } else {
        setStatus(`${bowlerName()} is choosing a delivery…`);
      }
      return;
    }

    // Solo / Local auto-bowl
    state = 'wait';
    updateControlsVisibility();
    updateActionBtn();
    setStatus('Bowler running in…');
    after(() => launchLocalDelivery(), 680);
  }

  function startBowlerTimer() {
    stopBowlerTimer();
    bowlerSecsLeft = 8;
    $('bowl-timer').textContent = `${bowlerSecsLeft}s`;
    bowlerCountdownId = setInterval(() => {
      bowlerSecsLeft--;
      $('bowl-timer').textContent = `${Math.max(0, bowlerSecsLeft)}s`;
      if (bowlerSecsLeft <= 0) {
        stopBowlerTimer();
        if (mode === 'room' && myRole() === 'bowl' && state === 'choosing') {
          sendBowl();
        }
      }
    }, 1000);
  }

  function stopBowlerTimer() {
    if (bowlerCountdownId) { clearInterval(bowlerCountdownId); bowlerCountdownId = null; }
  }

  function sendBowl() {
    if (mode !== 'room' || myRole() !== 'bowl' || state !== 'choosing') return;
    stopBowlerTimer();
    const type = selectedType || 'fast';
    const spec = DELIVERY_SPECS[type];
    let line = parseFloat($('line-slider').value) || 0;
    if (type === 'yorker') line = Math.max(-0.4, Math.min(0.4, line));
    const swingDir = line >= 0 ? -1 : 1;
    const dur = Math.round(spec.baseDur + (Math.random() - 0.5) * 140);
    const seq = ++delivSeq;
    const msg = {
      type: 'BOWL',
      inn,
      dType: type,
      line,
      swing: spec.swing * swingDir,
      bounce: spec.bounce,
      dur,
      seq
    };
    netSend(msg);
    receiveDelivery(msg);
  }

  function launchLocalDelivery() {
    const types = ['fast', 'swing', 'slow', 'yorker'];
    const dType = types[Math.floor(Math.random() * types.length)];
    const spec = DELIVERY_SPECS[dType];
    const speedFactor = 0.84 + Math.random() * 0.14;
    const dur = Math.round(spec.baseDur * speedFactor + (Math.random() - 0.5) * 130);
    const line = dType === 'yorker' ? (Math.random() * 0.7 - 0.35) : (Math.random() * 1.5 - 0.75);
    const swing = spec.swing * (Math.random() < 0.5 ? -1 : 1);
    receiveDelivery({ dType, line, swing, bounce: spec.bounce, dur, seq: ++delivSeq });
  }

  function receiveDelivery(m) {
    // Handle Innings-2 Ball 1 arriving slightly before our innings-break timer completes!
    if (mode === 'room' && typeof m.inn === 'number') {
      if (m.inn === 2 && state === 'innings') {
        startInnings2();
      } else if (m.inn < inn) {
        return; // ignore stale delivery from previous innings
      }
    }
    // Prevent duplicate/stale deliveries and cancel any leftover Ball N-1 transition timer!
    if (mode === 'room' && typeof m.seq === 'number') {
      if (m.seq <= lastReceivedBowlSeq) return;
      lastReceivedBowlSeq = m.seq;
    }
    clearTimers();
    stopBowlerTimer();
    const now = performance.now();
    deliv = {
      t0: now,
      dur: m.dur,
      line: m.line,
      swing: m.swing,
      bounce: m.bounce || 0.54,
      type: m.dType || 'fast',
      bounced: false,
      seq: m.seq
    };
    if (typeof m.seq === 'number' && m.seq > delivSeq) delivSeq = m.seq;
    shot = null;
    banner = null;
    bowledAnim = null;
    trail = [];
    runPlay = null;
    waitingResult = false;
    state = 'ball';
    updateControlsVisibility();
    updateActionBtn();
    const lbl = (DELIVERY_SPECS[deliv.type] || DELIVERY_SPECS.fast).label;
    if (mode === 'room' && myRole() === 'bowl') {
      setStatus(`${lbl} ball bowled! Watching ${batterName()}…`);
    } else {
      setStatus(`${lbl} ball! Time your swing at the white line!`);
    }
  }

  // ---------- BATTING INPUT & SCORING ----------
  function triggerAction() {
    if (!$('home-overlay').hidden || !$('room-overlay').hidden || !$('summary-overlay').hidden) return;
    ensureAudio();

    if (mode === 'room') {
      if (state === 'choosing' && myRole() === 'bowl') {
        sfx.click();
        sendBowl();
        return;
      }
      if (state === 'ball' && myRole() === 'bat') {
        swingNow();
        return;
      }
      if (state === 'running' && myRole() === 'bat') {
        callExtraRun();
        return;
      }
      return;
    }

    // Solo
    if (state === 'idle') {
      sfx.click();
      resetInningsVars();
      enterNextBall();
      return;
    }
    if (state === 'ball') {
      swingNow();
      return;
    }
    if (state === 'running') {
      callExtraRun();
    }
  }

  // Shared REAL-SCALE large stadium ground (huge outfield + red-blue boundary; camera crops tightly to pitch at rest!)
  function getGroundGeom(W, H) {
    const m = W / 2;
    const ms = Math.min(1.04, Math.max(0.74, W / 390));
    const standH = H * 0.048;
    const playTop = Math.max(standH + 8, H * (W < 520 ? 0.145 : 0.155));
    const playBot = H * (W < 520 ? 0.845 : 0.86);
    const bPad = Math.max(8, Math.round(W * 0.024));
    const baseRy = ((playBot + 4) - (playTop + 2)) / 2;
    const bCenterY = (playTop + 2) + baseRy;

    // Pitch stays fixed to crisp real-life screen proportions
    const pitchW = Math.min(112, W * 0.29);
    const hitY = bCenterY + baseRy * 0.38;
    const bowlerRelY = bCenterY - baseRy * 0.38;
    const topCreaseY = bowlerRelY + 6;
    const pTop = bowlerRelY - baseRy * 0.13;
    const pBot = hitY + baseRy * 0.27;
    const pitchLen = pBot - pTop;
    const nearStumpsY = hitY + baseRy * 0.16;
    const wkY = hitY + baseRy * 0.25;

    // MUCH BIGGER realistic outfield (like a real cricket stadium — ~2.5× larger than the screen!)
    const bRx = Math.round(Math.max(W * 1.18, pitchW * 4.2));
    const bRy = Math.round(Math.max(H * 0.85, pitchLen * 2.0));
    const bLeft = m - bRx;
    const bTop = bCenterY - bRy;
    const bW = bRx * 2;
    const bH = bRy * 2;
    const bRad = Math.min(bW * 0.14, bH * 0.10);
    const worldPad = 140;
    const wLeft = bLeft - worldPad;
    const wTop = bTop - worldPad;
    const wW = bW + worldPad * 2;
    const wH = bH + worldPad * 2;

    return {
      m, ms, standH, playTop, playBot,
      bLeft, bTop, bW, bH, bRad, bCenterY, bRx, bRy,
      wLeft, wTop, wW, wH,
      hitY, bowlerRelY, topCreaseY, pTop, pBot, nearStumpsY, wkY, pitchW
    };
  }

  function pointInBoundary(angle, distRatio) {
    const W = getCanvasW(), H = getCanvasH();
    const g0 = getGroundGeom(W, H);
    const d = Math.max(0.18, Math.min(0.88, distRatio)); // STRICTLY BEFORE circular boundary rope!
    const px = g0.m + Math.cos(angle) * g0.bRx * d;
    const py = g0.bCenterY + Math.sin(angle) * g0.bRy * d;
    return [px / W, py / H];
  }

  function pointAtBoundary(angle, distRatio) {
    const W = getCanvasW(), H = getCanvasH();
    const g0 = getGroundGeom(W, H);
    const px = g0.m + Math.cos(angle) * g0.bRx * distRatio;
    const py = g0.bCenterY + Math.sin(angle) * g0.bRy * distRatio;
    return [px / W, py / H];
  }

  // Realistic 9-fielder spread across the large stadium (inner 30-yd ring + deep boundary riders!)
  const F_ANGLES = [
    [1.15, 0.34], // Short Third / Slip (inside ring)
    [2.85, 0.50], // Point (edge of 30-yd ring)
    [3.42, 0.62], // Deep Cover
    [3.92, 0.44], // Mid-Off (inside ring)
    [5.50, 0.44], // Mid-On (inside ring)
    [6.02, 0.62], // Deep Mid-Wicket
    [0.29, 0.50], // Square Leg (edge of 30-yd ring)
    [4.12, 0.84], // Long Off (deep near red-blue boundary)
    [5.30, 0.84]  // Long On (deep near red-blue boundary)
  ];

  function pickCricketShot(dir, loft, isBoundary) {
    if (loft) {
      if (dir === 'off') return isBoundary ? (Math.random() < 0.5 ? 'INSIDE-OUT' : 'LOFTED COVER') : 'UPPER CUT';
      if (dir === 'leg') return isBoundary ? (Math.random() < 0.5 ? 'PULL SHOT' : 'SLOG SWEEP') : 'HOICK';
      return isBoundary ? (Math.random() < 0.5 ? 'LOFTED DRIVE' : 'HELICOPTER') : 'LOFTED SHOT';
    }
    if (dir === 'off') return Math.random() < 0.5 ? 'COVER DRIVE' : 'SQUARE CUT';
    if (dir === 'leg') return Math.random() < 0.5 ? 'FLICK SHOT' : 'ON DRIVE';
    return Math.random() < 0.5 ? 'STRAIGHT DRIVE' : 'PUNCH DRIVE';
  }

  function shotAngleForDir(dir) {
    if (dir === 'off') return 2.95 + Math.random() * 0.95; // Left / Off-side (Point, Cover, Long Off)
    if (dir === 'leg') return 5.45 + Math.random() * 0.85; // Right / Leg-side (Mid-wicket, Square Leg, Fine Leg)
    return 4.35 + Math.random() * 0.72;                    // Straight past bowler
  }

  function swingNow() {
    if (!deliv || state !== 'ball') return;
    const now = performance.now();
    const err = now - deliv.t0 - deliv.dur;
    const a = Math.abs(err);
    swingAt = now;
    sfx.swing();

    // Real cricket line-matching bonus: playing OFF to off-side ball / LEG to leg-side ball rewards timing!
    const line = deliv.line || 0;
    const lineBonus =
      (shotDir === 'off' && line < -0.22) || (shotDir === 'leg' && line > 0.22) || (shotDir === 'str' && Math.abs(line) <= 0.3)
        ? 7
        : ((shotDir === 'off' && line > 0.35) || (shotDir === 'leg' && line < -0.35))
          ? -6
          : 0;
    const effA = Math.max(0, a - lineBonus);

    let res;
    const seq = deliv.seq;
    const ang = shotAngleForDir(shotDir);
    const fIdx = shotDir === 'off' ? (Math.random() < 0.5 ? 1 : 2) : shotDir === 'leg' ? (Math.random() < 0.5 ? 5 : 6) : (Math.random() < 0.5 ? 3 : 4);
    const [fAng, fDist] = F_ANGLES[fIdx] || [3.5, 0.65];

    if (!shotLoft) {
      // GROUNDED SHOT MODE — authentic carpet-skimming drives & cuts that race for FOUR!
      if (effA <= 62) {
        swingPower = 0.85;
        const shotName = pickCricketShot(shotDir, false, true);
        const oneBounce = effA <= 24 && Math.random() < 0.22;
        res = {
          seq, runs: 4, out: false,
          grounded: !oneBounce,
          oneBounce,
          shotName,
          label: shotName,
          msg: oneBounce
            ? `${shotName}! One bounce and over the rope — FOUR!`
            : `${shotName}! Screams along the carpet for FOUR!`,
          cls: 'good',
          to: pointAtBoundary(ang, 1.04),
          fieldIdx: fIdx,
          chase: 0.72
        };
      } else if (effA <= 108) {
        swingPower = 0.6;
        const shotName = pickCricketShot(shotDir, false, false);
        // Real cricket thriller: well-placed gap shots sometimes beat the diving fielder to the boundary!
        if (Math.random() < 0.38) {
          res = {
            seq, runs: 4, out: false,
            grounded: true,
            oneBounce: false,
            shotName,
            label: shotName,
            msg: `${shotName} splits the gap and races away — FOUR!`,
            cls: 'good',
            to: pointAtBoundary(ang, 1.04),
            fieldIdx: fIdx,
            chase: 0.88
          };
        } else {
          const gapDist = 0.68 + Math.random() * 0.17;
          const landPt = pointInBoundary(ang, gapDist);
          startRunningPlay(seq, landPt, fIdx, shotName, `${shotName} in the gap! Tap RUN to sprint.`, 1920);
          return;
        }
      } else if (effA <= 165) {
        swingPower = 0.32;
        const caught = Math.random() < (deliv.type === 'slow' ? 0.30 : 0.22); // Grounded = safer!
        if (caught) {
          res = { seq, runs: 0, out: 'catch', label: 'OUT!', msg: 'Chipped gently to the fielder — CAUGHT!', cls: 'bad', to: pointInBoundary(fAng, fDist), fieldIdx: fIdx, chase: 0.95 };
        } else {
          const nearDist = Math.max(0.36, Math.min(0.64, fDist - 0.04 + Math.random() * 0.1));
          const nearPt = pointInBoundary(ang, nearDist);
          startRunningPlay(seq, nearPt, fIdx, 'SOFT PUSH', 'Dropped safely inside! Tap RUN for a quick single.', 1420);
          return;
        }
      } else {
        swingPower = 0.15;
        res = buildMissResult(err < 0 ? 'Too early' : 'Too late', seq);
      }
    } else {
      // LOFTED SHOT MODE — power hitting for SIXes & aerial boundaries (higher catch risk!)
      if (effA <= 36) {
        swingPower = 1;
        const shotName = pickCricketShot(shotDir, true, true);
        res = {
          seq, runs: 6, out: false,
          grounded: false,
          oneBounce: false,
          shotName,
          label: `${shotName}!`,
          msg: `CRUSHED! ${shotName} sails over the ropes for SIX!`,
          cls: 'gold',
          to: pointAtBoundary(ang, 1.18),
          fieldIdx: shotDir === 'leg' ? 8 : 7,
          chase: 0.56
        };
      } else if (effA <= 70) {
        swingPower = 0.8;
        const shotName = pickCricketShot(shotDir, true, true);
        const oneBounce = Math.random() < 0.72;
        res = {
          seq, runs: 4, out: false,
          grounded: !oneBounce,
          oneBounce,
          shotName,
          label: shotName,
          msg: oneBounce
            ? `${shotName}! One bounce past the red-blue line — FOUR!`
            : `${shotName}! Bullet flat FOUR!`,
          cls: 'good',
          to: pointAtBoundary(ang, 1.05),
          fieldIdx: fIdx,
          chase: 0.74
        };
      } else if (effA <= 108) {
        swingPower = 0.52;
        const shotName = pickCricketShot(shotDir, true, false);
        const gapDist = 0.70 + Math.random() * 0.16;
        const landPt = pointInBoundary(ang, gapDist);
        startRunningPlay(seq, landPt, fIdx, shotName, `${shotName} falls safe! Tap RUN to sprint.`, 1850);
        return;
      } else if (effA <= 165) {
        swingPower = 0.3;
        const caught = Math.random() < (deliv.type === 'slow' ? 0.66 : 0.56); // Lofted = riskier!
        if (caught) {
          res = { seq, runs: 0, out: 'catch', label: 'OUT!', msg: 'Skied high in the air — CAUGHT!', cls: 'bad', to: pointInBoundary(fAng, fDist), fieldIdx: fIdx, chase: 0.95 };
        } else {
          const nearDist = Math.max(0.38, Math.min(0.65, fDist - 0.04 + Math.random() * 0.1));
          const nearPt = pointInBoundary(ang, nearDist);
          startRunningPlay(seq, nearPt, fIdx, 'MISTIMED', 'Drops in no-man’s land! Tap RUN or hold.', 1380);
          return;
        }
      } else {
        swingPower = 0.15;
        res = buildMissResult(err < 0 ? 'Too early' : 'Too late', seq);
      }
    }

    if (mode === 'room') netSend(Object.assign({ type: 'BALL_RESULT', inn }, res));
    applyBallResult(res, true);
  }

  function startRunningPlay(seq, to, fieldIdx, label, msg, fielderTime) {
    const now = performance.now();
    sfx.bat(0.5);
    impactFlash = 1;
    spawnSparks(getCanvasW() / 2, getGroundGeom(getCanvasW(), getCanvasH()).hitY, '#fde047', 10);
    lastPopups.push({ text: label, x: 0.5, y: 0.69, t: now, color: '#a7f3d0' });
    runPlay = {
      seq,
      t0: now,
      to,
      fieldIdx,
      ballOutDur: Math.min(720, fielderTime * 0.55),
      fielderDur: fielderTime,
      throwDur: 480,
      pickupDur: 210,
      completedRuns: 0,
      running: false,
      queuedExtra: false,
      legT0: now,
      legDur: 780,
      phase: 'chase', // 'chase' | 'pickup' | 'throw' | 'settle' | 'done'
      throwT0: 0,
      throwTarget: 'wk', // 'wk' | 'stumps'
      settleT0: 0,
      isRunOut: false,
      swap: false,
      label
    };
    state = 'running';
    updateControlsVisibility();
    updateActionBtn();
    setStatus(msg, 'good');
  }

  function callExtraRun() {
    if (!runPlay || state !== 'running' || runPlay.phase === 'done' || runPlay.phase === 'settle') return;
    if (runPlay.completedRuns >= 4) return;
    sfx.click();
    if (runPlay.running) {
      if (!runPlay.queuedExtra) {
        runPlay.queuedExtra = true;
        toast(`Calling for run ${runPlay.completedRuns + 2}!`);
      }
    } else {
      runPlay.running = true;
      runPlay.queuedExtra = false;
      runPlay.legT0 = performance.now();
      toast(`Sprinting for run ${runPlay.completedRuns + 1}!`);
    }
    updateActionBtn();
  }

  function finishRunningPlay(isRunOut) {
    if (!runPlay || runPlay.phase === 'done') return;
    const rp = runPlay;
    rp.phase = 'done';
    const finalRuns = rp.completedRuns;
    const msg = isRunOut
      ? (finalRuns > 0 ? `RUN OUT going for ${finalRuns + 1}! (${finalRuns} run${finalRuns === 1 ? '' : 's'} scored)` : 'RUN OUT! Caught short of the crease!')
      : (finalRuns === 0 ? 'Held crease — dot ball.' : finalRuns >= 3 ? `Awesome running! ${finalRuns} runs!` : finalRuns === 2 ? 'Quick running — 2 runs!' : 'Safe! 1 run.');
    const res = {
      seq: rp.seq,
      runs: finalRuns,
      out: isRunOut ? 'runout' : false,
      label: isRunOut ? 'RUN OUT!' : (finalRuns === 0 ? 'DOT' : `${finalRuns} RUN${finalRuns === 1 ? '' : 'S'}!`),
      msg,
      cls: isRunOut ? 'bad' : finalRuns >= 2 ? 'good' : '',
      to: rp.to,
      fieldIdx: rp.fieldIdx,
      chase: 0.95,
      fromRun: true
    };
    runPlay = null;
    if (mode === 'room') netSend(Object.assign({ type: 'BALL_RESULT', inn }, res));
    applyBallResult(res, true);
  }

  function buildMissResult(why, seq) {
    const threshold = deliv && deliv.type === 'yorker' ? 0.66 : 0.56;
    const hitStumps = deliv && Math.abs(deliv.line + deliv.swing * 0.35) < threshold;
    if (hitStumps) {
      return { seq, runs: 0, out: 'bowled', label: 'BOWLED!', msg: `${why}. Stumps shattered!`, cls: 'bad', to: null, fieldIdx: 0, chase: 0 };
    }
    return { seq, runs: 0, out: false, label: 'DOT', msg: `${why}. Dot ball.`, cls: '', to: null, fieldIdx: 0, chase: 0 };
  }

  function applyBallResult(res, localBat) {
    if (state === 'gameover') return;
    if (mode === 'room' && typeof res.inn === 'number' && res.inn < inn) return;
    if (state === 'innings') return;
    if (typeof res.seq === 'number') {
      if (res.seq === lastResultSeq) return; // ignore duplicate
      if (res.seq < lastResultSeq) return;   // ignore stale
      lastResultSeq = res.seq;
    } else if (state === 'wait') {
      return;
    }
    clearTimers();
    stopBowlerTimer();
    if (!localBat) swingAt = performance.now();

    const now = performance.now();
    const skipReplay = !!(res.fromRun && localBat);
    if (!skipReplay && (res.runs > 0 || res.out === 'catch')) {
      const power = res.runs === 6 ? 1 : res.runs === 4 ? 0.75 : 0.35;
      sfx.bat(power);
      const isGrounded = !!res.grounded;
      const isOneBounce = !!res.oneBounce;
      shot = {
        t: now,
        to: res.to || [0.5, 0.1],
        fieldIdx: res.fieldIdx || 0,
        chase: res.chase || 0.7,
        runs: res.runs,
        grounded: isGrounded,
        oneBounce: isOneBounce,
        bounced1: false,
        bounced2: false,
        dur: res.runs === 6 ? 1280 : (res.runs === 4 && isGrounded) ? 1480 : res.runs === 4 ? 1220 : 820,
        peak: res.runs === 6 ? 1.55 : isOneBounce ? 0.56 : isGrounded ? 0.18 : res.out === 'catch' ? 0.9 : 0.2
      };
      impactFlash = 1;
      spawnSparks(getCanvasW() / 2, getGroundGeom(getCanvasW(), getCanvasH()).hitY, res.runs >= 6 ? '#fde047' : res.runs === 4 ? '#38bdf8' : '#ffffff', res.runs >= 4 ? 18 : 8);
    }

    if (res.out) {
      if (!skipReplay) {
        sfx.wicket();
        triggerShake();
        if (res.out === 'bowled' || res.out === 'runout') bowledAnim = { t: now, active: true };
      }
      banner = { text: res.out === 'bowled' ? 'BOWLED!' : res.out === 'runout' ? 'RUN OUT!' : 'CAUGHT!', color: '#ef4444', t: now };
      crowdBoost = 0.6;
    } else if (res.runs === 6) {
      sfx.crowdCheer(true);
      triggerShake();
      banner = { text: 'SIX!', color: '#f5b942', t: now };
      boundaries.s++;
      crowdBoost = 1;
      spawnConfetti(36);
    } else if (res.runs === 4) {
      sfx.crowdCheer(false);
      banner = { text: 'FOUR!', color: '#38bdf8', t: now };
      boundaries.f++;
      crowdBoost = 0.75;
      spawnConfetti(20);
    }

    lastPopups.push({ text: res.label || '', x: 0.5, y: 0.69, t: now, color: res.out ? '#fca5a5' : res.runs === 6 ? '#fde047' : res.runs === 4 ? '#7dd3fc' : '#ffffff' });

    // Update real 11-player batting scorecard, strike rotation & wickets!
    const blTeam = bowlingTeam();
    const bowlName = (blTeam.players[currentBowlerIdx(blTeam)] || {}).name || 'Bowler';
    const curBat = batCard[strikerIdx];
    let nextInMsg = '';
    if (curBat) {
      curBat.balls++;
      curBat.runs += res.runs;
      if (res.runs === 4) curBat.fours++;
      if (res.runs === 6) curBat.sixes++;
      if (res.out) {
        if (res.out === 'bowled') curBat.outText = `b ${bowlName}`;
        else if (res.out === 'catch') curBat.outText = `c ${FIELD_POS[res.fieldIdx % FIELD_POS.length]} b ${bowlName}`;
        else curBat.outText = 'run out';
      }
    }

    balls++;
    runs += res.runs;
    if (res.out) {
      wk++;
      if (nextBatIdx < batCard.length && wk < maxWkts()) {
        strikerIdx = nextBatIdx++;
        batCard[strikerIdx].batted = true;
        batCard[strikerIdx].outText = 'not out';
        nextInMsg = ` · Next in: #${strikerIdx + 1} ${batCard[strikerIdx].name}`;
      }
    } else if (res.runs % 2 === 1) {
      // Odd runs rotate strike!
      const tmp = strikerIdx; strikerIdx = nonStrikerIdx; nonStrikerIdx = tmp;
    }

    // End of over rotates strike & switches bowler
    if (balls % 6 === 0 && balls < maxBalls() && wk < maxWkts()) {
      const tmp = strikerIdx; strikerIdx = nonStrikerIdx; nonStrikerIdx = tmp;
    }

    history.push({ runs: res.runs, out: !!res.out });
    renderBallPills();
    hud();
    setStatus(res.msg + nextInMsg, res.cls || '');

    if (res.out && navigator.vibrate) { try { navigator.vibrate([80, 40, 120]); } catch (e) {} }

    state = 'wait';
    waitingResult = false;
    updateActionBtn();

    const gVal = goal();
    const won = runs >= gVal;
    const over = won || wk >= maxWkts() || balls >= maxBalls();

    after(() => {
      if (!over) {
        enterNextBall();
      } else {
        finishInnings(won);
      }
    }, skipReplay ? 850 : 1350);
  }

  function renderScorecardHtml(card, title) {
    const rows = card.filter(p => p.batted).map(p => `
      <tr>
        <td><b>${escHtml(p.name)}</b><small>${escHtml(p.outText || 'not out')}</small></td>
        <td class="num"><b>${p.runs}</b></td>
        <td class="num">${p.balls}</td>
        <td class="num">${p.fours}</td>
        <td class="num">${p.sixes}</td>
      </tr>
    `).join('');
    return `<table class="scorecard-tbl"><thead><tr><th>${escHtml(title)}</th><th class="num">R</th><th class="num">B</th><th class="num">4s</th><th class="num">6s</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function finishInnings(won) {
    stopBowlerTimer();
    const snap = { name: battingTeam().code, player: batterName(), runs, wk, balls, fours: boundaries.f, sixes: boundaries.s };

    if (mode === 'solo') {
      state = 'gameover';
      if (won) {
        sfx.win();
        $('sum-icon').textContent = '🏆';
        $('sum-title').textContent = `${myTeam.name} Won!`;
        $('sum-sub').textContent = `Scored ${runs}/${wk} in ${balls} balls (${boundaries.f}×4, ${boundaries.s}×6) vs ${oppTeam.name}!`;
        $('sum-compare').style.display = 'none';
      } else {
        $('sum-icon').textContent = '😔';
        $('sum-title').textContent = `${oppTeam.name} Won`;
        $('sum-sub').textContent = `Short by ${Math.max(0, targetRuns - runs)} runs (${runs}/${wk} vs ${targetRuns} target).`;
        $('sum-compare').style.display = 'none';
      }
      $('sum-scorecard').innerHTML = renderScorecardHtml(batCard, `${myTeam.name} Batting`);
      $('sum-scorecard').style.display = 'block';
      $('sum-primary').textContent = 'New Random Match 🎲';
      $('sum-primary').onclick = () => {
        sfx.click();
        $('summary-overlay').hidden = true;
        oppTeam = makeRandomTeam(OPP_PRESETS.filter(p => p.color !== myTeam.color)[Math.floor(Math.random() * (OPP_PRESETS.length - 1))] || OPP_PRESETS[1]);
        rollRandomChallenge();
        resetInningsVars();
        state = 'idle';
        setStatus(`${myTeam.code} vs ${oppTeam.code}: chase ${targetRuns} with ${maxW} wkt${maxW === 1 ? '' : 's'}!`, 'gold');
        updateControlsVisibility();
        updateActionBtn();
        hud();
      };
      $('sum-secondary').style.display = '';
      $('sum-secondary').textContent = 'Home';
      $('sum-secondary').onclick = () => {
        sfx.click();
        $('summary-overlay').hidden = true;
        $('home-overlay').hidden = false;
        state = 'idle';
      };
      $('summary-overlay').hidden = false;
      return;
    }

    // Multiplayer Room
    if (inn === 1) {
      p1Stats = snap;
      firstInningsScore = runs;
      state = 'innings';
      $('sum-icon').textContent = '🔄';
      $('sum-title').textContent = 'Innings Break';
      $('sum-sub').textContent = `${snap.name} scored ${snap.runs}/${snap.wk}. Target: ${firstInningsScore + 1} in ${maxBalls()} balls!`;
      $('sum-compare').style.display = 'none';
      $('sum-scorecard').innerHTML = renderScorecardHtml(batCard, `${battingTeam().name} Batting`);
      $('sum-scorecard').style.display = 'block';
      $('sum-secondary').style.display = 'none';
      $('sum-primary').textContent = 'Start 2nd Innings';
      $('sum-primary').onclick = () => {
        sfx.click();
        netSend({ type: 'NEXT_INNINGS' });
        startInnings2();
      };
      // Auto-advance nicely after 4.5s
      after(() => { if (state === 'innings') startInnings2(); }, 4500);
      $('summary-overlay').hidden = false;
      return;
    }

    // Match Over!
    p2Stats = snap;
    state = 'gameover';
    const tie = p2Stats.runs === p1Stats.runs;
    const p2Won = p2Stats.runs > p1Stats.runs;
    const winner = tie ? null : (p2Won ? p2Stats : p1Stats);
    const margin = Math.abs(p2Stats.runs - p1Stats.runs);
    const iWonRoom = winner && winner.player === room.myName;
    if (iWonRoom) sfx.win();

    $('sum-icon').textContent = tie ? '🤝' : (iWonRoom ? '🏆' : '🥈');
    $('sum-title').textContent = tie ? 'Match Tied!' : `${winner.name} Wins!`;
    $('sum-sub').textContent = tie
      ? `Both teams finished on ${p1Stats.runs}!`
      : p2Won
        ? `Chased down with ${Math.max(0, maxWkts() - p2Stats.wk)} wickets in hand!`
        : `Defended by ${margin} run${margin === 1 ? '' : 's'}!`;

    $('sum-compare').style.display = 'grid';
    $('sum-scorecard').innerHTML = renderScorecardHtml(batCard, `${battingTeam().name} Batting`);
    $('sum-scorecard').style.display = 'block';
    $('cmp-p1-name').textContent = p1Stats.name;
    $('cmp-p1-score').textContent = `${p1Stats.runs}/${p1Stats.wk}`;
    $('cmp-p1-extra').textContent = `${p1Stats.balls}b · ${p1Stats.fours}×4 ${p1Stats.sixes}×6`;
    $('cmp-p2-name').textContent = p2Stats.name;
    $('cmp-p2-score').textContent = `${p2Stats.runs}/${p2Stats.wk}`;
    $('cmp-p2-extra').textContent = `${p2Stats.balls}b · ${p2Stats.fours}×4 ${p2Stats.sixes}×6`;
    $('cmp-p1').classList.toggle('win', !tie && !p2Won);
    $('cmp-p2').classList.toggle('win', !tie && p2Won);

    room.rematchMine = false;
    room.rematchOpp = false;
    $('sum-primary').textContent = 'Rematch 🔁';
    $('sum-primary').onclick = () => {
      sfx.click();
      room.rematchMine = true;
      netSend({ type: 'REMATCH_REQ' });
      if (room.rematchOpp) {
        if (room.isHost) hostStartRematch();
        else $('sum-primary').textContent = 'Starting rematch…';
      } else {
        $('sum-primary').textContent = `Waiting for ${room.oppName}…`;
      }
    };
    $('sum-secondary').style.display = '';
    $('sum-secondary').textContent = 'Leave Room';
    $('sum-secondary').onclick = () => { sfx.click(); leaveRoomToHome(); };
    $('summary-overlay').hidden = false;
  }

  function startInnings2() {
    clearTimers();
    inn = 2;
    delivSeq = 0;
    lastReceivedBowlSeq = -1;
    lastResultSeq = -1;
    lastMissedSeq = -1;
    $('summary-overlay').hidden = true;
    resetInningsVars();
    enterNextBall();
  }

  $('action-btn').addEventListener('pointerdown', e => { e.preventDefault(); triggerAction(); });
  c.addEventListener('pointerdown', e => { e.preventDefault(); triggerAction(); });
  addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if ((e.code === 'Space' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      triggerAction();
    }
  });

  // ---------- VISUAL FX ----------
  function triggerShake() {
    stage.classList.remove('shake');
    void stage.offsetWidth;
    stage.classList.add('shake');
  }
  function spawnSparks(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 60, r: 2 + Math.random() * 3, color, life: 0.45 + Math.random() * 0.35, t: 0, g: 260 });
    }
  }
  function spawnDust(x, y) {
    for (let i = 0; i < 8; i++) {
      const ang = Math.PI + (Math.random() - 0.5) * Math.PI;
      const spd = 25 + Math.random() * 55;
      particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 12, r: 2.5 + Math.random() * 3.5, color: '#e7cfa0', life: 0.38, t: 0, g: 80 });
    }
  }
  function spawnConfetti(count) {
    const W = getCanvasW(), H = getCanvasH();
    const cols = ['#fde047', '#38bdf8', '#34d399', '#f472b6', '#fb923c', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const x = W * (0.2 + Math.random() * 0.6);
      const y = H * (0.18 + Math.random() * 0.25);
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 210;
      particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 110, r: 3 + Math.random() * 3.5, color: cols[i % cols.length], life: 0.9 + Math.random() * 0.6, t: 0, g: 240, rect: true });
    }
  }

  let _cw = 400, _ch = 500;
  function getCanvasW() { return _cw; }
  function getCanvasH() { return _ch; }

  // ---------- CANVAS RENDERER (Realistic Broadcast Players & Circular Stadium) ----------
  function shadeHex(hex, amt) {
    const clean = (hex || '#2563eb').replace('#', '');
    if (clean.length !== 6) return hex;
    const num = parseInt(clean, 16);
    const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amt));
    const gr = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (num & 255) + amt));
    return `rgb(${r},${gr},${b})`;
  }

  function drawNameTag(x, y, text, accent = '#fde68a') {
    if (!text) return;
    const short = text.replace(/\s*\(C\)$/, '').split(' ').slice(-1)[0].slice(0, 10);
    g.save();
    g.font = '800 9.5px Inter, system-ui, sans-serif';
    const tw = g.measureText(short).width;
    const pw = tw + 10, ph = 14;
    g.fillStyle = 'rgba(6, 13, 24, 0.78)';
    g.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.roundRect(x - pw / 2, y, pw, ph, 7);
    g.fill();
    g.stroke();
    g.fillStyle = accent;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(short, x, y + ph / 2 + 0.5);
    g.restore();
  }

  function drawPerson(x, y, opts) {
    const {
      shirt = '#2563eb',
      pants = '#f1f5f9',
      pads = false,
      helmet = false,
      scale = 1.08,
      bob = 0,
      run = 0,
      armAngle = 0,
      crouch = false,
      wk = false,
      num = '',
      label = '',
      labelAccent = '#fde68a'
    } = opts;

    const shirtDark = shadeHex(shirt, -44);
    const shirtLite = shadeHex(shirt, 36);

    g.save();
    g.translate(x, y + bob);
    g.scale(scale, scale);
    g.lineCap = 'round';
    g.lineJoin = 'round';

    const seg = (a, b, c2, d, col, w) => {
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke();
    };
    const oval = (a, b, rx, ry, col) => {
      g.fillStyle = col; g.beginPath(); g.ellipse(a, b, rx, ry, 0, 0, Math.PI * 2); g.fill();
    };

    // Realistic angled stadium floodlight shadow
    oval(4, 2.5, 14, 4.4, 'rgba(0,0,0,0.38)');
    oval(1, 2, 10, 3.0, 'rgba(0,0,0,0.22)');

    const bs = crouch ? 6 : 0;
    const legSwing = Math.sin(run) * 5;
    const kneeBend = crouch ? 2.8 : 0;

    // Articulated Legs + Sculpted Batting Pads + Spiked Shoes
    [-1, 1].forEach(s => {
      const hipX = s * 4.4;
      const hipY = -15 + bs;
      const kneeX = s * (5.2 + kneeBend) + s * legSwing * 0.45;
      const kneeY = -8 + bs * 0.65;
      const footX = s * (5.6 + kneeBend * 0.4) + s * legSwing;
      const footY = -1.5;

      // Cricket trousers with subtle shading
      seg(hipX, hipY, kneeX, kneeY, pants, 6.4);
      seg(kneeX, kneeY, footX, footY, '#e2e8f0', 5.8);
      seg(hipX + s * 0.8, hipY, kneeX + s * 0.8, kneeY, 'rgba(0,0,0,0.1)', 1.2);

      // Padded Batting / WK leg guards with knee rolls & straps
      if (pads) {
        seg(kneeX, kneeY - 4.5, footX, footY - 1, '#f8fafc', 8.2);
        // Subtle vertical ridge
        seg(kneeX, kneeY - 4, footX, footY - 1.5, '#e2e8f0', 2);
        // Horizontal knee-roll contour & strap lines
        seg(kneeX - 3.2, kneeY - 1.5, kneeX + 3.2, kneeY - 1.5, '#94a3b8', 1.1);
        seg(kneeX - 3.2, kneeY + 1.2, kneeX + 3.2, kneeY + 1.2, '#64748b', 1.1);
        seg(footX - 3.1, footY - 3.6, footX + 3.1, footY - 3.6, shirt, 1.3);
      }

      // White athletic cricket shoes with team-color heel trim
      oval(footX + s * 1.1, 0, 4.4, 2.6, '#f8fafc');
      oval(footX + s * 1.1, 0.7, 4.0, 1.4, '#1e293b');
      oval(footX - s * 1.2, -0.2, 1.8, 1.4, shirt);
    });

    // Left Arm (sleeve + forearm + glove/hand)
    const lElbowX = -11.5, lElbowY = -22 + bs + Math.sin(armAngle) * 2.5;
    const lHandX = -13.5, lHandY = -15.5 + bs + Math.sin(armAngle) * 5;
    seg(-7.5, -30 + bs, lElbowX, lElbowY, shirt, 5.4);
    seg(lElbowX, lElbowY, lHandX, lHandY, '#c68a5e', 4.1);
    if (pads || wk) {
      oval(lHandX, lHandY, 3.1, 3.1, '#f8fafc');
      oval(lHandX, lHandY - 1.3, 2.2, 1.2, shirt);
    } else {
      oval(lHandX, lHandY, 2.6, 2.6, '#c68a5e');
    }

    // Right Arm (articulated swing / bowl / throw)
    g.save();
    g.translate(7.5, -30 + bs);
    g.rotate(armAngle);
    seg(0, 0, 4.2, 7.5, shirt, 5.4);
    seg(4.2, 7.5, 6.2, 14.2, '#c68a5e', 4.1);
    if (pads || wk) {
      oval(6.2, 14.8, 3.2, 3.2, '#f8fafc');
      oval(5.8, 13.4, 2.2, 1.2, shirt);
    } else {
      oval(6.2, 14.8, 2.6, 2.6, '#c68a5e');
    }
    g.restore();

    // Sculpted Athletic Torso (fast flat-shaded jersey — zero per-frame gradient allocations!)
    g.fillStyle = shirt;
    g.beginPath();
    g.moveTo(-9.5, -32 + bs);
    g.quadraticCurveTo(0, -35 + bs, 9.5, -32 + bs);
    g.lineTo(8.0, -14 + bs);
    g.quadraticCurveTo(0, -12.5 + bs, -8.0, -14 + bs);
    g.closePath();
    g.fill();
    // Subtle left highlight & right shadow for 3D athletic depth
    g.fillStyle = shirtLite;
    g.globalAlpha = 0.35;
    g.fillRect(-7.5, -31 + bs, 4.5, 16);
    g.fillStyle = shirtDark;
    g.globalAlpha = 0.3;
    g.fillRect(4.0, -31 + bs, 4.0, 16);
    g.globalAlpha = 1;

    // Side seam panels & shoulder accent
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.fillRect(-8.5, -24 + bs, 17, 2.5);
    g.fillStyle = '#fbbf24';
    g.fillRect(-8.5, -25.2 + bs, 17, 1.6);

    // Jersey V-Collar
    g.fillStyle = shirtDark;
    g.beginPath();
    g.moveTo(-3.4, -33.2 + bs);
    g.lineTo(0, -28.8 + bs);
    g.lineTo(3.4, -33.2 + bs);
    g.closePath();
    g.fill();

    // Tiny jersey number on chest/kit
    if (num) {
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.font = '900 7.5px Outfit, system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(String(num), 0, -17.5 + bs);
    }

    // Neck + Shaded Head + Ears + Facial Detail (fast solid shading)
    g.fillStyle = '#b4784d';
    g.fillRect(-2.6, -35.8 + bs, 5.2, 4.2);
    oval(-6.3, -40.2 + bs, 1.5, 2.0, '#b97e54');
    oval(6.3, -40.2 + bs, 1.5, 2.0, '#b97e54');
    oval(0, -40.2 + bs, 6.4, 6.8, '#c68a5e');
    oval(-1.8, -42.0 + bs, 3.0, 2.4, 'rgba(255,214,176,0.28)');
    // Eyes & eyebrows
    oval(-2.2, -40.4 + bs, 0.95, 1.05, '#0f172a');
    oval(2.2, -40.4 + bs, 0.95, 1.05, '#0f172a');
    seg(-3.6, -42.2 + bs, -1.0, -42.0 + bs, '#2e1d11', 0.9);
    seg(1.0, -42.0 + bs, 3.6, -42.2 + bs, '#2e1d11', 0.9);
    // Hair fringe under cap
    if (!helmet) {
      g.fillStyle = '#1e1612';
      g.beginPath(); g.arc(0, -41.5 + bs, 6.3, Math.PI * 1.05, -0.05); g.fill();
    }

    // Helmet (fast shaded dome, sheen highlight, peak & triple-bar steel grille) OR Team Cap
    if (helmet) {
      g.fillStyle = '#1e293b';
      g.beginPath();
      g.arc(0, -41.8 + bs, 7.9, Math.PI, 0);
      g.lineTo(7.9, -39.5 + bs);
      g.lineTo(-7.9, -39.5 + bs);
      g.closePath();
      g.fill();
      // Peak brim
      g.fillStyle = '#0f172a';
      g.fillRect(-8.8, -42.2 + bs, 17.6, 2.4);
      // Team emblem dot on helmet front
      oval(0, -45.2 + bs, 1.6, 1.6, shirt);
      // Steel protective grille
      g.strokeStyle = '#cbd5e1';
      g.lineWidth = 1.0;
      g.beginPath(); g.moveTo(-6.0, -37.8 + bs); g.quadraticCurveTo(0, -36.4 + bs, 6.0, -37.8 + bs); g.stroke();
      g.beginPath(); g.moveTo(-5.0, -35.2 + bs); g.quadraticCurveTo(0, -33.8 + bs, 5.0, -35.2 + bs); g.stroke();
      seg(0, -39.2 + bs, 0, -34.2 + bs, '#94a3b8', 0.9);
      // Side chin-guard strap
      seg(-6.5, -39.5 + bs, -5.0, -35.0 + bs, '#64748b', 1.1);
      seg(6.5, -39.5 + bs, 5.0, -35.0 + bs, '#64748b', 1.1);
    } else {
      g.fillStyle = shirt;
      g.beginPath();
      g.arc(0, -42.0 + bs, 7.2, Math.PI, 0);
      g.fill();
      oval(-2.2, -45.0 + bs, 3.0, 1.4, shirtLite);
      // Curved visor brim
      g.fillStyle = shirtDark;
      g.beginPath();
      g.ellipse(0, -42.2 + bs, 8.6, 2.1, 0, 0, Math.PI * 2);
      g.fill();
      oval(0, -45.6 + bs, 1.2, 1.2, '#fde047');
    }

    g.restore();

    // Floating broadcast player name pill
    if (label) {
      drawNameTag(x, y + bob + 5 * scale, label, labelAccent);
    }
  }

  function drawBall(x, y, r, rot = 0) {
    // High-contrast Cricket Rush white cricket ball with crisp crimson seam
    const grd = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.12, x, y, r);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.65, '#e5e7eb');
    grd.addColorStop(1, '#9ca3af');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    // Subtle dark rim so it pops sharply on both clay pitch & green turf
    g.strokeStyle = 'rgba(15,23,42,0.38)';
    g.lineWidth = Math.max(0.7, r * 0.12);
    g.stroke();
    // Crimson seam
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.strokeStyle = 'rgba(220,38,38,0.9)';
    g.lineWidth = Math.max(0.9, r * 0.16);
    g.setLineDash([r * 0.48, r * 0.28]);
    g.beginPath();
    g.ellipse(0, 0, r * 0.86, r * 0.34, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  function drawStumps(cx, baseY, h, spread, fallenProgress = 0) {
    const w = Math.max(3.2, h * 0.14);
    // Warm orange-red impact glow on pitch when stumps are shattered!
    if (fallenProgress > 0) {
      const glowA = Math.max(0, 0.55 * (1 - fallenProgress * 0.7));
      const rg = g.createRadialGradient(cx, baseY - h * 0.4, 2, cx, baseY - h * 0.4, h * 1.4);
      rg.addColorStop(0, `rgba(251,146,60,${glowA})`);
      rg.addColorStop(0.5, `rgba(239,68,68,${glowA * 0.55})`);
      rg.addColorStop(1, 'rgba(239,68,68,0)');
      g.fillStyle = rg;
      g.beginPath(); g.arc(cx, baseY - h * 0.4, h * 1.4, 0, Math.PI * 2); g.fill();
    } else {
      // Soft shadow beneath intact stumps
      g.fillStyle = 'rgba(15,23,42,0.28)';
      [-spread, 0, spread].forEach(d => {
        g.beginPath();
        g.ellipse(cx + d + 2, baseY + 1, w * 0.9, w * 0.42, 0, 0, Math.PI * 2);
        g.fill();
      });
    }
    [-spread, 0, spread].forEach((d, i) => {
      g.save();
      g.translate(cx + d, baseY);
      if (fallenProgress > 0) {
        const dir = i === 0 ? -1 : i === 2 ? 1 : 0.35;
        g.translate(dir * fallenProgress * 18, fallenProgress * 4);
        g.rotate(dir * fallenProgress * 1.15);
      }
      // Slender white Cricket Rush stumps (flash bright red on wicket!)
      g.fillStyle = fallenProgress > 0 ? '#ef4444' : '#f8fafc';
      g.strokeStyle = fallenProgress > 0 ? '#7f1d1d' : 'rgba(15,23,42,0.45)';
      g.lineWidth = 0.85;
      g.beginPath(); g.roundRect(-w / 2, -h, w, h, [w * 0.45, w * 0.45, 0.8, 0.8]); g.fill(); g.stroke();
      g.restore();
    });
    // Crisp red bails sitting neatly on top
    const bailH = Math.max(2.3, h * 0.1);
    if (fallenProgress === 0) {
      [-spread / 2, spread / 2].forEach(bx => {
        const bw = spread - 0.5;
        g.fillStyle = '#ef4444';
        g.strokeStyle = '#7f1d1d';
        g.lineWidth = 0.6;
        g.beginPath(); g.roundRect(cx + bx - bw / 2, baseY - h - bailH + 0.5, bw, bailH, 1.4); g.fill(); g.stroke();
      });
    } else {
      const f = Math.min(1, fallenProgress * 1.3);
      [-1, 1].forEach(s => {
        g.save();
        g.translate(cx + s * (6 + f * 24), baseY - h - 18 * Math.sin(f * Math.PI) + f * 12);
        g.rotate(s * f * 4.2);
        g.fillStyle = '#ef4444';
        g.strokeStyle = '#7f1d1d';
        g.lineWidth = 0.6;
        g.beginPath(); g.roundRect(-5.5, -1.5, 11, 3, 1.4); g.fill(); g.stroke();
        g.restore();
      });
    }
  }

  // Offscreen static stadium cache (drawn ONCE on resize -> locked 60fps on mobile!)
  const bgCanvas = document.createElement('canvas');
  const bgCtx = bgCanvas.getContext('2d');
  let _dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let _bgDirty = true;

  function buildStadiumBg(W, H) {
    const geom = getGroundGeom(W, H);
    const { m, ms, bLeft, bTop, bW, bH, bRad, bCenterY, bRx, bRy, wLeft, wTop, wW, wH, hitY, bowlerRelY, topCreaseY, pTop, pBot, nearStumpsY, pitchW } = geom;
    // Bake huge stadium world at 1× logical res so GPU memory stays light & 60fps locked on phones!
    const bgDpr = 1;
    bgCanvas.width = Math.max(200, Math.round(wW * bgDpr));
    bgCanvas.height = Math.max(200, Math.round(wH * bgDpr));
    const b = bgCtx;
    b.setTransform(bgDpr, 0, 0, bgDpr, 0, 0);
    b.translate(-wLeft, -wTop);

    // 1. Dark outer stadium stand bowl (outside the red-blue boundary)
    b.fillStyle = '#071222';
    b.fillRect(wLeft, wTop, wW, wH);

    // Subtle tiered crowd dots along the outer stadium apron beyond the boundary
    const crowdCols = ['#94a3b8', '#fde047', '#38bdf8', '#f87171', '#34d399', '#e2e8f0'];
    let cs = 1337;
    const crnd = () => { cs = (cs * 16807) % 2147483647; return (cs - 1) / 2147483646; };
    for (let ring = 0; ring < 3; ring++) {
      const pad = 28 + ring * 26;
      const rx = bLeft - pad, ry = bTop - pad, rw = bW + pad * 2, rh = bH + pad * 2;
      b.strokeStyle = `rgba(255,255,255,${0.06 - ring * 0.015})`;
      b.lineWidth = 2;
      b.beginPath(); b.roundRect(rx, ry, rw, rh, bRad + pad * 0.65); b.stroke();
    }
    for (let i = 0; i < 260; i++) {
      const side = i % 4;
      const d = 22 + crnd() * 88;
      let dx, dy;
      if (side === 0) { dx = bLeft - d + crnd() * (bW + d * 2); dy = bTop - d; }
      else if (side === 1) { dx = bLeft - d + crnd() * (bW + d * 2); dy = bTop + bH + d; }
      else if (side === 2) { dx = bLeft - d; dy = bTop + crnd() * bH; }
      else { dx = bLeft + bW + d; dy = bTop + crnd() * bH; }
      b.fillStyle = crowdCols[i % crowdCols.length];
      b.globalAlpha = 0.28 + crnd() * 0.42;
      b.fillRect(dx, dy, 4, 4);
    }
    b.globalAlpha = 1;

    // 2. Huge Cricket Rush emerald checkerboard mowed turf inside the big square stadium (+ outer green apron!)
    const tile = Math.max(46, Math.round(pitchW * 0.48));
    b.save();
    b.beginPath();
    b.roundRect(bLeft - 14, bTop - 14, bW + 28, bH + 28, bRad + 12);
    b.clip();
    const startX = Math.floor((bLeft - 14) / tile) * tile;
    const startY = Math.floor((bTop - 14) / tile) * tile;
    for (let gy = startY, r = 0; gy < bTop + bH + 20; gy += tile, r++) {
      for (let gx = startX, col = 0; gx < bLeft + bW + 20; gx += tile, col++) {
        b.fillStyle = (r + col) % 2 === 0 ? '#1f854b' : '#18723f';
        b.fillRect(gx, gy, tile + 1, tile + 1);
      }
    }
    // Soft floodlit sheen centered on the pitch + gentle stadium vignette near the deep boundary
    const outGrd = b.createRadialGradient(m, bCenterY, pitchW * 0.8, m, bCenterY, Math.max(bRx, bRy) * 1.15);
    outGrd.addColorStop(0, 'rgba(134,239,172,0.14)');
    outGrd.addColorStop(0.50, 'rgba(8,28,16,0.04)');
    outGrd.addColorStop(0.84, 'rgba(5,18,10,0.22)');
    outGrd.addColorStop(1, 'rgba(4,12,24,0.44)');
    b.fillStyle = outGrd;
    b.fillRect(bLeft - 16, bTop - 16, bW + 32, bH + 32);
    b.restore();

    // 3. Bold Red & Blue alternating boundary cushions wrapping the HUGE square ground + crisp white inner rope
    b.save();
    b.strokeStyle = 'rgba(4,12,24,0.78)';
    b.lineWidth = 18;
    b.beginPath(); b.roundRect(bLeft, bTop, bW, bH, bRad); b.stroke();

    b.strokeStyle = '#ef4444';
    b.lineWidth = 11;
    b.lineCap = 'butt';
    b.beginPath(); b.roundRect(bLeft, bTop, bW, bH, bRad); b.stroke();

    b.strokeStyle = '#2563eb';
    b.lineWidth = 11;
    b.setLineDash([40, 40]);
    b.beginPath(); b.roundRect(bLeft, bTop, bW, bH, bRad); b.stroke();
    b.setLineDash([]);

    // Crisp white inner boundary rope right inside the red-blue line
    b.strokeStyle = 'rgba(255,255,255,0.95)';
    b.lineWidth = 4.0;
    b.beginPath(); b.roundRect(bLeft + 9, bTop + 9, bW - 18, bH - 18, Math.max(8, bRad - 8)); b.stroke();

    // Realistic inner dashed 30-yard fielding circle (now truly wraps around the pitch!)
    b.strokeStyle = 'rgba(255,255,255,0.52)';
    b.lineWidth = 2.0;
    b.setLineDash([9, 9]);
    b.beginPath(); b.ellipse(m, bCenterY, bRx * 0.48, bRy * 0.44, 0, 0, Math.PI * 2); b.stroke();
    b.restore();

    // 4. Cricket Rush-style uniform RECTANGULAR clay pitch + block scuffs + wide-guideline crease boxes!
    const pW = pitchW;
    const pL = m - pW / 2;
    const pH = pBot - pTop;
    const farStumpsY = bowlerRelY - 4 * ms;

    // Subtle dark shaded edge under the pitch rectangle
    b.fillStyle = 'rgba(5,20,10,0.38)';
    b.fillRect(pL - 2.5, pTop - 1.5, pW + 5, pH + 4);

    // Flat warm sandy-tan / khaki-ochre clay surface
    const pGrd = b.createLinearGradient(m, pTop, m, pBot);
    pGrd.addColorStop(0, '#d6b780');
    pGrd.addColorStop(0.5, '#e5cc99');
    pGrd.addColorStop(1, '#d3b278');
    b.fillStyle = pGrd;
    b.fillRect(pL, pTop, pW, pH);

    // Crisp stylized darker-tan rectangular block wear patches down center (Cricket Rush signature!)
    const wearBlocks = [
      [0.09, 0.08, 0.34, 0.12],
      [0.24, 0.06, 0.22, 0.09],
      [0.44, 0.11, 0.30, 0.13],
      [0.60, 0.08, 0.24, 0.10],
      [0.75, 0.09, 0.38, 0.14],
      [0.86, 0.06, 0.28, 0.11]
    ];
    wearBlocks.forEach(([fy, fh, fw, alpha], idx) => {
      b.fillStyle = `rgba(148,108,52,${alpha})`;
      const bw = pW * fw, bh = pH * fh;
      const bx = m - bw / 2 + (idx % 2 === 0 ? -2 * ms : 2 * ms);
      b.fillRect(bx, pTop + pH * fy, bw, bh);
    });

    // Thin crisp white outer perimeter line around the ENTIRE rectangular pitch!
    b.strokeStyle = 'rgba(255,255,255,0.92)';
    b.lineWidth = 2.0;
    b.strokeRect(pL, pTop, pW, pH);

    // Crisp thin white crease boxes at BOTH ends (popping, bowling, return, and wide-guideline side boxes!)
    const drawCrispLine = (x1, y1, x2, y2, lw = 1.9) => {
      b.strokeStyle = 'rgba(255,255,255,0.96)';
      b.lineWidth = lw;
      b.lineCap = 'square';
      b.beginPath(); b.moveTo(x1, y1); b.lineTo(x2, y2); b.stroke();
    };

    const retOff = pW * 0.44;   // outer return crease offset from center
    const wideOff = pW * 0.30;  // inner wide-guideline offset from center

    // Far (bowler's) end crease box
    drawCrispLine(pL - 3, topCreaseY, pL + pW + 3, topCreaseY, 2.0); // popping crease
    drawCrispLine(m - retOff, farStumpsY, m + retOff, farStumpsY, 1.8); // bowling crease
    [-1, 1].forEach(s => {
      drawCrispLine(m + s * retOff, pTop, m + s * retOff, topCreaseY, 1.8); // return crease
      drawCrispLine(m + s * wideOff, farStumpsY, m + s * wideOff, topCreaseY, 1.6); // wide guideline
    });

    // Near (batter's) end crease box
    drawCrispLine(pL - 5, hitY, pL + pW + 5, hitY, 2.4); // popping crease
    drawCrispLine(m - retOff, nearStumpsY, m + retOff, nearStumpsY, 2.0); // bowling crease
    [-1, 1].forEach(s => {
      drawCrispLine(m + s * retOff, hitY, m + s * retOff, pBot, 1.9); // return crease
      drawCrispLine(m + s * wideOff, hitY, m + s * wideOff, nearStumpsY, 1.7); // wide guideline
    });

    // Subtle center guard mark ticks
    drawCrispLine(m, hitY - 3 * ms, m, hitY + 3 * ms, 1.5);
    drawCrispLine(m, topCreaseY - 2.5 * ms, m, topCreaseY + 2.5 * ms, 1.3);
    _bgDirty = false;
  }

  function resizeCanvas() {
    const r = c.getBoundingClientRect();
    _dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    _cw = Math.max(100, r.width);
    _ch = Math.max(100, r.height);
    const nw = Math.round(_cw * _dpr), nh = Math.round(_ch * _dpr);
    if (c.width !== nw || c.height !== nh) { c.width = nw; c.height = nh; _bgDirty = true; }
  }
  window.addEventListener('resize', resizeCanvas);
  if (window.ResizeObserver) new ResizeObserver(resizeCanvas).observe(stage);

  // Dynamic broadcast camera (tight pitch view while bowling/batting -> follows ball on hits!)
  const cam = { x: 0, y: 0, zoom: 1.45, ready: false };

  let lastFrame = performance.now();
  function draw(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    if (!c.width || !c.height) resizeCanvas();
    const W = _cw, H = _ch;
    if (_bgDirty) buildStadiumBg(W, H);
    g.setTransform(_dpr, 0, 0, _dpr, 0, 0);

    const { m, ms, standH, playTop, playBot, bLeft, bTop, bW, bH, wLeft, wTop, wW, wH, bCenterY, bRx, bRy, hitY, bowlerRelY, topCreaseY, pTop, pBot, nearStumpsY, wkY, pitchW } = getGroundGeom(W, H);
    const botPW = pitchW;
    const wkX = m - pitchW * 0.28;

    // --- COMPUTE DYNAMIC CAMERA TARGET ---
    // Home = EXACT tight pitch crop (bowler + far pitch -> WK);
    // rest of the HUGE real-scale outfield & red-blue boundary is revealed smoothly ONLY by the ball camera!
    const playCenterY = (playTop + playBot) / 2;
    const pitchTopY = pTop - 36 * ms;
    const pitchBotY = pBot + 18 * ms;
    const pitchSpanY = pitchBotY - pitchTopY;
    const homeX = m;
    const homeY = (pitchTopY + pitchBotY) / 2;
    const zoomX = W / (pitchW * 2.55);
    const zoomY = (playBot - playTop) / pitchSpanY;
    const homeZoom = Math.min(2.2, Math.max(1.22, Math.min(zoomX, zoomY)));

    let camTx = homeX;
    let camTy = homeY;
    let camTZoom = homeZoom;
    let isFollowing = false;

    if (runPlay && state === 'running') {
      const rp = runPlay;
      isFollowing = true;
      if (rp.phase === 'chase' || rp.phase === 'pickup') {
        const bk = Math.min(1, (now - rp.t0) / rp.ballOutDur);
        const ease = 1 - Math.pow(1 - bk, 1.7);
        const bx = m + (rp.to[0] * W - m) * ease;
        const by = hitY + (rp.to[1] * H - hitY) * ease;
        camTx = m + (bx - m) * 0.90;
        camTy = homeY + (by - homeY) * 0.90;
        camTZoom = 1.06; // sweeping broadcast follow across the huge outfield!
      } else if (rp.phase === 'throw') {
        const tp = Math.min(1, (now - rp.throwT0) / rp.throwDur);
        const fx0 = rp.to[0] * W, fy0 = rp.to[1] * H;
        const tgtX = rp.throwTarget === 'stumps' ? m : wkX;
        const tgtY = rp.throwTarget === 'stumps' ? nearStumpsY : wkY;
        const bx = fx0 + (tgtX - fx0) * tp;
        const by = fy0 + (tgtY - fy0) * tp;
        camTx = m + (bx - m) * 0.72;
        camTy = homeY + (by - homeY) * 0.72;
        camTZoom = 1.06 + (homeZoom - 1.06) * tp; // smoothly zoom back into the tight pitch crop!
      } else if (rp.phase === 'settle') {
        camTx = m;
        camTy = nearStumpsY - 12 * ms;
        camTZoom = homeZoom;
      }
    } else if (shot) {
      const k = Math.min(1, (now - shot.t) / shot.dur);
      const ease = shot.grounded ? (1 - Math.pow(1 - k, 1.28)) : (1 - Math.pow(1 - k, 1.5));
      const sx = m + (shot.to[0] * W - m) * ease;
      const sy = hitY + (shot.to[1] * H - hitY) * ease;
      isFollowing = true;
      if (k < 0.88) {
        camTx = m + (sx - m) * 0.92;
        camTy = homeY + (sy - homeY) * 0.92;
        camTZoom = shot.runs === 6 ? 0.92 : (shot.runs === 4 && shot.grounded) ? 1.12 : shot.runs === 4 ? 1.04 : 1.14;
      } else {
        // Hold briefly near the red-blue boundary / catch then glide back
        camTx = m + (sx - m) * 0.82;
        camTy = homeY + (sy - homeY) * 0.82;
        camTZoom = shot.grounded ? 1.08 : 1.00;
      }
    }

    if (!cam.ready) {
      cam.x = camTx; cam.y = camTy; cam.zoom = camTZoom; cam.ready = true;
    } else {
      const lerpAmt = 1 - Math.exp(-dt * (isFollowing ? 6.2 : 4.0));
      cam.x += (camTx - cam.x) * lerpAmt;
      cam.y += (camTy - cam.y) * lerpAmt;
      cam.zoom += (camTZoom - cam.zoom) * lerpAmt;
    }

    // Dark stadium stand surround fills any extreme edge during huge SIXes
    g.fillStyle = '#071222';
    g.fillRect(0, 0, W, H);

    // --- ENTER WORLD CAMERA TRANSFORM ---
    g.save();
    g.translate(W / 2, playCenterY);
    g.scale(cam.zoom, cam.zoom);
    g.translate(-cam.x, -cam.y);

    // Blit pre-rendered HUGE real-scale stadium world in ONE ultra-fast GPU call!
    g.drawImage(bgCanvas, wLeft, wTop, wW, wH);

    // Subtle animated crowd wave along the upper outer stadium rim
    crowdBoost = Math.max(0, crowdBoost - dt * 0.9);
    const crowdCols = ['#94a3b8', '#fde047', '#38bdf8', '#f87171', '#34d399', '#e2e8f0'];
    for (let i = 0; i < 36; i++) {
      const cx = bLeft + (i + 0.5) * (bW / 36);
      const wave = Math.sin(now * 0.008 + i * 0.8) * (1.5 + crowdBoost * 5.5);
      g.fillStyle = crowdCols[i % crowdCols.length];
      g.globalAlpha = 0.42 + crowdBoost * 0.50;
      g.fillRect(cx - 2, bTop - 32 + (i % 2) * 10 + wave, 4.5, 4.5);
    }
    g.globalAlpha = 1;

    // Subtle aiming marker while bowler chooses line (room mode)
    if (mode === 'room' && myRole() === 'bowl' && state === 'choosing') {
      const aimLine = parseFloat($('line-slider').value) || 0;
      const spec = DELIVERY_SPECS[selectedType] || DELIVERY_SPECS.fast;
      const ay = bowlerRelY + (hitY - bowlerRelY) * spec.bounce;
      const ax = m + aimLine * 34;
      const pulseR = 11 + Math.sin(now * 0.01) * 3;
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(ax, ay, pulseR, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(56,189,248,0.28)';
      g.beginPath(); g.arc(ax, ay, 5, 0, Math.PI * 2); g.fill();
    }

    // Sweet-spot glowing crease line when ball is approaching
    let p = 0;
    if (state === 'ball' && deliv) {
      p = (now - deliv.t0) / deliv.dur;
      const proximity = Math.max(0, 1 - Math.abs(p - 1) * 4.2);
      if (proximity > 0) {
        g.fillStyle = `rgba(253,224,71,${0.18 + proximity * 0.35})`;
        g.fillRect(m - botPW / 2 - 14, hitY - 4, botPW + 28, 12);
        g.fillStyle = `rgba(253,224,71,${0.32 + proximity * 0.65})`;
        g.fillRect(m - botPW / 2 - 10, hitY - 1, botPW + 20, 6);
      }
      // Show pitch bounce marker
      const bx = m + deliv.line * 26 * deliv.bounce;
      const by = bowlerRelY + (hitY - bowlerRelY) * deliv.bounce;
      if (p < deliv.bounce + 0.15) {
        g.strokeStyle = 'rgba(255,255,255,0.55)';
        g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(bx, by, 9, 4, 0, 0, Math.PI * 2); g.stroke();
      }
    }

    // 5. All 9 fielders placed neatly INSIDE the circular boundary oval! (uses top-level F_ANGLES)
    const shotK = shot ? Math.min(1, (now - shot.t) / shot.dur) : 0;
    FIELDERS.forEach((f, i) => {
      const [ang, dist] = F_ANGLES[i] || [0, 0.6];
      let fx = m + Math.cos(ang) * bRx * dist;
      let fy = bCenterY + Math.sin(ang) * bRy * dist;
      let runAnim = 0;
      if (runPlay && i === runPlay.fieldIdx) {
        if (runPlay.phase === 'chase' || runPlay.phase === 'pickup') {
          const ch = Math.min(1, (now - runPlay.t0) / runPlay.fielderDur);
          const easeC = 1 - Math.pow(1 - ch, 1.35);
          fx += (runPlay.to[0] * W - fx) * easeC;
          fy += (runPlay.to[1] * H - fy) * easeC;
          if (ch < 0.98) {
            runAnim = now * 0.032;
            if (Math.random() < 0.22) {
              particles.push({ x: fx, y: fy + 10 * ms, vx: (Math.random() - 0.5) * 18, vy: -8 - Math.random() * 12, r: 2.0, color: 'rgba(200,230,190,0.65)', life: 0.28, t: 0, g: 25 });
            }
          }
        } else {
          // After throwing, fielder jogs smoothly back to their fielding position
          const backP = Math.min(1, (now - runPlay.throwT0) / (runPlay.throwDur + 360));
          fx = runPlay.to[0] * W + (fx - runPlay.to[0] * W) * backP * 0.7;
          fy = runPlay.to[1] * H + (fy - runPlay.to[1] * H) * backP * 0.7;
          if (backP < 0.95) runAnim = now * 0.024;
        }
      } else if (shot) {
        const isPrimary = i === shot.fieldIdx;
        const isHelper = shot.runs >= 4 && (i === (shot.fieldIdx + 2) % FIELDERS.length || i === (shot.fieldIdx + 4) % FIELDERS.length);
        if (isPrimary) {
          fx += (shot.to[0] * W - fx) * shot.chase * shotK;
          fy += (shot.to[1] * H - fy) * shot.chase * shotK;
          runAnim = now * 0.03;
        } else if (isHelper) {
          fx += (shot.to[0] * W - fx) * 0.32 * shotK;
          fy += (shot.to[1] * H - fy) * 0.32 * shotK;
          runAnim = now * 0.026;
        }
      }
      const fColor = bowlingTeam().color || '#1d4ed8';
      drawPerson(fx, fy + 12 * ms, {
        shirt: fColor, scale: 0.70 * ms,
        bob: runAnim ? Math.abs(Math.sin(runAnim)) * -2 : Math.sin(now * 0.004 + i) * 0.9,
        run: runAnim,
        armAngle: runPlay && i === runPlay.fieldIdx && runPlay.phase === 'throw' ? -1.4 : (runAnim ? Math.sin(runAnim) * 0.8 : 0),
        num: i + 2
      });
    });

    // 6. Bowler (run-up + bowling arm wind-up) — properly spaced on mobile
    const fKitColor = bowlingTeam().color || '#1d4ed8';
    const bKitColor = battingTeam().color || '#ea580c';
    const curBowlIdx = currentBowlerIdx(bowlingTeam());
    const curBowlName = (bowlingTeam().players[curBowlIdx] || {}).name || 'Bowler';
    const bowlRun = state === 'ball' && deliv ? Math.min(1, (now - deliv.t0) / 260) : 0;
    const armSpin = state === 'ball' && deliv ? Math.min(Math.PI * 2, ((now - deliv.t0) / 260) * Math.PI * 2) : -0.3;
    const showFieldTags = state !== 'ball';
    drawPerson(m - pitchW * 0.42 - 8 * ms, bowlerRelY - 10 * ms + 18 * ms * bowlRun, {
      shirt: fKitColor, scale: 0.78 * ms,
      run: bowlRun > 0 && bowlRun < 1 ? now * 0.03 : 0,
      armAngle: -armSpin,
      num: curBowlIdx + 1,
      label: showFieldTags ? curBowlName : '',
      labelAccent: '#7dd3fc'
    });

    // Far stumps
    drawStumps(m, bowlerRelY - 4 * ms, 18 * ms, 8.5 * ms, 0);

    // Near stumps (with cartwheel animation on bowled!)
    const fallP = bowledAnim ? Math.min(1, (now - bowledAnim.t) / 480) : 0;
    drawStumps(m, nearStumpsY, 25 * ms, 10.5 * ms, fallP);

    // Wicketkeeper behind stumps (rises slightly when catching the return throw!)
    const wkCatching = runPlay && runPlay.phase === 'settle' && !runPlay.isRunOut;
    drawPerson(wkX, wkY, { shirt: fKitColor, pads: true, wk: true, helmet: false, scale: 0.80 * ms, crouch: !wkCatching, num: 'WK' });

    // Compute live Striker & Runner (Non-Striker) positions cleanly beside the pitch creases!
    const botCreaseY = hitY + 12 * ms;
    let batX = m + pitchW * 0.44 + 4 * ms, batY = botCreaseY, batRun = 0, batScale = 0.94 * ms;
    let runX = m + pitchW * 0.36 + 2 * ms, runY = topCreaseY + 6 * ms, runRun = 0, runScale = 0.78 * ms;
    let batIsRunning = false;

    if (runPlay && state === 'running') {
      const rp = runPlay;
      // Advance batter running leg
      if (rp.running) {
        const legP = Math.min(1, (now - rp.legT0) / rp.legDur);
        const dir = rp.swap ? -1 : 1; // 1: bottom->top, -1: top->bottom
        const tBot = dir === 1 ? legP : 1 - legP;
        const tTop = 1 - tBot;
        batY = botCreaseY + (topCreaseY - botCreaseY) * tBot;
        runY = botCreaseY + (topCreaseY - botCreaseY) * tTop;
        batX = m + (28 + (1 - tBot) * 10) * ms;
        runX = m + (-26 + tTop * 4) * ms;
        batScale = (1.12 - tBot * 0.24) * ms;
        runScale = (1.12 - tTop * 0.24) * ms;
        batRun = now * 0.036;
        runRun = now * 0.036 + 1.4;
        batIsRunning = true;
        if (legP >= 1) {
          rp.completedRuns++;
          rp.swap = !rp.swap;
          sfx.click();
          lastPopups.push({ text: `+1 RUN (${rp.completedRuns})`, x: 0.5, y: 0.48, t: now, color: '#6ee7b7' });
          if (rp.queuedExtra && rp.completedRuns < 4 && rp.phase !== 'done') {
            rp.queuedExtra = false;
            rp.legT0 = now;
            setStatus(`Running for ${rp.completedRuns + 1}!`, 'good');
          } else {
            rp.running = false;
            rp.queuedExtra = false;
            setStatus(`Completed ${rp.completedRuns}! Tap RUN for more or hold.`, 'good');
          }
          updateActionBtn();
        }
      } else {
        const tBot = rp.swap ? 1 : 0;
        const tTop = 1 - tBot;
        batY = botCreaseY + (topCreaseY - botCreaseY) * tBot;
        runY = botCreaseY + (topCreaseY - botCreaseY) * tTop;
        batX = m + (28 + (1 - tBot) * 10) * ms;
        runX = m + (-26 + tTop * 4) * ms;
        batScale = (1.12 - tBot * 0.24) * ms;
        runScale = (1.12 - tTop * 0.24) * ms;
      }

      // Hard anti-hang safety ceiling on runPlay (e.g., if tab slept)
      if (now - rp.t0 > 7000) {
        finishRunningPlay(false);
      } else {
      // Advance fielder chase -> pickup -> throw (to WK if safe, or stumps if run out) -> brief settle
      const elapsed = now - rp.t0;
      if (rp.phase === 'chase' && elapsed >= rp.fielderDur) {
        rp.phase = 'pickup';
        rp.throwT0 = now;
      } else if (rp.phase === 'pickup' && now - rp.throwT0 >= rp.pickupDur) {
        rp.phase = 'throw';
        rp.throwT0 = now;
        // Aim visually at stumps if a batter is mid-pitch and likely short, else cleanly to WK gloves
        const projLeg = rp.running ? (now + rp.throwDur - rp.legT0) / rp.legDur : 1;
        rp.throwTarget = (rp.running && projLeg < 0.84) ? 'stumps' : 'wk';
        sfx.swing();
      } else if (rp.phase === 'throw') {
        const tp = Math.min(1, (now - rp.throwT0) / rp.throwDur);
        if (tp >= 1) {
          let isRunOut = false;
          if (rp.running) {
            const legP = Math.min(1, (now - rp.legT0) / rp.legDur);
            if (legP >= 0.84) {
              rp.completedRuns++; // diving safe!
              rp.running = false;
            } else {
              isRunOut = true;
            }
          }
          rp.isRunOut = isRunOut;
          rp.phase = 'settle';
          rp.settleT0 = now;
          if (isRunOut) {
            rp.throwTarget = 'stumps';
            bowledAnim = { t: now, active: true };
            triggerShake();
            sfx.wicket();
            spawnSparks(m, nearStumpsY, '#fde68a', 14);
          } else {
            rp.throwTarget = 'wk';
            sfx.bounce();
            spawnSparks(wkX + 4 * ms, wkY - 6 * ms, '#ffffff', 8);
          }
        }
      } else if (rp.phase === 'settle' && now - rp.settleT0 >= 360) {
        finishRunningPlay(rp.isRunOut);
      }
      }
    }

    // Non-striker (Runner) at far crease
    const runName = (batCard[nonStrikerIdx] || {}).name || '';
    drawPerson(runX, runY, {
      shirt: bKitColor, pads: true, helmet: true, scale: runScale,
      bob: runRun ? Math.abs(Math.sin(runRun)) * -2 : Math.sin(now * 0.004 + 1) * 0.8,
      run: runRun,
      armAngle: runRun ? Math.sin(runRun) * 0.7 : -0.15,
      num: nonStrikerIdx + 1,
      label: showFieldTags ? runName : '',
      labelAccent: '#e2e8f0'
    });

    // Batter (Striker) at crease (name tag drawn AFTER bat so bat NEVER covers it!)
    const batName = (batCard[strikerIdx] || {}).name || '';
    const swingAge = now - swingAt;
    const isSwinging = !batIsRunning && swingAge < 290;
    const swingProg = isSwinging ? swingAge / 290 : 0;
    const batAngle = isSwinging
      ? -0.42 + Math.sin(Math.min(1, swingProg * 1.4) * Math.PI * 0.5) * 2.55
      : -0.22 + Math.sin(now * 0.004) * 0.03;

    const strikerY = batY + (batIsRunning ? 0 : 4);
    drawPerson(batX, strikerY, {
      shirt: bKitColor, pads: true, helmet: true, scale: batScale,
      bob: batRun ? Math.abs(Math.sin(batRun)) * -2 : Math.sin(now * 0.005) * 0.8,
      run: batRun,
      armAngle: isSwinging ? -0.9 : (batRun ? Math.sin(batRun) * 0.7 : 0.2),
      num: strikerIdx + 1
    });

    // Wooden cricket bat + swing arc blur (hidden while holding down in sprint pose)
    if (!batIsRunning) {
      g.save();
      g.translate(m + pitchW * 0.28, hitY - 4 * ms);
      g.scale(0.82 * ms, 0.82 * ms);
      if (isSwinging && swingProg < 0.7) {
        g.save();
        g.strokeStyle = `rgba(255,255,255,${(1 - swingProg / 0.7) * 0.45})`;
        g.lineWidth = 14;
        g.beginPath();
        g.arc(0, 0, 44, -0.5, batAngle - 0.15);
        g.stroke();
        g.restore();
      }
      g.rotate(batAngle);
      g.fillStyle = '#0f172a';
      g.fillRect(-3.2, -16, 6.4, 22);
      g.fillStyle = '#38bdf8';
      g.fillRect(-3.2, -14, 6.4, 4);
      const bladeGrd = g.createLinearGradient(-7, 6, 7, 50);
      bladeGrd.addColorStop(0, '#f3d293');
      bladeGrd.addColorStop(0.5, '#dfb062');
      bladeGrd.addColorStop(1, '#c89143');
      g.fillStyle = bladeGrd;
      g.beginPath();
      g.roundRect(-7.2, 5, 14.4, 44, 3);
      g.fill();
      g.strokeStyle = '#8d5b20';
      g.lineWidth = 1;
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.fillRect(-1.2, 7, 2.4, 38);
      g.restore();
    }

    // Draw striker name tag ON TOP of bat so it's always 100% readable!
    if (batName && showFieldTags) {
      drawNameTag(batX + 2 * ms, strikerY + 7 * batScale, batName.replace(/\s*\(C\)$/, '') + '*', '#fde68a');
    }

    // 7. Live bowled ball with realistic bounce & swing curve!
    if (state === 'ball' && deliv) {
      const clampedP = Math.min(1.4, p);
      const bPt = deliv.bounce;
      const latSwing = deliv.swing * 22 * Math.max(0, (clampedP - bPt * 0.5) / (1 - bPt * 0.5));
      const bx = m + deliv.line * 26 * clampedP + latSwing * clampedP;
      const by = bowlerRelY + (hitY - bowlerRelY) * clampedP;

      // Height off ground for parabolic arc + bounce
      let height;
      if (clampedP < bPt) {
        const u = clampedP / bPt;
        height = (1 - u * u) * 26;
      } else {
        if (!deliv.bounced) {
          deliv.bounced = true;
          sfx.bounce();
          spawnDust(bx, by);
        }
        const u = Math.min(1, (clampedP - bPt) / (1 - bPt));
        height = Math.sin(u * Math.PI * 0.85) * 16;
      }

      const br = 4.5 + clampedP * 5.2;
      // Trail
      trail.push({ x: bx, y: by - height, r: br * 0.72, t: now });
      trail = trail.filter(pt => now - pt.t < 120);
      trail.forEach((pt, idx) => {
        const alpha = (idx / trail.length) * 0.35;
        g.fillStyle = `rgba(255,255,255,${alpha})`;
        g.beginPath(); g.arc(pt.x, pt.y, pt.r * (idx / trail.length), 0, Math.PI * 2); g.fill();
      });

      // Shadow
      g.fillStyle = 'rgba(0,0,0,0.34)';
      g.beginPath(); g.ellipse(bx, by + 2, br * 0.9, br * 0.42, 0, 0, Math.PI * 2); g.fill();
      // Ball
      drawBall(bx, by - height, br, now * 0.025);

      // Timeout miss check (+ bowler anti-hang recovery if opponent's packet is ever lost)
      if (now - deliv.t0 > deliv.dur + 215) {
        if (mode !== 'room' || myRole() === 'bat') {
          if (lastMissedSeq !== deliv.seq) {
            lastMissedSeq = deliv.seq;
            const res = buildMissResult('No shot', deliv.seq);
            if (mode === 'room') netSend(Object.assign({ type: 'BALL_RESULT', inn }, res));
            applyBallResult(res, true);
          }
        } else if (!waitingResult && now - deliv.t0 > deliv.dur + 420) {
          waitingResult = true;
          setStatus(`Waiting for ${batterName()}'s shot…`);
        } else if (now - deliv.t0 > deliv.dur + 9500 && lastResultSeq < deliv.seq) {
          // Failsafe: never hang forever if batter lagged out / phone locked mid-ball
          const res = buildMissResult('Timed out', deliv.seq);
          netSend(Object.assign({ type: 'BALL_RESULT', inn }, res));
          applyBallResult(res, false);
        }
      }
    }

    // 8. Hit ball trajectory / live outfield ball & fielder throw back to stumps
    if (runPlay && state === 'running') {
      const rp = runPlay;
      if (rp.phase === 'chase' || rp.phase === 'pickup') {
        const bk = Math.min(1, (now - rp.t0) / rp.ballOutDur);
        const ease = 1 - Math.pow(1 - bk, 1.85);
        const bx = m + (rp.to[0] * W - m) * ease;
        const by = hitY + (rp.to[1] * H - hitY) * ease;
        // Authentic grounded 2-bounce skip-and-roll toward the fielder!
        let hOff = 0;
        if (bk < 0.36) hOff = Math.sin((bk / 0.36) * Math.PI) * 14;
        else if (bk < 0.62) hOff = Math.sin(((bk - 0.36) / 0.26) * Math.PI) * 6.5;
        else if (bk < 0.78) hOff = Math.sin(((bk - 0.62) / 0.16) * Math.PI) * 2.5;
        if (bk < 0.96 && hOff < 1.2 && Math.random() < 0.28) {
          particles.push({ x: bx, y: by + 2, vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 10, r: 1.8, color: 'rgba(220,245,205,0.65)', life: 0.22, t: 0, g: 24 });
        }
        g.fillStyle = 'rgba(0,0,0,0.32)';
        g.beginPath(); g.ellipse(bx, by + 2, 5.5, 2.5, 0, 0, Math.PI * 2); g.fill();
        drawBall(bx, by - hOff, 5.8, now * 0.036);
      } else if (rp.phase === 'throw') {
        const tp = Math.min(1, (now - rp.throwT0) / rp.throwDur);
        const fx0 = rp.to[0] * W, fy0 = rp.to[1] * H;
        const tgtX = rp.throwTarget === 'stumps' ? m : wkX + 4 * ms;
        const tgtY = rp.throwTarget === 'stumps' ? nearStumpsY : wkY - 6 * ms;
        const tx = fx0 + (tgtX - fx0) * tp;
        const ty = fy0 + (tgtY - fy0) * tp;
        const hOff = Math.sin(tp * Math.PI) * 28;
        // Fast throw streak line
        const p0 = Math.max(0, tp - 0.18);
        g.strokeStyle = 'rgba(255,255,255,0.48)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(fx0 + (tgtX - fx0) * p0, fy0 + (tgtY - fy0) * p0 - Math.sin(p0 * Math.PI) * 28);
        g.lineTo(tx, ty - hOff);
        g.stroke();
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.beginPath(); g.ellipse(tx, ty + 2, 5.5, 2.5, 0, 0, Math.PI * 2); g.fill();
        drawBall(tx, ty - hOff, 6.2, now * 0.045);
      } else if (rp.phase === 'settle' && !rp.isRunOut) {
        // Ball cleanly held in wicketkeeper's gloves
        drawBall(wkX + 4 * ms, wkY - 6 * ms, 5.8, 0);
      }
    } else if (shot) {
      const k = Math.min(1, (now - shot.t) / shot.dur);
      const ease = shot.grounded ? (1 - Math.pow(1 - k, 1.28)) : (1 - Math.pow(1 - k, 1.5));
      const sx = m + (shot.to[0] * W - m) * ease;
      const sy = hitY + (shot.to[1] * H - hitY) * ease;
      let hOff = 0;
      let br = 5.8;

      if (shot.grounded) {
        // Authentic grounded carpet shot: 2 low skimming turf bounces -> fast grass roll past the boundary!
        if (k < 0.24) {
          hOff = Math.sin((k / 0.24) * Math.PI) * 13;
        } else if (k < 0.46) {
          if (!shot.bounced1) { shot.bounced1 = true; sfx.bounce(); spawnDust(sx, sy); }
          hOff = Math.sin(((k - 0.24) / 0.22) * Math.PI) * 7.5;
        } else if (k < 0.62) {
          if (!shot.bounced2) { shot.bounced2 = true; spawnDust(sx, sy); }
          hOff = Math.sin(((k - 0.46) / 0.16) * Math.PI) * 3.0;
        } else {
          hOff = 0;
        }
        br = 5.8 + (hOff > 0 ? hOff * 0.06 : 0);
        // Broadcast-style crisp ground streak trailing along the grass!
        const k0 = Math.max(0, k - 0.20);
        const e0 = 1 - Math.pow(1 - k0, 1.28);
        const tx0 = m + (shot.to[0] * W - m) * e0;
        const ty0 = hitY + (shot.to[1] * H - hitY) * e0;
        g.strokeStyle = 'rgba(125,211,252,0.52)';
        g.lineWidth = 3.2;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(tx0, ty0 + 1); g.lineTo(sx, sy + 1); g.stroke();
        if (k < 0.96 && hOff < 1.5 && Math.random() < 0.42) {
          particles.push({ x: sx, y: sy + 2, vx: (Math.random() - 0.5) * 16, vy: -8 - Math.random() * 12, r: 2.0, color: '#bbf7d0', life: 0.24, t: 0, g: 28 });
        }
      } else if (shot.oneBounce) {
        // Classic lofted one-bounce FOUR!
        if (k < 0.64) {
          hOff = Math.sin((k / 0.64) * Math.PI) * 58 * shot.peak;
        } else {
          if (!shot.bounced1) { shot.bounced1 = true; sfx.bounce(); spawnDust(sx, sy); }
          hOff = Math.sin(((k - 0.64) / 0.36) * Math.PI) * 18;
        }
        br = 5.9 + hOff * 0.06;
        if (shot.runs >= 4 && k < 0.95) {
          particles.push({ x: sx, y: sy - hOff, vx: (Math.random() - 0.5) * 18, vy: (Math.random() - 0.5) * 18, r: 2.6, color: '#38bdf8', life: 0.25, t: 0, g: 0 });
        }
      } else {
        hOff = Math.sin(k * Math.PI) * 58 * shot.peak;
        br = 6 + Math.sin(k * Math.PI) * 4.5 * shot.peak;
        if (shot.runs >= 4 && k < 0.95) {
          particles.push({ x: sx, y: sy - hOff, vx: (Math.random() - 0.5) * 18, vy: (Math.random() - 0.5) * 18, r: 2.8, color: shot.runs === 6 ? '#fde047' : '#38bdf8', life: 0.25, t: 0, g: 0 });
        }
      }

      const shScale = Math.max(0.55, 1 - hOff / 140);
      g.fillStyle = 'rgba(0,0,0,0.32)';
      g.beginPath(); g.ellipse(sx, sy + 2, 6.8 * shScale, 3.0 * shScale, 0, 0, Math.PI * 2); g.fill();
      drawBall(sx, sy - hOff, br, now * (shot.grounded ? 0.048 : 0.03));
    }

    // 9. Impact ring flash
    if (impactFlash > 0) {
      impactFlash = Math.max(0, impactFlash - dt * 3.8);
      g.strokeStyle = `rgba(253,224,71,${impactFlash})`;
      g.lineWidth = 4 * impactFlash;
      g.beginPath();
      g.arc(m, hitY, 16 + (1 - impactFlash) * 46, 0, Math.PI * 2);
      g.stroke();
    }

    // 10. Particles (dust, sparks, confetti)
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.t += dt;
      if (pt.t >= pt.life) { particles.splice(i, 1); continue; }
      pt.vy += pt.g * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      const alpha = 1 - pt.t / pt.life;
      g.globalAlpha = alpha;
      g.fillStyle = pt.color;
      if (pt.rect) {
        g.save();
        g.translate(pt.x, pt.y);
        g.rotate(pt.t * 8);
        g.fillRect(-pt.r, -pt.r * 0.6, pt.r * 2, pt.r * 1.2);
        g.restore();
      } else {
        g.beginPath(); g.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); g.fill();
      }
    }
    g.globalAlpha = 1;

    // --- EXIT WORLD CAMERA TRANSFORM (HUD popups, banners & timing meter stay crisp in screen space!) ---
    g.restore();

    // 11. Floating timing popup badges
    for (let i = lastPopups.length - 1; i >= 0; i--) {
      const pop = lastPopups[i];
      const age = (now - pop.t) / 900;
      if (age >= 1) { lastPopups.splice(i, 1); continue; }
      g.save();
      g.globalAlpha = 1 - age;
      g.font = '900 18px Outfit, system-ui, sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(0,0,0,0.65)';
      const py = H * pop.y - age * 46;
      g.strokeText(pop.text, W * pop.x, py);
      g.fillStyle = pop.color;
      g.fillText(pop.text, W * pop.x, py);
      g.restore();
    }

    // 12. Big broadcast banner (SIX!, FOUR!, BOWLED!, CAUGHT!)
    if (banner) {
      const age = (now - banner.t) / 1100;
      if (age < 1) {
        const popScale = age < 0.16 ? 0.4 + (age / 0.16) * 0.72 : 1.0 + Math.sin(age * 4) * 0.03;
        g.save();
        g.translate(m, H * 0.39);
        g.scale(popScale, popScale);
        g.globalAlpha = age > 0.78 ? (1 - age) / 0.22 : 1;
        g.font = '900 50px Outfit, system-ui, sans-serif';
        g.textAlign = 'center';
        g.lineWidth = 9;
        g.strokeStyle = 'rgba(6,13,24,0.92)';
        g.strokeText(banner.text, 0, 0);
        g.fillStyle = banner.color;
        g.fillText(banner.text, 0, 0);
        g.restore();
      }
    }

    // 13. Subtle timing meter arc when ball approaching batter
    if (state === 'ball' && deliv && (mode !== 'room' || myRole() === 'bat')) {
      const bw = Math.min(190, W * 0.52), bh = 9;
      const bx = m - bw / 2, by = H * 0.80;
      g.fillStyle = 'rgba(6,13,24,0.68)';
      g.beginPath(); g.roundRect(bx - 3, by - 3, bw + 6, bh + 6, 8); g.fill();
      // Zones (tighter skill-based sweet spot)
      g.fillStyle = 'rgba(239,68,68,0.48)';
      g.fillRect(bx, by, bw, bh);
      g.fillStyle = 'rgba(56,189,248,0.78)';
      g.fillRect(bx + bw * 0.78, by, bw * 0.18, bh);
      g.fillStyle = '#fde047';
      g.fillRect(bx + bw * 0.84, by, bw * 0.06, bh);
      // Marker
      const mp = Math.max(0, Math.min(1.06, p * 0.87));
      const mx = bx + mp * bw;
      g.fillStyle = '#fff';
      g.beginPath(); g.roundRect(mx - 3, by - 4, 6, bh + 8, 3); g.fill();
    }

    requestAnimationFrame(draw);
  }

  // Cleanup on tab close
  window.addEventListener('beforeunload', () => {
    if (!room.active) return;
    if (room.transport === 'server' && navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify({ code: room.code, role: room.isHost ? 'host' : 'guest', msg: { type: 'BYE' } })], { type: 'application/json' });
      navigator.sendBeacon('/api/room/send', blob);
    } else {
      netSend({ type: 'BYE' });
    }
  });

  // Auto-open Join tab if ?room=CODE is present in URL
  const urlRoom = new URLSearchParams(location.search).get('room');
  if (urlRoom) {
    const clean = urlRoom.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (clean.length === 5) {
      $('home-overlay').hidden = true;
      $('room-overlay').hidden = false;
      $('join-code').value = clean;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === 'join'));
      $('tab-create').style.display = 'none';
      $('tab-join').style.display = 'flex';
    }
  }

  // Initial boot
  rollRandomChallenge();
  resetMatchVars();
  document.querySelectorAll('.sdir').forEach(btn => {
    btn.addEventListener('click', () => {
      ensureAudio();
      sfx.click();
      shotDir = btn.dataset.dir || 'str';
      document.querySelectorAll('.sdir').forEach(b => b.classList.toggle('active', b === btn));
    });
  });
  $('loft-toggle').addEventListener('click', () => {
    ensureAudio();
    sfx.click();
    shotLoft = !shotLoft;
    const btn = $('loft-toggle');
    btn.textContent = shotLoft ? 'LOFT' : 'GROUND';
    btn.dataset.loft = shotLoft ? 'loft' : 'ground';
    btn.setAttribute('aria-pressed', shotLoft ? 'true' : 'false');
    btn.classList.toggle('loft-on', shotLoft);
  });

  updateControlsVisibility();
  updateActionBtn();
  hud();
  requestAnimationFrame(draw);
})();
