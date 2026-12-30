/* Chess Bully: app */
{
const D = self.CB_DATA, A = self.CB_ART, E = self.CB_ENGINE;
const $ = (s, r=document) => r.querySelector(s);
// ?slot=a or ?slot=b keeps a separate save, so two copies of the app can sit side by side on one screen (used to check friend games)
const SLOT = (/[?&]slot=([ab])(&|$)/.exec(location.search) || [])[1] || '';
if (SLOT && self.Storage){ const P = Storage.prototype, g = P.getItem, st = P.setItem, rm = P.removeItem;
  P.getItem = function(k){ return g.call(this, SLOT + ':' + k); }; P.setItem = function(k, v){ return st.call(this, SLOT + ':' + k, v); }; P.removeItem = function(k){ return rm.call(this, SLOT + ':' + k); }; }
// iPhone Safari's newer floating bar sits on top of the page, so the home screen keeps clear of it
function barPad(){
  const ua = navigator.userAgent || '', standalone = navigator.standalone || (self.matchMedia && matchMedia('(display-mode: standalone)').matches);
  const tall = Math.max(screen.width || 0, screen.height || 0), portrait = innerHeight > innerWidth;
  const over = /iPhone|iPod/.test(ua) && !standalone && portrait && tall && tall - innerHeight < 120;
  document.documentElement.style.setProperty('--bar-b', over ? '96px' : '0px');
}
barPad(); addEventListener('resize', barPad);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick = (a) => a[Math.floor(Math.random()*a.length)];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const COACH = Object.fromEntries((D.ALL_COACHES || D.COACHES).map(c => [c.id, c]));
const main = $('#main');

/* ---------------- dates ---------------- */
function dayKey(d=new Date()){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function addDays(k, n){ const [y,m,d] = k.split('-').map(Number); return dayKey(new Date(y, m-1, d+n)); }
function weekKey(d=new Date()){ const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const day = (t.getDay()+6)%7; t.setDate(t.getDate()-day); return dayKey(t); }
function dayNum(k=dayKey()){ const [y,m,d] = k.split('-').map(Number); return Math.floor(Date.UTC(y,m-1,d)/86400000); }

/* ---------------- state ---------------- */
const KEY = 'chessbully.preview6'; // test copy: its own save
const fresh = () => ({ v:1, nick:'', level:'', respect:0, weekKey:weekKey(), weekRespect:0, streak:0, bestStreak:0, lastDay:'', days:[],
  quests:{ day:'', prog:{} , swept:false}, coaches:{}, blunders:[], lessons:{}, traps:{}, puzzles:{ m1:[], tac:[] }, daily:{ day:'', done:false }, openings:{}, endgames:{},
  games:[], themes:{}, fixed:0, wins:0, versus:{ played:0, won:0 }, tourneys:0,
  settings:{ sound:true, voice:false, blurBg:true, radar:true, pause:true, eval:false, skin:'park', flip:true, three:true, ambient:true, place:'auto', remind:'19:00' }, updatedAt:0 });
let S = fresh();
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(fresh(), JSON.parse(raw)); S.settings = Object.assign(fresh().settings, S.settings); } catch(e){}
let saveT = null;
function save(){
  S.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){}
  clearTimeout(saveT); saveT = setTimeout(cloudSave, 1500);
}
// the first rival of every league is always open, so you can jump into any league
const isLeagueFirst = (id) => D.LEAGUES.some(l => l.ids[0] === id);
/* Your level: a rating that starts from the level you picked and moves with every game, so matches stay fair. */
const LV_START = { new: 300, moves: 600, casual: 900, club: 1200, pro: 1500, master: 1800 };
function myLv(){ if (typeof S.rating !== 'number' || !isFinite(S.rating)) S.rating = LV_START[S.level] || 600; return Math.round(S.rating); }
function rateGame(opp, score, k = 32){ const me = myLv(); if (typeof opp !== 'number' || !isFinite(opp)) return; const e = 1 / (1 + Math.pow(10, (opp - me) / 400)); S.rating = Math.max(100, Math.min(3000, me + k * (score - e))); save(); }
const lvOf = (x) => { const n = Number(x); return isFinite(n) && n >= 100 && n <= 3000 ? Math.round(n) : 600; };
// after two losses in a row a rival plays a notch softer (three notches at most) until you win or draw
const fairEase = (c) => { const ls = coachRec(c.id).ls || 0; return ls >= 2 ? Math.min(3, ls - 1) : 0; };
function fairPlay(c){ const e = fairEase(c); return e && D.playAt ? Object.assign({}, c.play, D.playAt(Math.max(0, c.elo - 150 * e))) : c.play; }
const ON_LADDER = new Set(D.LEAGUES.flatMap(l => l.ids));
const WINS = D.WINS_TO_PASS || 3;
let CUR_LG = 'beginner';
// each of the six lives in one level, so their record is always kept under that level
const homeLg = (id) => { const l = D.LEAGUES.find(x => x.ids.includes(id)); return l ? l.id : CUR_LG; };
const recKey = (id, lg) => ON_LADDER.has(id) ? (lg || homeLg(id)) + ':' + id : id;
function coachRec(id, lg){ const k = recKey(id, lg); return S.coaches[k] || (S.coaches[k] = { w:0, l:0, d:0, unlocked: ON_LADDER.has(id) }); }
/* each level's rival plays harder after every win against them, up to their level's top strength */
const stepsNow = () => Object.fromEntries(D.LEAGUES.map(l => [l.id, Math.min(WINS - 1, coachRec(l.ids[0], l.id).w || 0)]));
function tuneAll(){ D.applyLeague(null, stepsNow()); }
function setLeague(lg){ if (!LEAGUE[lg]) lg = 'beginner'; CUR_LG = lg; tuneAll(); S.lg = lg; }
/* Six levels, one rival each. Beat that rival 3 times to move up. Any level is open any time. */
const LEAGUE = Object.fromEntries(D.LEAGUES.map(l => [l.id, l]));
const leagueOf = (id) => LEAGUE[homeLg(id)] || LEAGUE.beginner;
const LADDER = () => LEAGUE[CUR_LG];
const rivalOf = (l) => COACH[l.ids[0]];
const leagueDone = (l) => Math.min(WINS, coachRec(l.ids[0], l.id).w || 0);
const passed = (l) => leagueDone(l) >= WINS || !!coachRec(l.ids[0], l.id).promoted;
const leagueOpen = (l) => true;
function inOrder(){ D.LEAGUES.forEach(l => { coachRec(l.ids[0], l.id).unlocked = true; }); }
/* Dec 22: every level had the same ten rivals. Old progress from before that carries over: each old rival beaten in a level
   counts as two of the ten there, and a beaten boss counts as the whole level. */
{ if (!S.lv6){ S.coaches = S.coaches || {};
    D.OLD6.forEach(l => { const k = l.ids.filter(id => S.coaches[id] && S.coaches[id].w).length; if (!k) return;
      const n = k >= l.ids.length ? D.LADDER10.length : Math.min(D.LADDER10.length, 2 * k);
      D.LADDER10.slice(0, n).forEach(id => { const key = l.id + ':' + id, r = S.coaches[key] || (S.coaches[key] = { w:0, l:0, d:0 }); r.w = Math.max(1, r.w || 0); });
      if (k >= l.ids.length){ const key = l.id + ':kingmaker'; (S.coaches[key] || (S.coaches[key] = { w:1, l:0, d:0 })).promoted = true; } });
    S.lv6 = 1; } }
/* Dec 30: one rival per level. What you'd done in each level carries over as 0 to 3 wins against that level's rival,
   and a level you'd finished stays finished. */
{ if (!S.lv7){ S.coaches = S.coaches || {};
    D.LEAGUES.forEach(l => { const old = (id) => S.coaches[l.id + ':' + id];
      const k = D.LADDER10.filter(id => old(id) && old(id).w).length, fin = k >= D.LADDER10.length || !!(old('kingmaker') && old('kingmaker').promoted);
      const key = l.id + ':' + l.ids[0], r = S.coaches[key] || (S.coaches[key] = { w:0, l:0, d:0 });
      r.w = fin ? WINS : Math.min(WINS - 1, Math.round(k * WINS / D.LADDER10.length)); r.ls = 0;
      if (fin) r.promoted = true; r.unlocked = true; });
    if (S.lg && LEAGUE[S.lg] && passed(LEAGUE[S.lg])){ const i = D.LEAGUES.indexOf(LEAGUE[S.lg]); S.lg = (D.LEAGUES.slice(i).find(l => !passed(l)) || LEAGUE[S.lg]).id; }
    S.lv7 = 1; } }
setLeague(S.lg);
{ inOrder(); try { save(); } catch(e){} S.champ = S.champ || passed(LEAGUE.master); }
function startLeague(lg){ setLeague(lg); inOrder(); S.ladderStart = S.ladderStart || lg; save(); return nextCoach().id; }
function startLadder(level){ return startLeague({ new:'beginner', moves:'rookie', casual:'street', club:'club', pro:'pro', master:'master' }[level] || 'beginner'); }
/* A win against a level's rival: they play harder next time, and the third win sends you up a level
   (the Bully's third makes you the Champ). Returns bonus points. */
function rungBeaten(id){
  const l = LEAGUE[homeLg(id)]; if (!l || l.ids[0] !== id) return 0;
  const r = coachRec(id, l.id), n = Math.min(WINS, r.w || 0), up = D.LEAGUES[D.LEAGUES.indexOf(l) + 1], nm = callName(COACH[id]); let earn = 0;
  tuneAll();
  if (n < WINS && !r.promoted){ setTimeout(() => toast(`${n} down, ${WINS - n} to go. ${nm[0].toUpperCase() + nm.slice(1)} plays harder now.`), 2400); return 0; }
  if (!r.promoted){ r.promoted = true; earn += 100;
    if (up){ setLeague(up.id); INTRO_LG.id = up.id; INTRO.coach = null; save(); setTimeout(() => { toast(`Level up! ${callName(rivalOf(up))[0].toUpperCase() + callName(rivalOf(up)).slice(1)} waits in the ${up.name}`); confetti(); }, 2400); } }
  if (!up && !S.champ){ S.champ = true; earn += 500; setTimeout(() => { toast('You beat the Bully 3 times. You are the CHAMP.'); confetti(); setTimeout(confetti, 700); }, 2400); }
  return earn;
}
// what's left in a level, said plainly
const callName = (c) => ({ bully: 'the Bully', frost: 'the Ice Queen', closer: 'the Closer' })[c.id] || shortName(c);
function winsLine(l){ const n = leagueDone(l), nm = callName(rivalOf(l)), up = D.LEAGUES[D.LEAGUES.indexOf(l) + 1];
  if (passed(l)) return up ? `Level done. ${callName(rivalOf(up))[0].toUpperCase() + callName(rivalOf(up)).slice(1)} is next.` : 'You beat the Bully. You are the Champ.';
  return `${n} of ${WINS} wins. Beat ${nm} ${WINS - n === 1 ? 'one more time' : (WINS - n) + ' times'} to ${up ? 'move up' : 'be the Champ'}.`; }
const pipsHtml = (l) => `<span class="pips" aria-label="${leagueDone(l)} of ${WINS} wins">${Array.from({ length: WINS }, (_, i) => `<i class="${i < leagueDone(l) ? 'on' : ''}"></i>`).join('')}</span>`;
function title(r=S.respect){ let t = D.TITLES[0]; for (const x of D.TITLES) if (r >= x[0]) t = x; return t[1]; }
function nextTitle(r=S.respect){ return D.TITLES.find(x => x[0] > r); }
function rollWeek(){ const wk = weekKey(); ledger(); if (S.weekKey !== wk){ S.weekKey = wk; S.weekRespect = 0; S.pl.wk = {}; S.pl.wkStart = 0; S.pl.wkKey = wk; } }
// where your points came from: kept per kind, all time and this week. Points from before this list started are counted once, as "Earlier".
function ledger(){ if (!S.pl || typeof S.pl !== 'object') S.pl = { all: {}, wk: {}, allStart: S.respect | 0, wkStart: S.weekRespect | 0, wkKey: S.weekKey }; return S.pl; }
function ptsKind(why, n){ const w = String(why || '').toLowerCase();
  if (n < 0) return 'cost';
  if (/streak/.test(w)) return 'streak'; if (/daily sweep/.test(w)) return 'daily';
  if (/puzzle|tactic|trap|blunder/.test(w)) return 'puzzles';
  if (/lesson|step|quiz|warm-up|square|fact|opening|endgame/.test(w)) return 'lessons';
  return 'games'; }
const PTS_KINDS = [['lessons', 'Lessons'], ['games', 'Games'], ['puzzles', 'Puzzles and traps'], ['streak', 'Daily streak bonus'], ['daily', 'Daily goals'], ['cost', 'Hints and take-backs (cost points)']];
function addRespect(n, why){
  n = Math.round(n); if (!n) return;
  rollWeek();
  const before = title();
  const L = ledger(), k = ptsKind(why, n), r0 = S.respect, w0 = S.weekRespect;
  S.respect = Math.max(0, S.respect + n); S.peak = Math.max(S.peak || 0, S.respect); S.weekRespect = Math.max(0, Math.min(S.respect, S.weekRespect + n));
  L.all[k] = (L.all[k] || 0) + (S.respect - r0); L.wk[k] = (L.wk[k] || 0) + (S.weekRespect - w0);
  save(); paintTop();
  if (n > 0) toast(`+${n} points${why ? ' · ' + why : ''}`, 'resp');
  const after = title();
  if (after !== before && n > 0) setTimeout(() => { toast(`New title: ${after}`); confetti(); }, 900);
  boardSync();
}
function markActive(){
  const today = dayKey();
  if (S.lastDay === today) return;
  S.streak = S.lastDay === addDays(today, -1) ? S.streak + 1 : 1;
  S.bestStreak = Math.max(S.bestStreak, S.streak);
  S.lastDay = today; S.days = [...S.days.filter(d => d >= addDays(today, -40)), today];
  save(); paintTop();
  const bonus = 5 * Math.min(S.streak, 10);
  setTimeout(() => addRespect(bonus, `${S.streak}-day streak`), 400);
}
function quests(){
  const today = dayKey();
  if (S.quests.day !== today) S.quests = { day: today, prog:{}, swept:false };
  const due = dueBlunders().length;
  return [
    { id:'game', text:'Play a game against a rival', need:1 },
    { id:'trap', text:'Crack the trap of the day', need:1 },
    due >= 2 ? { id:'rehab', text:'Fix 2 old slips in a warm-up', need:2 } : { id:'puzzle', text:'Solve 3 puzzles', need:3 },
  ];
}
function questProgress(id, n=1){
  const qs = quests();
  S.quests.prog[id] = (S.quests.prog[id] || 0) + n;
  markActive();
  if (!S.quests.swept && qs.every(q => (S.quests.prog[q.id]||0) >= q.need)){ S.quests.swept = true; setTimeout(() => { addRespect(30, 'daily sweep'); confetti(); }, 1200); }
  save();
}

/* ---------------- platform capabilities (light up when present) ---------------- */
const CAP = { db:null, user:null, room:null, tts:null, downloads:null, uid:null };
async function capsInit(){
  if (!self.claude || !claude.use) return sbInit();
  claude.use('tts').then(t => { CAP.tts = t; }).catch(()=>{});
  claude.use('downloads').then(d => { CAP.downloads = d; }).catch(()=>{});
  claude.use('room').then(r => { CAP.room = r; }).catch(()=>{});
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    CAP.db = db; CAP.user = user;
    if (user) CAP.uid = await user.id();
    if (db && CAP.uid) await cloudLoad();
    if (db) boardListen();
  } catch(e){}
}
async function cloudLoad(){
  try {
    const snap = await CAP.db.doc(`data/users/${CAP.uid}/save`).get();
    if (snap.exists){
      const d = snap.data();
      if (d && d.json){ const remote = JSON.parse(d.json); if ((remote.updatedAt||0) > (S.updatedAt||0)){ S = Object.assign(fresh(), remote); S.settings = Object.assign(fresh().settings, S.settings); try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} applySettings(); paintTop(); route(cur.tab); } }
    }
  } catch(e){}
}
let cloudBusy = false;
async function cloudSave(){
  if (!CAP.db || !CAP.uid || cloudBusy) return;
  cloudBusy = true;
  try { await CAP.db.doc(`data/users/${CAP.uid}/save`).set({ json: JSON.stringify(S), t: Date.now() }); } catch(e){}
  cloudBusy = false;
}
let boardT = null;
function boardSync(){
  clearTimeout(boardT);
  boardT = setTimeout(async () => {
    if (SB.c) return sbReport();
    if (!CAP.db || !CAP.uid || !S.nick) return;
    rollWeek();
    try { await CAP.db.doc(`board/${CAP.uid}`).set({ nick: S.nick.slice(0,16), week: S.weekKey, weekRespect: S.weekRespect, total: S.respect, streak: S.streak, wins: S.wins, t: Date.now() }); } catch(e){}
  }, 1500);
}
let BOARD_ROWS = [];
function boardListen(){
  try {
    CAP.db.collection('board').onSnapshot(snap => {
      BOARD_ROWS = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (cur.tab === 'board') route('board');
    }, () => {});
  } catch(e){}
}
/* ---------------- website backend (Supabase): shared board and live games ---------------- */
const SB = { url: 'https://ffggojbxppjtvplmliep.supabase.co', key: 'sb_publishable_x6TK0SD47lEoL8Vzl7JCMw_BKt3E_LQ', c: null, me: null, failed: false, loadedAt: 0 };
const SB_KEY = 'chessbully.preview6.player';
async function sbInit(){
  SB.failed = true; return; // test copy: no scoreboard, no online games
  try {
    const m = self.__SB_TEST || await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    SB.c = m.createClient(SB.url, SB.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  } catch(e){ SB.failed = true; return; }
  try { const p = JSON.parse(localStorage.getItem(SB_KEY) || 'null'); if (p && p.id && p.s){ SB.me = p; CAP.uid = p.id; } } catch(e){}
  CAP.room = sbLobby();
  sbBoardLoad(true);
  if (S.nick) boardSync();
  setInterval(() => { if (cur.tab === 'board' && !document.hidden) sbBoardLoad(); }, 20000);
  // a phone that slept or switched apps drops the game connection: open it again as soon as the page is back
  const wake = () => { if (document.hidden) return; try { const rt = SB.c.realtime; if (rt && rt.isConnected && !rt.isConnected()) rt.connect(); } catch(e){} };
  document.addEventListener('visibilitychange', wake); addEventListener('online', wake); addEventListener('pageshow', wake);
}
function sbSecret(){ const a = new Uint8Array(24); crypto.getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); }
let sbBusy = false;
async function sbReport(){
  if (!SB.c || !S.nick || sbBusy) return;
  sbBusy = true; rollWeek();
  const stats = { p_nick: S.nick.slice(0,16), p_week: S.weekKey, p_week_respect: S.weekRespect|0, p_total: S.respect|0, p_streak: S.streak|0, p_wins: S.wins|0 };
  try {
    if (!SB.me){
      const s = sbSecret();
      const { data, error } = await SB.c.rpc('cb_register', Object.assign({ p_secret: s }, stats));
      if (error || !data) throw error;
      SB.me = { id: data, s }; CAP.uid = data;
      try { localStorage.setItem(SB_KEY, JSON.stringify(SB.me)); } catch(e){}
    }
    const { error } = await SB.c.rpc('cb_report', Object.assign({ p_id: SB.me.id, p_secret: SB.me.s }, stats));
    if (error && /unknown player/i.test(error.message || '')){ SB.me = null; try { localStorage.removeItem(SB_KEY); } catch(e){} }
    else if (!error && SB.me && avArt(S.avatar) && SB.me.av !== S.avatar){ const r2 = await SB.c.rpc('cb_avatar', { p_id: SB.me.id, p_secret: SB.me.s, p_avatar: S.avatar }); if (!r2.error){ SB.me.av = S.avatar; try { localStorage.setItem(SB_KEY, JSON.stringify(SB.me)); } catch(e){} } }
  } catch(e){}
  sbBusy = false;
  sbBoardLoad(true);
}
async function sbBoardLoad(force){
  if (!SB.c) return;
  if (!force && Date.now() - SB.loadedAt < 4000) return;
  SB.loadedAt = Date.now();
  try {
    const cols = 'id,nick,week,week_respect,total,streak,wins,avatar';
    const [a, b] = await Promise.all([
      SB.c.from('cb_players').select(cols).order('total', { ascending: false }).limit(100),
      SB.c.from('cb_players').select(cols).eq('week', weekKey()).order('week_respect', { ascending: false }).limit(100)
    ]);
    const map = new Map();
    for (const r of [...(a.data || []), ...(b.data || [])]) map.set(r.id, { id: r.id, nick: r.nick, week: r.week, weekRespect: r.week_respect, total: r.total, streak: r.streak, wins: r.wins, av: r.avatar });
    const rows = [...map.values()];
    const changed = JSON.stringify(rows) !== JSON.stringify(BOARD_ROWS);
    BOARD_ROWS = rows;
    if (changed && cur.tab === 'board') route('board');
  } catch(e){}
}
/* a room with the same shape as Claude's: peers, presence, onPeers, on, emit, leave */
function sbChannel(name, key){
  const me = /^p[a-z0-9]{12}$/.test(key || '') ? key : 'p' + sbSecret().slice(0, 12);
  const ch = SB.c.channel(name, { config: { presence: { key: me }, broadcast: { self: false, ack: false } } });
  let pres = {}, last = [], ok = false;
  const peerCbs = new Set(), errCbs = new Set(), upCbs = new Set(), evCbs = { state: new Set(), emote: new Set(), tour: new Set(), res: new Set() };
  let joins = 0;
  const list = () => { const st = ch.presenceState(); return Object.keys(st).map(k => { const metas = st[k] || []; return { peer: k, sameTab: k === me, kind: 'viewer', presence: (metas[metas.length - 1] || {}).p || {} }; }); };
  const fire = () => { const now = list(); const ids = new Set(now.map(p => p.peer)), old = new Set(last.map(p => p.peer));
    const c = { peers: now, joined: now.filter(p => !old.has(p.peer)), left: last.filter(p => !ids.has(p.peer)) }; last = now;
    peerCbs.forEach(f => { try { f(c); } catch(e){} }); };
  ch.on('presence', { event: 'sync' }, fire);
  for (const ev of Object.keys(evCbs)) ch.on('broadcast', { event: ev }, (m) => { const pl = (m && m.payload) || {}; if (pl.from === me) return; evCbs[ev].forEach(f => { try { f({ peer: pl.from, sameTab: false, data: pl.data }); } catch(e){} }); });
  const ready = new Promise((res, rej) => {
    const to = setTimeout(() => rej(new Error('timeout')), 12000);
    ch.subscribe((st) => {
      if (st === 'SUBSCRIBED'){ clearTimeout(to); ok = true; ch.track({ p: pres }).catch(() => {}); if (joins++) upCbs.forEach(f => { try { f(); } catch(e){} }); res(); }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED'){ clearTimeout(to); if (ok) errCbs.forEach(f => { try { f(); } catch(e){} }); rej(new Error(st)); }
    });
  });
  ready.catch(() => {});
  return {
    ready, me,
    onUp: (cb) => { upCbs.add(cb); return () => upCbs.delete(cb); },
    peers: list,
    presence: async (obj) => { pres = Object.assign({}, pres, obj); await ready; return ch.track({ p: pres }); },
    onPeers: (cb, err) => { peerCbs.add(cb); if (err) errCbs.add(err); setTimeout(() => { if (peerCbs.has(cb)) { try { cb({ peers: list(), joined: [], left: [] }); } catch(e){} } }, 0); return () => { peerCbs.delete(cb); if (err) errCbs.delete(err); }; },
    on: (ev, cb) => { (evCbs[ev] || (evCbs[ev] = new Set())).add(cb); return () => evCbs[ev].delete(cb); },
    emit: async (ev, data) => { await ready; return ch.send({ type: 'broadcast', event: ev, payload: { from: me, data } }); },
    leave: async () => { peerCbs.clear(); errCbs.clear(); try { await SB.c.removeChannel(ch); } catch(e){} }
  };
}
function sbLobby(){
  let lob = null;
  const get = () => lob || (lob = sbChannel('cb-lobby'));
  return {
    peers: () => lob ? lob.peers() : [],
    presence: (o) => get().presence(o),
    onPeers: (cb, err) => get().onPeers(cb, err),
    join: async (name, key) => { const r = sbChannel(name, key); await r.ready; return r; }
  };
}
function speak(coach, text){
  if (!S.settings.voice || !CAP.tts || !coach) return;
  CAP.tts.speak(text, { voice: coach.voice, rate: coach.rate }).catch(() => {});
}

/* ---------------- sound (synthesised) ---------------- */
let AC = null;
function tone(f, t=0.08, type='triangle', g=0.15, when=0){
  if (!S.settings.sound) return;
  try {
    AC = AC || new (self.AudioContext || self.webkitAudioContext)();
    const o = AC.createOscillator(), v = AC.createGain();
    o.type = type; o.frequency.value = f; v.gain.value = g;
    o.connect(v); v.connect(AC.destination);
    const s = AC.currentTime + when;
    v.gain.setValueAtTime(g, s); v.gain.exponentialRampToValueAtTime(0.0001, s + t);
    o.start(s); o.stop(s + t + 0.02);
  } catch(e){}
}
const SND = {
  move(){ tone(320, .07, 'square', .06); },
  cap(){ tone(180, .12, 'sawtooth', .09); tone(120, .1, 'square', .06, .03); },
  check(){ tone(880, .1, 'square', .07); tone(660, .12, 'square', .07, .09); },
  good(){ tone(660, .09); tone(990, .12, 'triangle', .15, .08); },
  bad(){ tone(220, .2, 'sawtooth', .08); tone(160, .25, 'sawtooth', .08, .12); },
  win(){ [523,659,784,1046].forEach((f,i) => tone(f, .18, 'triangle', .14, i*.11)); },
  lose(){ [392,330,262].forEach((f,i) => tone(f, .25, 'triangle', .12, i*.16)); },
};

/* ---------------- UI helpers ---------------- */
function nudge(msg){ document.querySelectorAll('.toast.nudge').forEach(t => t.remove()); toast(msg, 'nudge'); }
// a small dark-and-gold note that points at the thing you tapped (a locked rival, a locked league), then fades away.
// It sits just below the button, or above it when there's no room below, and never covers the logo.
function tip(el, msg, ic = 'lock'){
  $$('.tip').forEach(t => t.remove());
  if (!el || !el.getBoundingClientRect){ toast(msg); return; }
  const r = el.getBoundingClientRect(), t = document.createElement('div'); t.className = 'tip';
  t.innerHTML = `${ic ? A.icon(ic) : ''}<span>${esc(msg)}</span>`; document.body.appendChild(t);
  const vw = innerWidth || 402, vh = innerHeight || 874, w = Math.min(t.offsetWidth || 240, vw - 20), h = t.offsetHeight || 40;
  const below = r.bottom + 10 + h < vh - 90; const top = below ? r.bottom + 10 : r.top - h - 10;
  const cx = r.left + r.width / 2, left = Math.max(10, Math.min(vw - 10 - w, cx - w / 2));
  t.style.left = left + 'px'; t.style.top = top + 'px'; t.style.setProperty('--ax', (cx - left) + 'px'); t.classList.add(below ? 'down' : 'up');
  setTimeout(() => t.classList.add('out'), 2200); setTimeout(() => t.remove(), 2600);
}
/* a pop-up over the 3D table goes where nothing is: under the note at the top if the board leaves room there,
   else over the step line under the board, else in the gap between the board and the buttons, else at the very top */
function placePop(t){
  const H = innerHeight || 800, h = Math.max(36, t.offsetHeight || 38);
  const rects = (sel) => $$(sel).filter(e => !e.hidden && e.offsetParent !== null || e.getBoundingClientRect().height).map(e => e.getBoundingClientRect()).filter(r => r.height > 0);
  const top = rects('#main .coachbar, #main .hudcard, #main>.row:first-child').filter(r => r.top < H * .45);
  const below = top.length ? Math.max(...top.map(r => r.bottom)) : 0;
  const box = self.CB_3D && CB_3D.boardBox && CB_3D.boardBox();
  const low = rects('#main .tipbar, #main .gbar, #main #lsBtns, #main .lsfoot, #main .movelist:not(:empty), #main .lscnt, #main .cprog').filter(r => r.top > H * .45);
  const lowTop = low.length ? Math.min(...low.map(r => r.top)) : H;
  let y = null;
  if (box && box.top - below >= h + 12) y = below + (box.top - below - h) / 2;
  else if ($('#main .lscnt') && $('#main .lscnt').getBoundingClientRect().height){ const r = $('#main .lscnt').getBoundingClientRect(); y = r.top + (r.height - h) / 2; }
  else if (box && lowTop - box.bottom >= h + 8) y = box.bottom + (lowTop - box.bottom - h) / 2;
  if (y != null) t.style.top = Math.round(y) + 'px';
}
function toast(msg, cls=''){ const t = document.createElement('div'); t.className = 'toast ' + cls; t.textContent = msg; document.body.appendChild(t);
  // over the 3D table the top of the screen holds the coach's note: the pop-up goes just under it, in the open space
  // above the board, so it never covers the note, the board or the buttons
  if (document.body.classList.contains('imm') && $('#main .boardwrap.w3')) placePop(t);
  setTimeout(() => t.remove(), 2300); }
function confetti(){
  const c = document.createElement('div'); c.className = 'confetti';
  const cols = ['#c8102e','#ffd23f','#3fb6ff','#7fbf3f','#b88cff','#ff8a3d'];
  c.innerHTML = Array.from({length:60}, () => `<i style="left:${Math.random()*100}%;background:${pick(cols)};animation-delay:${Math.random()*.6}s;animation-duration:${1.8+Math.random()*1.4}s"></i>`).join('');
  document.body.appendChild(c); setTimeout(() => c.remove(), 3600);
}
function sheet(html, onMount){
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov && !ov.dataset.sticky) close(); });
  onMount && onMount(ov.firstElementChild, close, ov);
  return close;
}
function confirmSheet(q, yes='Yes', no='Cancel'){
  return new Promise(res => sheet(`<h3>${esc(q)}</h3><div class="row" style="margin-top:16px"><button class="btn ghost grow" data-n>${esc(no)}</button><button class="btn pink grow" data-y>${esc(yes)}</button></div>`,
    (el, close) => { el.querySelector('[data-n]').onclick = () => { close(); res(false); }; el.querySelector('[data-y]').onclick = () => { close(); res(true); }; }));
}
function av(id, mood='idle', cls=''){ return `<div class="avw ${cls}">${A.avatar(id, mood)}</div>`; }
function paintTop(){
  if (!$('#streakChip')) return;
  const qDone = quests().filter(q => (S.quests.prog[q.id]||0) >= q.need).length, due = dueBlunders().length;
  const nb = (n) => { const t = compactNum(n); return `<b data-len="${Math.min(4, t.length)}">${t}</b>`; };
  $('#streakChip').innerHTML = A.icon('flamebold') + `<b data-len="${streakLen(S.streak)}">${streakNum(S.streak || 0)}</b>`; $('#streakChip').classList.toggle('lit', (S.streak || 0) > 0);
  $('#respChip').innerHTML = A.icon('fistbump') + nb(S.respect);
  if ($('#topFix')) $('#topFix').innerHTML = A.icon('revenge') + (due ? `<em class="cbdg">${due}</em>` : '');
  // the home screen's own counts follow along too (the streak bonus lands a moment after the screen is drawn)
  const hr = $('#homeResp b'), hs = $('#homeStreak b');
  if (hr) hr.textContent = compactNum(S.respect);
  if (hs){ hs.textContent = streakNum(S.streak || 0); hs.dataset.len = Math.min(4, hs.textContent.length); hs.parentNode.classList.toggle('lit', (S.streak || 0) > 0); }
  if ($('#flatResp')){
    const nt = nextTitle(), prevT = [...D.TITLES].reverse().find(x => x[0] <= S.respect);
    $('#flatResp').textContent = S.respect.toLocaleString(); $('#flatTitle').textContent = title();
    $('#flatBar').style.width = (nt ? Math.round((S.respect - prevT[0]) / (nt[0] - prevT[0]) * 100) : 100) + '%';
    $('#flatNext').textContent = nt ? `${(nt[0] - S.respect).toLocaleString()} points to ${nt[1]}` : 'Top title. The whole block knows you.';
  }
}
// the board looks in Settings (Tournament and Walnut were taken out on Dec 22; anyone who had them gets Professional); colors here only draw the little sample square
const BSTYLES = [
  ['kid', 'Kid friendly', 'Bright and shiny', '#fff0b0', '#3f9d3a', '#d9363e', '#fff6ea', '#1b2a6b'],
  ['cocky', 'Cocky', 'Marble and gold', '#f4f2ee', '#151515', '#e2b54c', '#f0c75a', '#141418'],
  ['pro', 'Professional', 'Classic wood', '#e9cf9f', '#7a4a2a', '#3d2414', '#ecd3a5', '#2a1a12'],
  ['carrara', 'Carrara', 'Green marble', '#f4f2ec', '#174a3a', '#d9b35c', '#f6f3ea', '#151515'],
  ['onyx', 'Onyx', 'Black and gold', '#efe6d0', '#17161b', '#c9a24a', '#f6f3ea', '#151515'],
  ['bully', 'Bully Set', 'Our logo colors', '#f3e8d2', '#6c0c1a', '#e8bf4a', '#fbf3e2', '#141016'],
  ['grand', 'Grand Marble', 'Green marble and brass', '#b0a596', '#2e3938', '#d9bd6a', '#e9e4da', '#1d2a28'],
  ['classicm', 'Classic Marble', 'Real black and white marble', '#e9e9e6', '#1c1c1e', '#2a2a2c', '#f2f2ef', '#141416'],
];
// store sets: a board, pieces and a clock that go together. Not for sale yet, so anyone can pick them for now.
const STORE_SETS = {
  grand: { name: 'Grand Marble Set', board: 'grand', pieces: 'grand', say: 'Marble board and pieces, brass trim, matching clock' },
  bully: { name: 'The Bully Set', board: 'bully', pieces: 'bully', say: 'Board, pieces and clock in our logo colors' },
  classicm: { name: 'Classic Marble Set', board: 'classicm', pieces: 'classicm', say: 'Real black and white marble board and carved marble pieces' } };
const STORE_ITEMS = { board: { bully: 1, grand: 1, classicm: 1 }, pieces: { bully: 1, grand: 1, classicm: 1 } };
const storeTag = '<i class="stag">Store</i>';
const setOn = (k) => S.settings.board === STORE_SETS[k].board && (board3d() || S.settings.pieces === STORE_SETS[k].pieces);
// boards drawn from real material pictures: flat only. In 3D the closest 3D board stands in.
const TEXB = { walnut: 'pro' };
const styles3d = () => BSTYLES.filter(s => !TEXB[s[0]]);
// the flat board in each board style: squares, frame, a gold rim, and pieces with a soft shine on top.
// black pieces always get a light edge, so they never sink into a dark square
const FLATS = {
  kid:    { lt:'#fff1b8', dk:'#43a447', fr:'#d9363e', fr2:'#8f1b22', rim:'#ffd23f', pw:'#fff6ea', pwh:'#ffffff', pws:'#1c1a24', pb:'#1f3a9e', pbh:'#4f6fd8', pbs:'#0c1640', pbl:'#cfe0ff' , co:'#ffe9a8', cs:'d', tex:'kid' },
  cocky:  { lt:'#f1ece3', dk:'#4a4250', fr:'#e2b54c', fr2:'#7a5a12', rim:'#fff1b8', pw:'#f0c75a', pwh:'#fff3c4', pws:'#3a2a06', pb:'#17151c', pbh:'#4a4452', pbs:'#e2b54c', pbl:'#e2b54c' , co:'#3a2606', cs:'l', tex:'cocky' },
  pro:    { lt:'#ecd3a3', dk:'#a86f43', fr:'#4a2a16', fr2:'#1e0f06', rim:'#d9a95a', pw:'#f8e8c8', pwh:'#ffffff', pws:'#2a1a12', pb:'#2a1a12', pbh:'#5a3d2a', pbs:'#120a06', pbl:'#e9c99a' , co:'#f3cf7a', cs:'d', tex:'pro' },
  master: { lt:'#f1ecd6', dk:'#3f8150', fr:'#1f1f22', fr2:'#050506', rim:'#c9b27a', pw:'#f6f3ea', pwh:'#ffffff', pws:'#151515', pb:'#18181b', pbh:'#45454c', pbs:'#050506', pbl:'#d8d3c2' , co:'#e6c66e', cs:'d' },
  walnut: { lt:'#f1d9a8', dk:'#5a3820', fr:'#7a4020', fr2:'#2e1608', rim:'#e7c77a', pw:'#f8e8c8', pwh:'#ffffff', pws:'#2a1a12', pb:'#2a1a12', pbh:'#5a3d2a', pbs:'#120a06', pbl:'#e9c99a', co:'#f3cf7a', cs:'d', tex:'walnut' },
  carrara:{ lt:'#f4f2ec', dk:'#0e3b2b', fr:'#d9b35c', fr2:'#8a6420', rim:'#fff1b8', pw:'#f6f3ea', pwh:'#ffffff', pws:'#151515', pb:'#18181b', pbh:'#45454c', pbs:'#050506', pbl:'#d8d3c2', co:'#2a1d05', cs:'l', tex:'carrara' },
  onyx:   { lt:'#efe6d0', dk:'#17161b', fr:'#151418', fr2:'#050506', rim:'#d9b45a', pw:'#f6f3ea', pwh:'#ffffff', pws:'#151515', pb:'#18181b', pbh:'#45454c', pbs:'#d9b45a', pbl:'#e2c27a', co:'#e8cd8a', cs:'d', tex:'onyx' },
  grand:  { lt:'#b0a596', dk:'#2e3938', fr:'#2e3938', fr2:'#121817', rim:'#d9bd6a', pw:'#e9e4da', pwh:'#ffffff', pws:'#1d2a28', pb:'#1d2a28', pbh:'#4a5a56', pbs:'#d9bd6a', pbl:'#d9bd6a', co:'#e6cd85', cs:'d', tex:'grand' },
  classicm:{ lt:'#e9e9e6', dk:'#1c1c1e', fr:'#1a1a1c', fr2:'#050506', rim:'#e9e6dc', pw:'#f2f2ef', pwh:'#ffffff', pws:'#141416', pb:'#1c1c1e', pbh:'#46464c', pbs:'#e9e6dc', pbl:'#e9e6dc', co:'#f2efe6', cs:'d', tex:'classicm' },
  bully:  { lt:'#f3e8d2', dk:'#6c0c1a', fr:'#141016', fr2:'#050406', rim:'#e8bf4a', pw:'#fbf3e2', pwh:'#ffffff', pws:'#1a1218', pb:'#17121a', pbh:'#463c4c', pbs:'#e8bf4a', pbl:'#e8bf4a', co:'#e8bf4a', cs:'d', tex:'bully' },
};
const flatStyle = () => FLATS[S.settings.board] ? S.settings.board : 'pro';
function flatVars(k){ const f = FLATS[k || flatStyle()]; return `--lt:${f.lt};--dk:${f.dk};--fr:${f.fr};--fr2:${f.fr2};--rim:${f.rim};--pwf:${f.pw};--pwh:${f.pwh};--pws:${f.pws};--pbf:${f.pb};--pbh:${f.pbh};--pbs:${f.pbs};--pbl:${f.pbl};--co:${f.co}` + `;--cos:${f.cs === 'l' ? '0 1px 0 rgba(255,246,214,.8),0 -1px 0 rgba(60,40,0,.25)' : '0 1px 0 #000,0 0 3px rgba(0,0,0,.85),0 2px 4px rgba(0,0,0,.6)'}` + (f.tex ? `;--sqimg:url(tex/${f.tex}.jpg?v=5);--frimg:url(tex/${f.tex}_fr.jpg?v=5)` : ''); }
// the shine on flat pieces: one shared gradient per color, made once
function flatDefs(){
  if (document.getElementById('flatDefs')) return;
  const d = document.createElement('div'); d.id = 'flatDefs'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = '<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="fgw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sw1"/><stop offset=".55" class="sw2"/></linearGradient><linearGradient id="fgb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sb1"/><stop offset=".6" class="sb2"/></linearGradient></defs></svg>';
  document.body.appendChild(d);
}
// Settings > Blur the background in games: the 3D table asks this every frame; true only while a game board is on screen
self.CB_BLUR = () => !!(S && S.settings && S.settings.blurBg) && !!document.querySelector('#main .boardwrap.w3');
function applySettings(){
  if (S.settings.board === 'master' || S.settings.board === 'walnut') S.settings.board = 'pro';
  document.documentElement.dataset.skin = S.settings.skin;
  if (S.settings.three === false){ S.settings.three = true; S.settings.flat = true; } // the old 3D table switch is now the Flat board choice
  document.documentElement.style.cssText = flatVars();
  document.documentElement.classList.toggle('tx', !!FLATS[flatStyle()].tex);
  if (S.settings.letters === undefined) S.settings.letters = true;
  document.documentElement.classList.toggle('noletters', !S.settings.letters);
  document.body.classList.toggle('bgblur', !!S.settings.blurBg);
  for (const k in STORE_SETS) document.documentElement.classList.toggle('set-' + k, S.settings.board === STORE_SETS[k].board);
  self.CB3D_STYLE = TEXB[S.settings.board] || S.settings.board || 'pro'; if (self.CB_3D && CB_3D.setStyle) CB_3D.setStyle(self.CB3D_STYLE);
  if (self.CB_3D && CB_3D.sound) CB_3D.sound(S.settings.sound !== false && S.settings.ambient !== false);
  const w3 = typeof use3d === 'function' && use3d();
  document.body.classList.toggle('world', !!w3);
  if (!w3 && typeof BG !== 'undefined' && BG){ BG = null; const bg = $('#bg3'); if (bg) bg.innerHTML = ''; }
}

/* ---------------- board component ---------------- */
const FILES = 'abcdefgh';
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.4 4.6 1.7 7.3L12 17.8 5.7 21.5l1.7-7.3L2 9.6 9 9z" fill="#ffd23f" stroke="#1d1b26" stroke-width="1.5"/></svg>';
const PSETS = [['classic', 'Classic'], ['cartoon', 'Cartoon'], ['wood', 'Wood'], ['metal', 'Brass'], ['marble', 'Marble'], ['grand', 'Grand Marble'], ['bully', 'Bully Set'], ['classicm', 'Classic Marble']];
const REALP = { wood: 1, metal: 1, marble: 1, bully: 1, grand: 1, classicm: 1 };
const PCV = { grand: 3, classicm: 1 }; // bump when a set's piece pictures change, so phones fetch the new ones
const pieceImg = (set, t, c) => set === 'cartoon' ? `<img class="pc pcart" src="pieces/rhosgfx/${c}${t.toUpperCase()}.svg" alt="" draggable="false">` : REALP[set] ? `<img class="pc preal" src="pieces/${set}/${c}${t.toUpperCase()}.png${PCV[set] ? '?v=' + PCV[set] : ''}" alt="" draggable="false">` : A.piece(t, c);
const flatPiece = (t, c) => pieceImg(S.settings.pieces, t, c);
// what each piece is called and how it moves, for beginners
const CLOCKS = { pro: { t: 600000, inc: 5000, say: '10 minutes each, plus 5 seconds after every move' }, master: { t: 300000, inc: 3000, say: '5 minutes each, plus 3 seconds after every move' } };
function clockHelp(league, onDone){
  const k = CLOCKS[league] || (COACH[league] && CLOCKS[COACH[league].tier]) || CLOCKS.pro;
  sheet(`<h2>How the chess clock works</h2>
    <ul class="clkhelp"><li><b>You each get your own time.</b> ${esc(k.say)}.</li><li><b>Only your clock runs on your turn.</b> When you move, yours stops and theirs starts.</li><li><b>Run out and you lose,</b> even if you're ahead on the board.</li><li><b>Under 30 seconds</b> your clock turns red. Move fast.</li></ul>
    <button class="btn pink full" id="clkGo">${onDone ? 'Start the game' : 'Got it'}</button>`, (el, close, ov) => { ov.dataset.sticky = 1; $('#clkGo', el).onclick = () => { S.clockSeen = 1; save(); close(); onDone && onDone(); }; });
}
const fmtClk = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const PINFO = { p: ['Pawn', 'steps straight ahead and takes on a slant'], n: ['Knight', 'jumps in an L shape'], b: ['Bishop', 'slides on a slant'], r: ['Rook', 'slides straight, up, down or across'], q: ['Queen', 'slides any way, straight or on a slant'], k: ['King', 'steps one square any way'] };
class Board2D {
  constructor(el, o){
    this.el = el; this.o = Object.assign({ orient:'w', movable:()=>null, dests:()=>[], onMove:()=>{}, coords:true }, o);
    el.innerHTML = `<div class="bd"><div class="frco" aria-hidden="true"></div><div class="sqs"></div><div class="pcs"></div><svg class="arrows" viewBox="0 0 8 8"></svg></div>`;
    el.classList.add('fl'); flatDefs();
    { const pl = this.o.venue || (this.o.coach && self.CB_3D && CB_3D.COACH_PLACE[this.o.coach]) || (typeof effectivePlace === 'function' ? effectivePlace() : 'park');
      if (self.CB_3D && CB_3D.PLACES && CB_3D.PLACES[pl]) document.body.style.setProperty('--fbg', `url(places/bg/${pl}.jpg?v=2)`); }
    this.bd = el.firstElementChild; this.sqs = $('.sqs', this.bd); this.pcs = $('.pcs', this.bd); this.svg = $('.arrows', this.bd);
    this.pos = {}; this.marks = {}; this.sel = null; this.stars = [];
    this.buildSquares();
    this.bd.addEventListener('pointerdown', e => this.down(e));
    this.bd.addEventListener('pointermove', e => this.moveP(e));
    this.bd.addEventListener('pointerup', e => this.up(e));
    this.bd.addEventListener('pointercancel', () => this.cancelDrag());
  }
  buildSquares(){
    const o = this.o.orient; let h = '';
    for (let r=0;r<8;r++) for (let f=0;f<8;f++){
      const file = o === 'w' ? f : 7-f, rank = o === 'w' ? 7-r : r;
      const sq = FILES[file] + (rank+1);
      const dark = (file + rank) % 2 === 0;
      h += `<div class="sq${dark?' d':''}" data-sq="${sq}"></div>`;
    }
    this.sqs.innerHTML = h;
    // the row numbers and column letters sit on the frame, never on top of a piece
    let c = '';
    if (this.o.coords) for (let i = 0; i < 8; i++){ c += `<span class="r" style="--i:${i}">${o === 'w' ? 8 - i : i + 1}</span><span class="f" style="--i:${i}">${FILES[o === 'w' ? i : 7 - i]}</span>`; }
    $('.frco', this.bd).innerHTML = c;
  }
  setOrient(o){ if (o === this.o.orient) return; this.o.orient = o; this.buildSquares(); this.draw(null); }
  xy(sq){ const f = FILES.indexOf(sq[0]), r = +sq[1]-1; return this.o.orient === 'w' ? [f, 7-r] : [7-f, r]; }
  // small name tags over pieces (beginner games): keep = stays until cleared, else fades after a moment
  nameTag(sq, text, keep){
    const bd = this.bd || $('.bd', this.el); if (!bd) return;
    let lay = $('.ntags', bd); if (!lay){ lay = document.createElement('div'); lay.className = 'ntags'; lay.setAttribute('aria-hidden', 'true'); bd.appendChild(lay); }
    if (!keep) $$('.ntag.tmp', lay).forEach(x => x.remove());
    const [x, y] = this.xy(sq), t = document.createElement('span');
    t.className = 'ntag' + (keep ? ' keep' : ' tmp') + (!keep && y === 0 ? ' low' : ''); t.textContent = text; t.style.left = (x * 12.5 + 6.25) + '%'; t.style.top = (keep ? y * 12.5 + 12.5 : y * 12.5) + '%';
    lay.appendChild(t); if (!keep) setTimeout(() => t.remove(), 3200);
  }
  clearTags(){ const lay = $('.ntags', this.bd || this.el); if (lay) lay.innerHTML = ''; this.frameNames(false); }
  // before the first move, the frame under your back row names each piece instead of showing a to h
  frameNames(on){
    const bd = this.bd || $('.bd', this.el); if (!bd) return;
    let row = $('.fnames', bd);
    if (!on){ if (row) row.remove(); bd.classList.remove('named'); return; }
    if (!row){ row = document.createElement('div'); row.className = 'fnames'; row.setAttribute('aria-hidden', 'true'); bd.appendChild(row); }
    const w = this.o.orient === 'w', r = w ? '1' : '8';
    row.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const sq = (w ? FILES[i] : FILES[7 - i]) + r, p = this.pos[sq]; return `<span style="--i:${i}">${p ? PINFO[p.type][0] : ''}</span>`; }).join('');
    bd.classList.add('named');
  }
  sqAt(e){ const b = this.sqs.getBoundingClientRect(); const x = Math.floor((e.clientX-b.left)/b.width*8), y = Math.floor((e.clientY-b.top)/b.height*8); if (x<0||y<0||x>7||y>7) return null; return this.o.orient === 'w' ? FILES[x]+(8-y) : FILES[7-x]+(y+1); }
  /* pos: {sq:{type,color}} */
  set(pos, opt={}){ this.prev = this.pos; this.pos = pos; this.marks = opt.marks || {}; this.arrowList = opt.arrows || []; this.stars = opt.stars || []; this.sel = this.autoPick(); this.slow = !!opt.slow; this.draw(opt.last ? opt.last : null, opt.animate !== false); }
  autoPick(){ if (!this.o.autoSel) return null; const side = this.o.movable(); if (!side) return null;
    const mine = Object.keys(this.pos).filter(q => this.pos[q].color === side && this.o.dests(q).length); return mine.length === 1 ? mine[0] : null; }
  setFen(fen, opt={}){ const c = new Chess(fen); const pos = {}; for (const row of c.board()) for (const x of row) if (x) pos[x.square] = { type:x.type, color:x.color }; this.set(pos, opt); }
  draw(last, animate){
    $$('.sq', this.sqs).forEach(s => { const sq = s.dataset.sq; s.className = 'sq' + (((FILES.indexOf(sq[0]) + +sq[1]-1) % 2 === 0) ? ' d' : '') + (this.marks[sq] ? ' ' + this.marks[sq] : '') + (this.sel === sq ? ' sel' : ''); $$('.dot', s).forEach(d => d.remove()); });
    if (this.sel) for (const t of this.o.dests(this.sel)){ const s = $(`[data-sq="${t}"]`, this.sqs); if (s){ const d = document.createElement('i'); d.className = 'dot' + (this.pos[t] ? ' cap' : ''); s.appendChild(d); } }
    let h = '';
    for (const [sq, p] of Object.entries(this.pos)){ const [x,y] = this.xy(sq); h += `<div class="p${this.sel === sq ? ' selp' : ''}" data-p="${sq}" style="transform:translate(${x*100}%,${y*100}%)">${flatPiece(p.type, p.color)}<b class="plt" aria-hidden="true">${p.type.toUpperCase()}</b></div>`; }
    // a piece that was just taken bursts off its square
    const gone = last && animate && this.prev && this.prev[last.to] && this.pos[last.to] && this.prev[last.to].color !== this.pos[last.to].color ? this.prev[last.to] : null;
    if (gone){ const [x,y] = this.xy(last.to); h += `<div class="p poof" style="transform:translate(${x*100}%,${y*100}%)">${flatPiece(gone.type, gone.color)}<i class="ring"></i></div>`; }
    for (const sq of this.stars){ const [x,y] = this.xy(sq); h += `<div class="star" style="transform:translate(${x*100}%,${y*100}%)">${STAR}</div>`; }
    this.pcs.innerHTML = h;
    if (last && animate){
      const el = $(`[data-p="${last.to}"]`, this.pcs);
      if (el){ const [fx,fy] = this.xy(last.from), [tx,ty] = this.xy(last.to); el.style.transition = 'none'; el.style.transform = `translate(${fx*100}%,${fy*100}%)`; el.getBoundingClientRect(); const dur = this.slow ? 800 : 240; el.style.transition = this.slow ? 'transform .8s ease-in-out' : 'transform .24s cubic-bezier(.3,1.25,.55,1)'; this.slow = false; el.style.transform = `translate(${tx*100}%,${ty*100}%)`;
        el.classList.add('flying'); setTimeout(() => { el.classList.remove('flying'); el.classList.add('land'); }, dur); }
    }
    this.drawArrows();
  }
  drawArrows(){
    // big bright arrows with a dark edge, drawn over the pieces, and the start and end squares lit in the same color
    const cols = { best:'#22d36a', hint:'#ff8a00', bad:'#ff2b3b', you:'#ff8a00' };
    let h = '';
    for (const a of (this.arrowList || []).concat(this.demoA ? [this.demoA] : [])){
      const c = cols[a.kind] || cols.hint;
      const [x1,y1] = this.xy(a.from), [x2,y2] = this.xy(a.to);
      const cx1 = x1+.5, cy1 = y1+.5, cx2 = x2+.5, cy2 = y2+.5; const dx = cx2-cx1, dy = cy2-cy1, L = Math.hypot(dx,dy), ux = dx/L, uy = dy/L;
      const tip = .12, hl = Math.min(.5, L * .5), bx = cx2 - ux*tip, by = cy2 - uy*tip, hx = bx - ux*hl, hy = by - uy*hl, px = -uy, py = ux, hw = .34;
      const head = `M${bx} ${by}L${hx+px*hw} ${hy+py*hw}L${hx-px*hw} ${hy-py*hw}Z`;
      if (a.kind !== 'bad') h += `<rect x="${x1}" y="${y1}" width="1" height="1" fill="${c}" opacity=".45"/><rect x="${x2}" y="${y2}" width="1" height="1" fill="${c}" opacity=".45"/>`;
      const sx = cx1 - ux*.22, sy = cy1 - uy*.22;
      h += `<g stroke="#14101c" stroke-opacity=".75" stroke-linejoin="round"><line x1="${sx}" y1="${sy}" x2="${hx}" y2="${hy}" stroke-width=".36" stroke-linecap="round"/><path d="${head}" fill="#14101c" fill-opacity=".75" stroke-width=".1"/></g>`;
      h += `<line x1="${sx}" y1="${sy}" x2="${hx+ux*.05}" y2="${hy+uy*.05}" stroke="${c}" stroke-width=".24" stroke-linecap="round"/><path d="${head}" fill="${c}"/>`;
    }
    this.svg.innerHTML = h;
  }
  // shows a move before you make it: an arrow from the piece to its square while the piece gives a little hop
  demo(from, to){
    if (!this.pos[from]) return;
    const a = { from, to, kind: 'hint' }; this.demoA = a; this.drawArrows();
    const el = $(`[data-p="${from}"]`, this.pcs); if (el){ el.classList.remove('hop'); el.getBoundingClientRect(); el.classList.add('hop'); }
    setTimeout(() => { if (this.demoA === a){ this.demoA = null; this.drawArrows(); } }, 1900);
  }
  down(e){
    const sq = this.sqAt(e); if (!sq) return; this.demoA = null;
    if (this.o.onSquare){ this.o.onSquare(sq); return; }
    const side = this.o.movable();
    const p = this.pos[sq];
    if (this.sel && this.sel !== sq && this.o.dests(this.sel).includes(sq)){ this.tryMove(this.sel, sq); return; }
    if (side && p && p.color === side){
      this.sel = sq; this.draw(null); this.o.onSelect && this.o.onSelect(sq);
      this.drag = { sq, x:e.clientX, y:e.clientY, el: $(`[data-p="${sq}"]`, this.pcs), moved:false };
      try { this.bd.setPointerCapture(e.pointerId); } catch(_){}
    } else { const had = this.sel; if (this.sel && !(this.o.autoSel && this.sel === this.autoPick())){ this.sel = null; this.draw(null); } if (side && p && p.color !== side) this.o.onSelect && this.o.onSelect(null, 'notYours', sq); else if (!side && this.o.onSelect) this.o.onSelect(null, 'wait'); this.o.onMiss && this.o.onMiss(sq, had); }
  }
  moveP(e){
    const d = this.drag; if (!d || !d.el) return;
    if (!d.moved && Math.hypot(e.clientX-d.x, e.clientY-d.y) < 6) return;
    d.moved = true;
    const b = this.sqs.getBoundingClientRect(); const s = b.width/8;
    d.el.classList.add('drag');
    d.el.style.transform = `translate(${(e.clientX-b.left-s/2)/s*100}%,${(e.clientY-b.top-s/2)/s*100}%) scale(1.15)`;
  }
  up(e){
    const d = this.drag; this.drag = null; if (!d) return;
    if (!d.moved) return;
    const to = this.sqAt(e);
    if (to && to !== d.sq && this.o.dests(d.sq).includes(to)) this.tryMove(d.sq, to);
    else { this.sel = this.autoPick(); this.draw(null); }
  }
  cancelDrag(){ if (this.drag){ this.drag = null; this.draw(null); } }
  async tryMove(from, to){
    const p = this.pos[from]; this.sel = null;
    let promo;
    if (p && p.type === 'p' && (to[1] === '8' || to[1] === '1') && this.o.promo !== false) promo = await this.askPromo(p.color);
    this.o.onMove(from, to, promo);
  }
  askPromo(color){
    return new Promise(res => {
      const ov = document.createElement('div'); ov.className = 'promo';
      ov.innerHTML = `<div>${['q','r','b','n'].map(t => `<button data-t="${t}" aria-label="${E.NAMES[t]}">${A.piece(t, color)}</button>`).join('')}</div>`;
      ov.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; ov.remove(); res(b.dataset.t); };
      this.bd.appendChild(ov);
    });
  }
}
const use3d = () => S.settings.three !== false && !!self.CB_3D && CB_3D.ok();
const board3d = () => use3d() && !S.settings.flat;
// the place you picked, or null to let each coach use their own
const pickedPlace = () => S.settings.place && S.settings.place !== 'auto' && self.CB_3D && CB_3D.PLACES[S.settings.place] ? S.settings.place : null;
// each place has a plain name (big, on top) and a fun nickname (small, under it)
const plName = (id) => { const q = self.CB_3D && CB_3D.PLACES[id]; return q ? (q.short || q.label) : ''; };
const plNick = (id) => { const q = self.CB_3D && CB_3D.PLACES[id]; return q ? (q.name || '') : ''; };
const plTwo = (id) => { const q = self.CB_3D && CB_3D.PLACES[id]; return q ? `<b class="pn">${esc(plName(id))}</b>${q.name ? `<small class="pp">${esc(q.name)}</small>` : ''}` : ''; };
const coachPlaceName = (coachId) => { const p = pickedPlace() || (self.CB_3D && CB_3D.COACH_PLACE[coachId]); return p && self.CB_3D ? plName(p) : (COACH[coachId] ? COACH[coachId].place : ''); };
const placeLabel = (coachId) => { const p = pickedPlace() || (self.CB_3D && CB_3D.COACH_PLACE[coachId]); return p && self.CB_3D ? plName(p) + (plNick(p) ? ' · ' + plNick(p) : '') : (COACH[coachId] ? COACH[coachId].place : ''); };
// how much of a full-screen table the floating bars cover, top and bottom
// measured against the table's own box, not the window: in Safari the table can reach under the floating toolbar,
// and then the tip box and buttons cover more of it than the window height says
const hostBox = (host) => { const r = host && host.getBoundingClientRect ? host.getBoundingClientRect() : null; return r && r.height ? { top: r.top, bottom: r.bottom } : { top: 0, bottom: innerHeight }; };
const hudOf = (topSel, botSel) => (host) => { const t = $(topSel), b = $(botSel), H = hostBox(host); return { top: t ? Math.max(0, t.getBoundingClientRect().bottom - H.top) : 0, bottom: b ? Math.max(0, H.bottom - b.getBoundingClientRect().top) : 0 }; };
// how much of a full-screen table the panels above and below it cover, worked out from the page itself
const autoHud = (el) => (host) => {
  const kids = el.parentElement ? [...el.parentElement.children] : [], i = kids.indexOf(el), H = hostBox(host || el);
  let top = 0; kids.slice(0, i).forEach(k => { const r = k.getBoundingClientRect(); if (r.height) top = Math.max(top, r.bottom - H.top); });
  const after = kids.slice(i + 1).map(k => k.getBoundingClientRect()).filter(r => r.height);
  return { top, bottom: after.length ? Math.max(0, H.bottom - Math.min(...after.map(r => r.top))) : 0 };
};
// the next table flies you in from wherever the camera is now (set just before a game or lesson starts)
let ARRIVE = false;
// Picks the real 3D table when the phone can draw it; the flat board otherwise. Every 3D table fills the screen.
class Board {
  constructor(el, o){
    if (board3d() || (o.always3d && use3d())){
      const opts = Object.assign({ immersive: true, hud: autoHud(el), venue: BGPLACE }, o);
      if (ARRIVE){
        ARRIVE = false; opts.arrive = true; document.body.classList.add('arriving');
        const done = () => document.body.classList.remove('arriving'), prev = opts.onArrive;
        opts.onArrive = () => { done(); prev && prev(); }; setTimeout(done, 2800);
      }
      return new CB_3D.Board3D(el, opts, Board2D);
    }
    ARRIVE = false;
    return new Board2D(el, o);
  }
}
/* the living place behind every menu: the table keeps turning slowly while you pick things */
let BG = null, BGPLACE = null, BGHUD = null;
const effectivePlace = (coachId) => pickedPlace() || (self.CB_3D && CB_3D.COACH_PLACE[coachId || (typeof nextCoach === 'function' ? nextCoach().id : 'bully')]) || 'park';
function backdrop(place){
  if (!use3d()) return null;
  BGPLACE = place || BGPLACE || effectivePlace();
  const el = $('#bg3'); if (!el) return null;
  if (BG && !BG.impl && BG.host && BG.host.isConnected && (BG.isActive() || !BG.inited)){
    BG.o.hud = BGHUD;
    if (BG.inited){ if (W3place() !== BGPLACE) BG.setPlace(BGPLACE); BG.resize(); } else BG.o.venue = BGPLACE;
    return BG;
  }
  BG = new CB_3D.Board3D(el, { backdrop: true, venue: BGPLACE, hud: BGHUD, orient: 'w' }, Board2D);
  BG.setFen(new Chess().fen(), { animate: false });
  return BG;
}
const W3place = () => BG && BG.o ? BG.o.venue : null;
// a flat board screen fits the phone without scrolling: when the coach's note runs long, the board gives up the room
let fitBusy = false;
function fitFlat(){
  const bw = $('#main .boardwrap.fl'); if (!bw || fitBusy) return;
  let bottom = 0; for (const k of main.children){ const r = k.getBoundingClientRect(); if (r.height && getComputedStyle(k).position !== 'fixed') bottom = Math.max(bottom, r.bottom + scrollY); }
  const over = bottom + parseFloat(getComputedStyle(main).paddingBottom || 0) - innerHeight, now = bw.getBoundingClientRect().width;
  const natural = Math.min(560, bw.parentElement ? bw.parentElement.clientWidth : now), cur = parseFloat(bw.style.maxWidth) || natural;
  let want = cur;
  if (over > 1) want = Math.max(250, now - over);
  else if (over < -2 && cur < natural) want = Math.min(natural, cur - over);
  if (Math.abs(want - cur) < 1) return;
  fitBusy = true; bw.style.maxWidth = want + 'px'; main.style.setProperty('--bwmax', want + 'px'); requestAnimationFrame(() => { fitBusy = false; fitSoon(); });
}
let fitQ = false; const fitSoon = () => { if (fitQ) return; fitQ = true; requestAnimationFrame(() => { fitQ = false; fitFlat(); }); };
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fitSoon).observe(main);
new MutationObserver(fitSoon).observe(main, { childList: true, subtree: true, characterData: true });
addEventListener('resize', () => fitFlat());
let bgQueued = false;
new MutationObserver(() => {
  if (bgQueued) return; bgQueued = true;
  requestAnimationFrame(() => { bgQueued = false; const flat = !!$('#main .boardwrap.fl'); if (self.CB_3D && CB_3D.pause) CB_3D.pause(flat); if (use3d() && !flat && !$('#main .boardwrap.w3')) backdrop(); });
}).observe(main, { childList: true });
function lastOf(ch){ const h = ch.history({ verbose:true }); return h.length ? h[h.length-1] : null; }
function chessMarks(ch, extra={}){
  const m = Object.assign({}, extra);
  const l = lastOf(ch); if (l){ m[l.from] = m[l.from] || 'last'; m[l.to] = m[l.to] || 'last'; }
  if (ch.inCheck()){ for (const row of ch.board()) for (const x of row) if (x && x.type === 'k' && x.color === ch.turn()) m[x.square] = 'chk'; }
  return m;
}
/* the computer says what it just did and why, in one short line, so a beginner learns from both sides of the board.
   Auto: on in lessons and the first 4 leagues, off in Pro and Master. Settings can turn it on or off for everyone. */
const EXPLAIN_LEAGUES = ['beginner', 'rookie', 'street', 'club'];
const HELP_NOTE = { more: 'Pieces in danger glow red, the coach stops you after a big mistake, and rivals explain every move.', less: 'No glow and no stopping. Rivals explain their moves in the first four levels.', off: 'No help. Rivals just play.' };
const helpMode = () => S.settings.help || (S.settings.radar !== false || S.settings.pause !== false ? 'more' : S.settings.explain === 'off' ? 'off' : 'less');
function setHelp(h){ S.settings.help = h; S.settings.radar = S.settings.pause = h === 'more'; S.settings.explain = h === 'more' ? 'on' : h === 'off' ? 'off' : 'auto'; }
const EXPLAIN_NOTE = { auto: 'Auto: on while you learn, off in Pro and Master.', on: 'On: in every game against the computer.', off: 'Off: the computer just moves.' };
function explainOn(c, lesson){ const s = S.settings.explain; if (s === 'on') return true; if (s === 'off') return false; return !!lesson || !c || EXPLAIN_LEAGUES.includes(c.tier); }
function whyMove(before, mv, after, ply = 99){
  const N = E.NAMES, V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, me = mv.color, you = me === 'w' ? 'b' : 'w', nm = N[mv.piece];
  const att = (ch, sq, col) => { try { return ch.attackers(sq, col); } catch(e){ return []; } };
  const yes = (f) => { try { return !!f(); } catch(e){ return false; } };
  const castle = mv.piece === 'k' && /[kq]/.test(mv.flags);
  const head = castle ? 'I castled.' : mv.promotion ? `My pawn reached the end and became a ${N[mv.promotion]}.` : mv.captured ? `I took your ${N[mv.captured]} on ${mv.to}.` : mv.piece === 'p' ? `I pushed my pawn to ${mv.to}.` : `I moved my ${nm} to ${mv.to}.`;
  const hb = (() => { try { return E.hanging(before, me); } catch(e){ return []; } })(), ha = (() => { try { return E.hanging(after, me).map(h => h.square); } catch(e){ return []; } })();
  const why = (() => {
    if (yes(() => after.isCheckmate())) return "That's checkmate.";
    if (yes(() => after.inCheck())) return "That's check, so your king has to get out of it.";
    if (castle) return 'My king is safer in the corner, and my rook can join the game.';
    if (mv.promotion) return `A ${N[mv.promotion]} is much stronger than a pawn.`;
    if (mv.captured){
      if (!att(before, mv.to, you).length) return 'Nothing was guarding it, so it was free.';
      if (V[mv.captured] > V[mv.piece]) return `It's worth more than my ${nm}, so the trade is good for me.`;
      if (V[mv.captured] === V[mv.piece]) return 'That is an even trade.';
    }
    if (hb.some(h => h.square === mv.from) && !ha.includes(mv.to)) return `My ${nm} was in danger on ${mv.from}, so I moved it somewhere safe.`;
    const targets = [];
    for (const row of after.board()) for (const x of row){
      if (!x || x.color !== you || x.type === 'k') continue;
      if (!att(after, x.square, me).includes(mv.to) || att(before, x.square, me).includes(mv.from)) continue;
      if (!att(after, x.square, you).length || V[x.type] > V[mv.piece]) targets.push(x);
    }
    targets.sort((a, b) => V[b.type] - V[a.type]);
    if (targets.length > 1) return `It attacks your ${N[targets[0].type]} and your ${N[targets[1].type]} at the same time.`;
    if (targets.length) return `It attacks your ${N[targets[0].type]} on ${targets[0].square}.`;
    if (mv.captured) return '';
    const saved = hb.find(h => h.square !== mv.from && !ha.includes(h.square) && att(after, h.square, me).includes(mv.to));
    if (saved) return `It guards my ${N[saved.type]} on ${saved.square}.`;
    if (mv.piece === 'p'){ const k = me === 'w' ? 8 - +mv.to[1] : +mv.to[1] - 1; if (k <= 3) return `It's ${k} step${k > 1 ? 's' : ''} from becoming a queen.`; }
    if (ply < 16){
      if (mv.piece === 'p' && ['d4', 'e4', 'd5', 'e5', 'c4', 'c5'].includes(mv.to)) return 'Pawns in the middle give my pieces room to come out.';
      if ((mv.piece === 'n' || mv.piece === 'b') && mv.from[1] === (me === 'w' ? '1' : '8')) return 'I want my pieces out early, ready to fight.';
    }
    if (mv.piece === 'n' || mv.piece === 'b'){ const f = 'abcdefgh'.indexOf(mv.to[0]), r = +mv.to[1]; if (f >= 2 && f <= 5 && r >= 3 && r <= 6) return 'Near the middle it reaches more squares.'; }
    if (mv.piece === 'r'){ let open = true; for (let r = 1; r <= 8; r++){ const x = after.get(mv.to[0] + r); if (x && x.type === 'p' && x.color === me) open = false; } if (open) return 'Rooks are strongest on a line with none of my own pawns in the way.'; }
    if (mv.piece === 'p' && ply < 16 && 'fg'.includes(mv.to[0])) return "A bold push. It loosens the pawns around my king, so look for a way to attack it.";
    if (mv.piece === 'p' && ply < 16 && 'ah'.includes(mv.to[0])) return "An edge pawn. It does little for the middle, so grab the middle yourself.";
    if (mv.piece === 'p') return 'It gives my pieces more room.';
    return `My ${nm} does more from there.`;
  })();
  return { head, why };
}
function destsFn(getChess){ return (sq) => getChess().moves({ square: sq, verbose: true }).map(m => m.to); }

/* ---------------- engine boot ---------------- */
let ENG = null, engReady = null, engLabel = '', sfReady = null, G_SF = null;
// Stockfish, the engine that grades moves. Resolves to it, or to null if it can't load.
// ?slowsf=N (seconds) holds its load back, to test a slow phone.
function realEngine(){
  if (!sfReady){
    sfReady = (async () => {
      const hold = +(new URLSearchParams(location.search).get('slowsf') || 0);
      if (hold) await sleep(hold * 1000);
      const u = new E.UciEngine();
      try { await u.start(l => { engLabel = l; }); }
      catch(e){ return null; }
      if (ENG && ENG.kind === 'mini'){ ENG = u; engLabel = 'Stockfish 18'; }
      return u;
    })();
  }
  return sfReady;
}
// the engine the rival plays with: Stockfish if it loads in time, else a simple stand-in until Stockfish arrives
function engine(){
  if (!engReady){
    engReady = (async () => {
      const sf = await Promise.race([realEngine(), sleep(self.CB_ENG_WAIT || 4000).then(() => undefined)]);
      if (sf) ENG = sf;
      else { ENG = new E.MiniEngine(); await ENG.start(); }
      engLabel = ENG.kind === 'asm' ? 'Stockfish 18' : 'Basic engine';
      return ENG;
    })();
  }
  return engReady;
}
// only Stockfish grades moves; the stand-in can't tell a good move from a bad one.
// (test runs have no Worker, so there the stand-in is all there is)
function canGrade(e){ return !!e && (e.kind === 'asm' || typeof Worker === 'undefined' || !!self.CB_GRADE_MINI); }
// the engine allowed to grade, waiting for Stockfish up to maxMs; null if it still isn't ready
async function checker(maxMs){
  await engine();
  if (canGrade(ENG)) return ENG;
  const sf = await Promise.race([realEngine(), sleep(maxMs || 30000).then(() => null)]);
  return sf || null;
}

/* ---------------- routing ---------------- */
const cur = { tab:'home', cleanup:null };
const TABS = [['home','Home','home'],['coaches','Rivals','play'],['train','Learn','train'],['versus','Versus','versus'],['board','Scores','trophy']];
// with the 3D world on, home already lists every league and rival, so the Ladder tab is left out
const tabsNow = () => TABS.filter(t => t[0] !== 'board' && !(use3d() && t[0] === 'coaches')); // scores live behind the fist now
function paintTabs(){ $('#tabs').innerHTML = tabsNow().map(([id,l,ic]) => `<button data-tab="${id}" ${cur.tab===id?'aria-current="page"':''}>${A.icon(ic)}${l}</button>`).join(''); }
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) route(b.dataset.tab); });
$('#gearBtn').innerHTML = A.icon('gearflame'); $('#gearBtn').onclick = () => settingsSheet();
$('#streakChip').onclick = () => { SND.tap && SND.tap(); todaySheet(); };
$('#respChip').onclick = () => { SND.tap && SND.tap(); route('board'); };

const topSolid = () => document.body.classList.toggle('scrolled', (window.scrollY || document.documentElement.scrollTop || 0) > 4);
if (typeof window !== 'undefined') window.addEventListener('scroll', topSolid, { passive: true });
function route(tab, ...args){
  if (cur.cleanup){ try { cur.cleanup(); } catch(e){} cur.cleanup = null; }
  document.body.classList.remove('imm', 'leaving', 'intro');
  BGHUD = null;
  if (tab === 'coaches' && use3d()) tab = 'home';
  if (TABS.some(t => t[0] === tab)) cur.tab = tab;
  paintTabs();
  window.scrollTo(0, 0); topSolid();
  (VIEWS[tab] || VIEWS.home)(...args);
}

/* ---------------- views ---------------- */
const VIEWS = {};
function nextCoach(){ return rivalOf(LADDER()); }
function trapToday(){ return D.TRAPS[dayNum() % D.TRAPS.length]; }

/* ---------------- the intro: pick your level and your place, then sit down ---------------- */
/* the logo: CHESS over BU, a white king and a black rook standing in for the two Ls, then Y */
const KING_L = 'M0,0H58V-15H44V-23H30L26,-50H33V-59H20V-68H28V-77H20V-85H12V-77H4V-68H12V-59H-1V-50H6L2,-23H0Z';
const ROOK_L = 'M0,0H58V-15H44V-23H30L26,-46H34V-66H26V-58H20V-66H12V-58H6V-66H-2V-46H6L2,-23H0Z';
// a loud emblem: a pink blast, a black ribbon with CHESS, and BULLY slammed across it in yellow with a white king and a black rook as the Ls
const LOGO_Y = '#ffd23f', LOGO_P = '#c8102e', LOGO_K = '#120e17', LOGO_C = '#fff6e4';
function logoBurst(cx, cy, rx, ry, n){
  let d = '';
  for (let i = 0; i < n * 2; i++){
    const a = Math.PI * i / n - Math.PI / 2, out = i % 2 === 0, j = out ? (1 + .07 * Math.sin(i * 2.3)) : .8;
    d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * j).toFixed(1) + ',' + (cy + Math.sin(a) * ry * j).toFixed(1);
  }
  return d + 'Z';
}
function logoDefs(id){
  return `<defs>
    <linearGradient id="${id}y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe17a"/><stop offset=".5" stop-color="#f2bd2c"/><stop offset="1" stop-color="#c98a12"/></linearGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".38" stop-color="#fff" stop-opacity=".12"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f4ead6"/><stop offset="1" stop-color="#cbbd9e"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a4e66"/><stop offset=".5" stop-color="#2a2333"/><stop offset="1" stop-color="#141019"/></linearGradient>
    <linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a0"/><stop offset=".5" stop-color="#ffc21a"/><stop offset="1" stop-color="#d97a00"/></linearGradient>
    <radialGradient id="${id}p" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#e01a35"/><stop offset=".6" stop-color="#c8102e"/><stop offset="1" stop-color="#7a0716"/></radialGradient>
    <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4142a"/><stop offset=".55" stop-color="#a30a1c"/><stop offset="1" stop-color="#6e0610"/></linearGradient>
    <linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".55" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
    <pattern id="${id}d" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4" cy="4" r="1.7" fill="#fff" opacity=".22"/></pattern>
  </defs>`;
}
// CHESS in alternating white and black letters, like the pieces: white with a black edge, black with a white edge
function chessBW(id, x, y, fs, len, sw, anchor){
  const t = (ch, i) => i % 2 ? `<tspan fill="#17131f" stroke="#ffffff">${ch}</tspan>` : `<tspan fill="#ffffff" stroke="${LOGO_K}">${ch}</tspan>`;
  return `<text x="${x}" y="${y}" font-size="${fs}" text-anchor="${anchor}" textLength="${len}" lengthAdjust="spacingAndGlyphs" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke">${[...'CHESS'].map(t).join('')}</text>`;
}
function logoSVG(compact){
  const F = 'Bungee,Rubik,sans-serif', id = 'lg' + (compact ? 's' : 'b');
  const crown = (x, y, r, s) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})"><path d="M-17,0L-19,-19L-8,-9L0,-24L8,-9L19,-19L17,0Z" fill="url(#${id}c)" stroke="${LOGO_K}" stroke-width="${4 / s}" stroke-linejoin="round"/><path d="M-18,-1H18V6H-18Z" fill="url(#${id}c)" stroke="${LOGO_K}" stroke-width="${4 / s}" stroke-linejoin="round"/><circle cx="0" cy="-12" r="2.6" fill="${LOGO_P}" stroke="${LOGO_K}" stroke-width="${1.6 / s}"/><circle cx="-19" cy="-19" r="2.2" fill="${LOGO_C}"/><circle cx="19" cy="-19" r="2.2" fill="${LOGO_C}"/><circle cx="0" cy="-24" r="2.2" fill="${LOGO_C}"/></g>`;
  const word = (L) => { // BULLY: B, U, king, rook, Y, with a crooked gold crown on the B
    const glyph = (fill, stroke, sw) => ['B', 'U', 'Y'].map(ch => `<text x="${L[ch]}" y="${L.base}" font-size="${L.fs}" text-anchor="middle" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke"` : ''}>${ch}</text>`).join('');
    const pc = (d, x, fill, stroke, sw) => `<g transform="translate(${x},${L.base}) scale(${L.s})"><path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw / L.s}" stroke-linejoin="round"` : ''}/></g>`;
    let depth = '';
    for (let k = L.ex; k > 0; k -= 1.5) depth += `<g transform="translate(${(k * .55).toFixed(2)},${k})">${glyph(LOGO_K, LOGO_K, L.sw)}${pc(KING_L, L.l1, LOGO_K, LOGO_K, L.sw)}${pc(ROOK_L, L.l2, LOGO_K, LOGO_K, L.sw)}</g>`;
    return depth + glyph(`url(#${id}y)`, LOGO_K, L.sw) +
      `<g class="lgL lgL1">${pc(KING_L, L.l1, LOGO_K, LOGO_K, L.sw)}${pc(KING_L, L.l1, `url(#${id}w)`)}</g>` +
      `<g class="lgL lgL2">${pc(ROOK_L, L.l2, LOGO_K, LOGO_K, L.sw)}${pc(ROOK_L, L.l2, `url(#${id}b)`, LOGO_Y, 2.6)}</g>` +
      (L.crown ? `<g class="lgCrown">${crown(...L.crown)}</g>` : '');
  };
  if (compact){
    const L = { fs: 52, base: 60, B: 180, U: 222, Y: 343, l1: 246, l2: 286, s: .62, ex: 4.5, sw: 6, crown: [166, 23, -18, .55] };
    return `<svg class="logosvg sm" viewBox="0 0 368 74" role="img" aria-label="Chess Bully" font-family="${F}">${logoDefs(id)}${chessBW(id, 2, 60, 46, 154, 6, 'start')}${word(L)}</svg>`;
  }
  const L = { fs: 88, base: 202, B: 50, U: 117, Y: 309, l1: 151, l2: 214, s: 1.05, ex: 4.5, sw: 8, crown: [40, 134, -8, .9] };
  const spark = (x, y, r, c) => `<path class="lgSpark" d="M${x},${y - r}Q${x},${y} ${x + r},${y}Q${x},${y} ${x},${y + r}Q${x},${y} ${x - r},${y}Q${x},${y} ${x},${y - r}Z" fill="${c}" stroke="${LOGO_K}" stroke-width="2.5" stroke-linejoin="round"/>`;
  // a chessboard lying flat like a table top, seen from a player's seat; CHESS and BULLY stand on it
  const ZF = 1.32, YH = -329, CY = 561, K = 168, COLS = 8, ROWS = 6;
  const P = (X, z) => `${(180 + X * K / z).toFixed(1)},${(YH + CY / z).toFixed(1)}`;
  const zAt = (r) => ZF - (ZF - 1) * r / ROWS;
  const cell = (X0, X1, z0, z1) => `M${P(X0, z0)}L${P(X1, z0)}L${P(X1, z1)}L${P(X0, z1)}Z`;
  let squares = '';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
    squares += `<path d="${cell(-1 + 2 * c / COLS, -1 + 2 * (c + 1) / COLS, zAt(r), zAt(r + 1))}" fill="${(r + c) % 2 ? '#1a1520' : '#e6dfd1'}"/>`;
  const zb = ZF * 1.025, zn = .982, fy = (YH + CY / zn).toFixed(1);
  const oval = (cx, cy, rx, ry) => { let d = ''; for (let i = 0; i < 24; i++){ const t = i / 24 * Math.PI * 2; d += (i ? 'L' : 'M') + (cx + rx * Math.cos(t)).toFixed(1) + ',' + (cy + ry * Math.sin(t)).toFixed(1); } return d + 'Z'; };
  const board = `<path d="M${P(-1.07, zn)}L${P(1.07, zn)}L${(180 + 1.07 * K / zn).toFixed(1)},${+fy + 7}L${(180 - 1.07 * K / zn).toFixed(1)},${+fy + 7}Z" fill="#7a0716" stroke="${LOGO_K}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="${cell(-1.07, 1.07, zb, zn)}" fill="#c8102e" stroke="${LOGO_K}" stroke-width="3.5" stroke-linejoin="round"/>` + squares +
    `<path d="${cell(-1, 1, ZF, 1)}" fill="url(#${id}v)"/>` +
    `<path d="${cell(-1, 1, ZF, 1)}" fill="none" stroke="${LOGO_K}" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<path d="${oval(180, 116, 150, 7)}" fill="#000" opacity=".35"/><path d="${oval(184, 205, 168, 10)}" fill="#000" opacity=".4"/>`;
  // CHESS: black and white like the pieces, on its own line above BULLY
  const chessWord = chessBW(id, 180, 114, 76, 306, 8, 'middle');
  return `<svg class="logosvg" viewBox="0 46 360 204" role="img" aria-label="Chess Bully" font-family="${F}">${logoDefs(id)}
    <g class="lgBurst">${board}</g>
    <g class="lgChess">${chessWord}</g>
    <g class="lgWord">${word(L)}</g>
    
  </svg>`.replace(/\n\s*/g, '');
}
const INTRO = { coach: null, color: 'w' };
// one short name for each rival, so their card on the home screen stays one line
const SHORTNAME = { frost: 'Ice Queen', count: 'The Count', ex: 'The Ex', bully: 'Bully', robo: 'Robo-9', madame: 'Madame Z' };
const shortName = (c) => SHORTNAME[c.id] || c.name.split(' ').pop();
// the top circles: big totals get shortened so they fit
function streakNum(n){ n = Math.max(0, Math.floor(n || 0)); return n < 10000 ? String(n) : compactNum(n); }
const streakLen = (n) => Math.min(4, streakNum(n).length);
function compactNum(n){ n = Math.max(0, Math.floor(n || 0)); const f = (v, u) => (v < 10 ? (Math.floor(v * 10) / 10).toFixed(1).replace(/\.0$/, '') : Math.floor(v)) + u; return n < 1000 ? String(n) : n < 1e6 ? f(n / 1e3, 'K') : n < 1e9 ? f(n / 1e6, 'M') : f(n / 1e9, 'B'); };
const LEVELS = [['new','Never played','Lessons first, then games'],['moves','Know the moves','Rookie League'],['casual','Play sometimes','Street League'],['club','Pretty good','Club League'],['pro','Really good','Pro League'],['master','Tournament pro','Master Class']];
const LEAGUE_SUB = ['Never played', 'Know the moves', 'Play sometimes', 'Win most games', 'Really good', 'Tournaments'];
const INTRO_LG = { id: null };
const levelWord = (elo) => elo < 600 ? 'Beginner' : elo < 900 ? 'Easy' : elo < 1150 ? 'Medium' : elo < 1400 ? 'Tough' : elo < 1800 ? 'Hard' : 'Master';
VIEWS.home = () => {
  if (!use3d()) return homeFlat();
  const isNew = !S.nick && !S.level;
  if (INTRO_LG.id && LEAGUE[INTRO_LG.id] && INTRO_LG.id !== CUR_LG) setLeague(INTRO_LG.id);
  let coach = ON_LADDER.has(INTRO.coach) ? INTRO.coach : nextCoach().id;
  if (homeLg(coach) !== CUR_LG) setLeague(homeLg(coach));
  let level = '';
  const P = CB_3D.PLACES, order = CB_3D.PLACE_ORDER;
  const place = () => effectivePlace(coach);
  document.body.classList.add('intro');
  if (INTRO_LG.id && LEAGUE[INTRO_LG.id] && INTRO_LG.id !== CUR_LG) setLeague(INTRO_LG.id);
  let lg = LEAGUE[CUR_LG];
  // the six levels as six faces: tap one to play that level's rival
  const pic = (id) => `<span class="fpic" style="background:${(COACH[id] || {}).color || '#333'}"><img src="${A.portraitSrc(id, 'idle')}" alt=""></span>`;
  const sixCards = () => D.LEAGUES.map(l => { const id = l.ids[0], c = COACH[id], done = passed(l);
    return `<button class="cc sixc${done ? ' beat' : ''}${c.boss ? ' boss' : ''}" data-c="${id}" aria-pressed="${id === coach}" aria-label="${esc(c.name)}, ${esc(l.name)}" style="--lc:${l.color}">${done ? `<i class="ok">✓</i>` : ''}${pic(id)}<span class="fstrip"><b>${esc(l.short)}</b></span></button>`; }).join('');
  const bigCard = (id) => { const l = leagueOf(id), c = COACH[id];
    return `<div class="rbface">${pic(id)}</div><div class="grow rbtx"><small style="color:${l.color}">${esc(l.name)}${c.boss ? ' · Final boss' : ''}</small><b>${esc(c.name)}</b><span class="rbwins">${pipsHtml(l)}<span>${esc(winsLine(l))}</span></span></div>`; };
  const needsStart = !isNew && !S.ladderStart && D.LEAGUES.length > 1; let startPick = null;
  // every level's card shows that level's rival, so the six faces are on Home from the very first visit
  const startCards = D.LEAGUES.map((l, i) => `<button class="cc lvl lgpick face" data-start="${l.id}" aria-pressed="false" style="--lc:${l.color}">${pic(l.ids[0])}<span class="fstrip"><b>${esc(shortName(rivalOf(l)))}</b><span class="lv">${esc(l.short)}</span></span></button>`).join('');
  const levelCards = LEVELS.map(([k, t, sub], i) => `<button class="cc lvl face" data-l="${k}" aria-pressed="false" style="--lc:${D.LEAGUES[i].color}">${pic(D.LEAGUES[i].ids[0])}<span class="fstrip"><b>${esc(shortName(rivalOf(D.LEAGUES[i])))}</b><span class="lv">${esc(t)}</span></span></button>`).join('');
  const placeCards = `<button class="plc" data-p="auto" aria-pressed="${!pickedPlace()}"><img id="autoImg" alt="" src="places/${place()}.jpg?v=2"><i class="badge">Rival's spot</i><span id="autoName">${P[CB_3D.COACH_PLACE[coach]] ? plTwo(CB_3D.COACH_PLACE[coach]) : 'Their own place'}</span></button>` +
    (pickedPlace() ? [pickedPlace(), ...order.filter(id => id !== pickedPlace())] : order).map(id => `<button class="plc" data-p="${id}" aria-pressed="${pickedPlace() === id}"><img alt="" src="places/${id}.jpg?v=2" loading="lazy"><span title="${esc(P[id].label)}">${plTwo(id)}</span></button>`).join('') +
    `<button class="plc more" id="plMore" data-go="places" aria-label="See all ${order.length} places"><i class="mosaic">${['library', 'vault', 'poolhall', 'tokyo'].map(id => `<img alt="" src="places/${id}.jpg?v=2" loading="lazy">`).join('')}</i><span>All ${order.length} places</span></button>`;
  const qs = quests(), qDone = qs.filter(q => (S.quests.prog[q.id] || 0) >= q.need).length, due = dueBlunders().length;
  main.innerHTML = `<section class="intro">
    <div class="introTop" id="introTop">
      <div class="introBar">${S.champ ? `<span class="chip champ" id="champChip">${A.icon('trophy')}<b>Champ</b></span>` : ''}<button class="iconbtn glassbtn streakbtn${(S.streak || 0) > 0 ? ' lit' : ''}" id="homeStreak" aria-label="${S.streak || 0} day streak, ${qDone} of 3 done today">${A.icon('flamebold')}<b data-len="${streakLen(S.streak)}">${streakNum(S.streak || 0)}</b></button><span class="grow"></span><button class="iconbtn glassbtn" id="introGear" aria-label="Settings">${A.icon('gearflame')}</button></div>
      <h1 class="biglogo">${logoSVG()}</h1><p class="tagline" id="quote">Sit down. Get roasted. Get good.</p><p class="here" id="hereTag"></p></div>
    <div class="gap"></div>
    <div class="introPanel" id="introPanel">
      ${isNew ? `<div class="step"><span class="num">1</span>How good are you?</div>` : needsStart ? `<div class="step"><span class="num">1</span>Pick your league</div>` : `<div class="step"><span class="num">1</span>Your rival</div><div class="rivalbig" id="rivalBig" style="--lc:${lg.color}"></div>`}
      <div class="strip${isNew || needsStart ? ' grid6' : ' six'}" id="lvlStrip">${isNew ? levelCards : needsStart ? startCards : sixCards()}</div>
      <p class="clknote" id="clkNote" hidden></p>
      <div class="step"><span class="num">2</span>Pick where you wanna be<em class="swipe">Swipe for more ›</em></div>
      <div class="strip pscroll" id="plStrip">${placeCards}</div>
      <div class="row sitrow">${isNew ? '' : `<div class="seg sm" id="colSeg"><button data-v="w" aria-pressed="${INTRO.color === 'w'}">White</button><button data-v="b" aria-pressed="${INTRO.color === 'b'}">Black</button></div>`}<button class="btn pink grow sit" id="sitBtn"></button></div>
      
      ${isNew ? '' : `<div class="extras6 x4 big five four"><button class="xb" data-go="train">${A.icon('train')}<span>Learn</span></button><button class="xb" data-go="versus">${A.icon('versus')}<span>Versus</span></button><button class="xb" data-go="facts">${A.icon('book')}<span>Stories</span></button><button class="xb" id="homeResp" aria-label="Points and scoreboard">${A.icon('fistbump')}<span><b>${compactNum(S.respect)}</b> pts</span></button></div>`}
    </div></section>`;
  BGHUD = hudOf('#introTop', '#introPanel');
  const paint = () => {
    $('#hereTag').textContent = plName(place());
    if (!needsStart) $$('#lvlStrip .cc').forEach(b => b.setAttribute('aria-pressed', isNew ? b.dataset.l === level : b.dataset.c === coach));
    if (!isNew && !needsStart && $('#rivalBig')){ $('#rivalBig').innerHTML = bigCard(coach); $('#rivalBig').style.setProperty('--lc', leagueOf(coach).color); }
    const own = CB_3D.COACH_PLACE[coach] || 'park', pk = pickedPlace() === own ? 'auto' : (pickedPlace() || 'auto');
    // a row you can swipe: the coach's own spot first, then every other place, then the full list
    $$('#plStrip .plc[data-p]').forEach(b => { if (b.dataset.p !== 'auto') b.hidden = b.dataset.p === own; b.setAttribute('aria-pressed', pk === b.dataset.p); });
    $('#autoImg').src = `places/${own}.jpg?v=2`; $('#autoName').innerHTML = plTwo(own);
    if (needsStart){ $$('#lvlStrip [data-start]').forEach(b => b.setAttribute('aria-pressed', b.dataset.start === startPick)); $('#sitBtn').textContent = startPick ? `Start in the ${LEAGUE[startPick].name}` : 'Pick a league'; $('#sitBtn').disabled = false; }
    else { /* level pick or ladder below */ }
    { const n = $('#clkNote'), k = !isNew && !needsStart && COACH[coach] && CLOCKS[COACH[coach].tier]; if (n){ n.hidden = !k; n.innerHTML = k ? `Clock game: ${esc(k.say.split(',')[0])}. <button class="linkbtn" id="clkHow">How it works</button>` : ''; const hb = $('#clkHow'); if (hb) hb.onclick = () => clockHelp(COACH[coach].tier, null); } }
    if (!isNew){ $("#quote").textContent = COACH[coach].tag || pick(COACH[coach].intro); $('#sitBtn').textContent = isTutor(coach) ? `Sit down with ${shortName(COACH[coach])}` : `Play ${COACH[coach].name}`; if ($('#colSeg')) $('#colSeg').hidden = isTutor(coach); }
    else { $('#sitBtn').textContent = level === 'new' ? 'Start lesson one' : 'Sit down'; $('#sitBtn').disabled = false; }
    backdrop(place());
  };
  const bindRungs = () => $$('#lvlStrip .cc').forEach(b => b.onclick = () => {
    if (needsStart){ startPick = b.dataset.start; setLeague(startPick); coach = LEAGUE[startPick].ids[0]; SND.tap && SND.tap(); paint(); return; }
    if (isNew){ level = b.dataset.l; SND.tap && SND.tap(); paint(); return; }
    const id = b.dataset.c; lg = leagueOf(id); setLeague(lg.id); INTRO_LG.id = lg.id; save(); SND.tap && SND.tap();
    coach = INTRO.coach = id; paint();
  });
  bindRungs();
  $$('#lgSeg [data-lg]').forEach(b => b.onclick = () => {
    const l = LEAGUE[b.dataset.lg];
    if (!leagueOpen(l)){ const prev = D.LEAGUES[D.LEAGUES.indexOf(l) - 1]; tip(b, `Beat ${COACH[prev.ids[0]].name}, the ${prev.short} boss, to move up`); return; }
    lg = l; INTRO_LG.id = l.id; setLeague(l.id); save(); SND.tap && SND.tap();
    $$('#lgSeg [data-lg]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#lvlStrip').innerHTML = rungCards(l); bindRungs();
    const pickable = l.ids.filter(id => coachRec(id).unlocked);
    coach = INTRO.coach = pickable.find(id => !coachRec(id).w) || pickable[pickable.length - 1];
    paint(); $('#lvlStrip').scrollLeft = 0;
  });
  $$('#featRow [data-fr]').forEach(b => b.onclick = () => { const id = b.dataset.fr, why = featLock(id);
    if (why){ tip(b, why); return; }
    const l = leagueOf(id), t = $(`#lgSeg [data-lg="${l.id}"]`); if (t && l.id !== lg.id) t.click();
    coach = INTRO.coach = id; SND.tap && SND.tap(); paint(); });
  if ($('#champChip')) $('#champChip').onclick = () => toast('You beat the Bully. You are the Champ.');
  // tap a circle for the full number
  if ($('#homeStreak')) $('#homeStreak').onclick = () => { SND.tap && SND.tap(); todaySheet(); };
  if ($('#homeResp')) $('#homeResp').onclick = () => { SND.tap && SND.tap(); route('board'); };
  $$('#plStrip .plc[data-p]').forEach(b => b.onclick = () => { S.settings.place = b.dataset.p; save(); paint(); });
  $$('#colSeg button').forEach(b => b.onclick = () => { INTRO.color = b.dataset.v; $$('#colSeg button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#introGear').onclick = () => settingsSheet();
  bindGo();
  $('#sitBtn').onclick = () => {
    if (needsStart){ if (!startPick){ tip($('#lvlStrip'), 'Pick a league first', ''); $('#lvlStrip').classList.remove('nudge'); void $('#lvlStrip').offsetWidth; $('#lvlStrip').classList.add('nudge'); return; } coach = startLeague(startPick); INTRO.coach = coach; INTRO_LG.id = startPick; }
    if (isNew){
      if (!level){ tip($('#lvlStrip'), 'Pick how good you are first', ''); $('#lvlStrip').classList.remove('nudge'); void $('#lvlStrip').offsetWidth; $('#lvlStrip').classList.add('nudge'); return; }
      S.level = level;
      coach = startLadder(level); INTRO.coach = coach; INTRO_LG.id = COACH[coach].league;
      if (level === 'club' || level === 'pro' || level === 'master') setHelp('less');
      save(); markActive(); boardSync();
    }
    BGPLACE = place();
    document.body.classList.add('leaving');
    setTimeout(() => {
      ARRIVE = true;
      // never played: straight into lesson one. Everyone else picks: learn first, or just play
      if (isNew && level === 'new'){ route('coaches'); tutorLesson(coach); }
      else { route('coaches'); coachGame(coach, INTRO.color); }
    }, 420);
  };
  paint();
  // keep the chosen cards in view
  ['#lvlStrip', '#plStrip'].forEach(id => { const st = $(id), b = st && $('[aria-pressed=true]', st); if (!b) return;
    const x = b.getBoundingClientRect().left - st.getBoundingClientRect().left + st.scrollLeft; // where the card sits inside its strip
    st.scrollLeft = Math.max(0, x - 12); });
};
// the three newest rivals, shown on Home so players know who waits at the top. Locked ones say how to reach them.
const FEATURED = ['frost', 'winters', 'kingmaker'];
function featLock(id){
  const l = leagueOf(id); if (coachRec(id).unlocked) return '';
  if (!leagueOpen(l)){ const prev = D.LEAGUES[D.LEAGUES.indexOf(l) - 1]; return `Waits in the ${l.name}. Beat ${COACH[prev.ids[0]].name}, the ${prev.short} boss, to move up.`; }
  const wait = l.ids.find(x => !coachRec(x).w); return `Beat ${COACH[wait].name} first. Rivals go in order.`;
}
const featCards = () => FEATURED.filter(id => COACH[id]).map(id => { const c = COACH[id], lock = !coachRec(id).unlocked, l = leagueOf(id);
  return `<button class="fr${lock ? ' locked' : ''}" data-fr="${id}">${av(id, 'idle', 'sm')}<b>${esc(c.name)}</b><small>${lock ? A.icon('lock') + ' ' : ''}${id === 'kingmaker' ? 'Final boss' : esc(l.short) + ' league'}</small></button>`; }).join('');
function todaySheet(){
  // kept simple: your name, your streak, your points, and one puzzle a day that earns points
  const today = dayKey(), yday = addDays(today, -1), played = S.lastDay === today;
  const alive = played || S.lastDay === yday, n = alive ? (S.streak || 0) : 0;
  const week = Array.from({length:7}, (_, i) => addDays(today, i-6));
  const bonus = 5 * Math.min((played ? n : alive ? n : 0) + 1, 10);
  const pk = dailyPick(), done = dailyDone(), worth = pk.hard ? 25 : 15;
  const sub = played ? 'You played today. Come back tomorrow to keep it going.' : n ? 'Play anything today to keep it going.' : 'Play anything today to start one.';
  sheet(`<div class="stk"><p class="stkname">${esc(S.nick || 'Player')}</p>
    <div class="stkhead">${A.icon('flamebold')}<div class="grow"><h2>${n ? `${n.toLocaleString()}-day streak` : 'Start a streak'}</h2><p>${sub}</p></div></div>
    <div class="week stkweek">${week.map((d, i) => `<span class="${i === 6 ? 'now' : ''}"><i class="${S.days.includes(d) ? 'on' : ''}"></i>${i === 6 ? 'Today' : ['S','M','T','W','T','F','S'][new Date(d + 'T12:00').getDay()]}</span>`).join('')}</div>
    <div class="stkpts"><div class="row"><b class="grow">Your points</b><b class="stknum">${(S.respect || 0).toLocaleString()}</b></div><p>${played ? `Come back tomorrow for a +${bonus} point streak bonus.` : `Play today for a +${bonus} point streak bonus.`}</p></div>
    <div class="stkpz${done ? ' ok' : ''}"><div class="grow"><b>Today's puzzle</b><small>${done ? `Solved. A new one comes tomorrow.` : `${pk.hard ? 'Checkmate in two moves' : 'Checkmate in one move'} · +${worth} points`}</small></div>${done ? `<span class="stkok" id="tdPuzzle">✓ +${worth}</span>` : `<button class="btn yel sm" id="tdPuzzle">Play</button>`}</div>
    <button class="btn pink full" id="tdOk">Back to the table</button></div>`, (el, close) => {
      $('#tdOk', el).onclick = close;
      if (!done) $('#tdPuzzle', el).onclick = () => { close(); dailyView(); };
    });
}
function homeFlat(){
  const nc = nextCoach(); const qs = quests(); const due = dueBlunders().length;
  const nt = nextTitle(); const prevT = [...D.TITLES].reverse().find(x => x[0] <= S.respect);
  const pct = nt ? Math.round((S.respect - prevT[0]) / (nt[0] - prevT[0]) * 100) : 100;
  const today = dayKey();
  const week = Array.from({length:7}, (_, i) => addDays(today, i-6));
  const done = qs.filter(q => (S.quests.prog[q.id]||0) >= q.need).length;
  main.innerHTML = `
  <div class="card hero">
    ${use3d() ? `<button class="pv3btn" data-go="pregame" data-id="${nc.id}" aria-label="Play ${esc(nc.name)}"><div class="boardwrap" id="pv3"></div><span class="pvtag">${esc(placeLabel(nc.id))}</span></button><button class="btn ghost full" data-go="places" style="margin:-4px 0 12px">Pick your place: ${CB_3D.PLACE_ORDER.length} real places</button>` : ''}
    <div class="row">${av(nc.id, 'smug', 'lg')}<div class="grow"><p class="small"><span class="lgpill" style="--lc:${LADDER().color}">${esc(LADDER().name)}${nc.boss ? ' · Final boss' : ''}</span></p><h2>${esc(nc.name)}</h2><p class="small rbwins">${pipsHtml(LADDER())}<span>${esc(winsLine(LADDER()))}</span></p></div></div>
    <p style="margin:12px 0;font-weight:500">"${esc(pick(nc.intro))}"</p>
    <button class="btn pink full" data-go="pregame" data-id="${nc.id}">Play ${esc(nc.name)}</button>
  </div>
  <div class="card featcard"><div class="row"><h3 class="grow">Six levels, six rivals</h3><span class="tag">${D.LEAGUES.filter(passed).length}/6</span></div><div class="ladgrid six" id="featRow">${D.LEAGUES.map(l => { const id = l.ids[0], c = COACH[id], done = passed(l); return `<button class="lr${done ? ' beat' : ''}${id === nc.id ? ' next' : ''}" data-fr="${id}" style="--lc:${l.color}" aria-label="${esc(c.name)}, ${esc(l.name)}">${done ? '<i class="ok">✓</i>' : ''}${av(id, 'idle', 'sm')}<b>${esc(l.short)}</b></button>`; }).join('')}</div></div>
  <div class="card">
    <div class="row"><div class="grow"><p class="small mute">${esc(S.nick || 'Rookie')}</p><h3 id="flatTitle">${esc(title())}</h3></div><b id="flatResp">${S.respect.toLocaleString()}</b></div>
    <div class="bar" style="margin-top:8px"><i id="flatBar" style="width:${pct}%"></i></div>
    <p class="small mute" id="flatNext" style="margin-top:6px">${nt ? `${(nt[0]-S.respect).toLocaleString()} points to ${esc(nt[1])}` : 'Top title. The whole block knows you.'}</p>
  </div>
  <div class="card">
    <div class="row"><h3 class="grow">Today's goals</h3><span class="tag">${done}/3</span></div>
    ${qs.map(q => { const p = Math.min(q.need, S.quests.prog[q.id]||0); const ok = p >= q.need; return `<div class="quest"><span class="tick ${ok?'on':''}">${ok?'✓':''}</span><span class="grow">${esc(q.text)}</span><span class="small mute">${p}/${q.need}</span></div>`; }).join('')}
    <p class="small mute" style="margin-top:6px">Finish all three for 30 bonus points.</p>
  </div>
  <button class="tile full" data-go="trap"><span class="small mute">Trap of the day</span><span class="big">${esc(trapToday().name)}</span><span class="small">${S.traps[today] ? 'Cracked today' : 'Learn it in a minute'}</span></button>
  <div class="card">
    <div class="row"><h3 class="grow">Streak</h3><span class="chip fire">${A.icon('flamebold')}${(S.streak || 0).toLocaleString()} day${S.streak === 1 ? '' : 's'}</span></div>
    <div class="week" style="margin-top:10px">${week.map(d => `<span><i class="${S.days.includes(d)?'on':''}"></i>${['S','M','T','W','T','F','S'][new Date(d+'T12:00').getDay()]}</span>`).join('')}</div>
  </div>`;
  $$('#featRow [data-fr]').forEach(b => b.onclick = () => { const id = b.dataset.fr; setLeague(homeLg(id)); INTRO_LG.id = CUR_LG; save(); SND.tap && SND.tap(); route('home'); });
  $$('#lgChips [data-lg]').forEach(b => b.onclick = () => { setLeague(b.dataset.lg); INTRO_LG.id = b.dataset.lg; save(); route('home'); });
  if ($('#pv3')){ const pv = new CB_3D.Board3D($('#pv3'), { coach: nc.id, venue: pickedPlace(), preview: true, orient: 'w' }, Board2D); pv.setFen(new Chess().fen(), { animate: false }); pv.mood('smug'); }
  bindGo();
}
function bindGo(root=main){
  $$('[data-go]', root).forEach(b => b.onclick = () => {
    const g = b.dataset.go;
    if (g === 'pregame') pregame(b.dataset.id);
    else if (g === 'trap') trapView();
    else if (g === 'facts') factsView();
    else if (g === 'rehab') rehabView();
    else route(g);
  });
}

VIEWS.places = () => {
  if (!use3d()){ main.innerHTML = backHead('Places', 'home') + `<div class="card"><p>Places need a phone that can show 3D, and this one can't. A newer phone will show them.</p></div>`; bindBack('home'); return; }
  const order = CB_3D.PLACE_ORDER, P = CB_3D.PLACES;
  const owner = Object.fromEntries(D.COACHES.filter(c => CB_3D.COACH_PLACE[c.id]).map(c => [CB_3D.COACH_PLACE[c.id], c.id]));
  let i = Math.max(0, order.indexOf(pickedPlace() || 'park'));
  main.innerHTML = backHead('Places', 'home') + `
    <div class="hudcard" id="plTop"><p class="small" id="plSub"></p><h2 id="plName"></h2><p class="small" id="plPick"></p></div>
    <div class="boardwrap" id="bw"></div>
    <div class="imm-bottom" id="plBot"><p class="small" style="text-align:center;margin:0 0 6px">Drag to look around. Pinch to lean in.</p>
      <div class="row" style="gap:8px"><button class="btn ghost" id="plPrev" aria-label="Previous place">${A.icon('back')}</button><button class="btn pink grow" id="plUse">Play here</button><button class="btn ghost" id="plNext" aria-label="Next place" style="transform:scaleX(-1)">${A.icon('back')}</button></div>
      <button class="btn ghost full sm" id="plAuto" style="margin-top:8px">Let each rival pick</button></div>`;
  bindBack('home');
  const board = new Board($('#bw'), { always3d: true, venue: order[i], immersive: true, hud: hudOf('#plTop', '#plBot'), orient: 'w' });
  board.setFen(new Chess().fen(), { animate: false });
  const show = () => {
    const id = order[i], c = owner[id] && COACH[owner[id]];
    $('#plName').innerHTML = `${esc(plName(id))}${plNick(id) ? `<small class="pp">${esc(plNick(id))}</small>` : ''}`;
    $('#plSub').textContent = `${i + 1} of ${order.length} · ${c ? c.name + "'s spot" : 'Open to everyone'}`;
    const mine = pickedPlace();
    $('#plPick').textContent = mine === id ? 'You play here now' : mine ? 'You play at: ' + plName(mine) : 'Right now each rival picks their own place';
    $('#plUse').textContent = mine === id ? 'Playing here' : 'Play here';
  };
  const go = (d) => { i = (i + d + order.length) % order.length; board.setPlace && board.setPlace(order[i]); show(); };
  $('#plPrev').onclick = () => go(-1); $('#plNext').onclick = () => go(1);
  $('#plUse').onclick = () => { S.settings.place = order[i]; save(); show(); toast('All your games are here now'); };
  $('#plAuto').onclick = () => { S.settings.place = 'auto'; save(); show(); toast('Each rival plays at their own place'); };
  show();
};

VIEWS.coaches = () => {
  main.innerHTML = `<h1 style="margin:8px 0 4px">Rivals</h1>` +
  (S.champ ? `<div class="card champcard">${A.icon('trophy')}<b>You are the Champ.</b><span class="small mute">You beat the Bully on his own bench.</span></div>` : '') +
  `<p class="small mute" style="margin:0 0 10px">One rival in each level. Beat them ${WINS} times to move up. They play harder after every win.</p>` +
  D.LEAGUES.map(l => { const c = rivalOf(l), r = coachRec(c.id, l.id);
    return `<div class="card"><button class="coachcard${l.id === CUR_LG ? ' now' : ''}" data-c="${c.id}" style="--lc:${l.color}">${av(c.id, passed(l) ? 'mad' : 'idle')}
      <div class="grow"><p class="small" style="margin:0"><span class="lgpill" style="--lc:${l.color}">${esc(l.name)}${c.boss ? ' · Final boss' : ''}</span></p><h3>${esc(c.name)}</h3>
      <p class="small mute">${c.tutor ? 'Teaches every lesson, then plays you' : esc(c.skill)}</p>
      <p class="small rbwins">${pipsHtml(l)}<span>${esc(winsLine(l))}</span></p></div></button></div>`; }).join('');
  $$('[data-c]').forEach(b => b.onclick = () => { const id = b.dataset.c; setLeague(homeLg(id)); INTRO_LG.id = CUR_LG; save(); pregame(id); });
};

function pregame(id, again){
  if (isTutor(id) && !again) return tutorView(id);
  if (COACH[id] && COACH[id].warmup && !again && !cRec(id).done) return courseView(id);
  const c = COACH[id]; const r = coachRec(id);
  const lastBl = (S.games.filter(g => g.coach === id).pop() || {}).blunders;
  const memory = lastBl ? c.memory.replace('{n}', lastBl) : pick(c.intro);
  let color = 'w';
  sheet(`<div class="row">${av(id, 'talk', 'lg')}<div class="grow"><h2>${esc(c.name)}</h2><p class="small mute">${esc(c.blurb)}</p></div></div>
    <div class="bubble" style="margin:14px 0 14px 8px">${esc(memory)}</div>
    <p class="small mute">Play as</p><div class="seg" id="colSeg"><button aria-pressed="true" data-v="w">White</button><button aria-pressed="false" data-v="b">Black</button><button aria-pressed="false" data-v="r">Random</button></div>
    ${c.play.clock ? '<p class="small"><b>Blitz:</b> you get 5 minutes plus 3 seconds a move. He moves instantly.</p>' : ''}
    <p class="small mute">Win: +${c.reward} points${S.streak > 1 ? ` · ${S.streak}-day streak bonus` : ''}</p>
    <button class="btn pink full" id="goBtn" style="margin-top:10px">Let's go</button>`, (el, close) => {
      speak(c, memory);
      $$('#colSeg button', el).forEach(b => b.onclick = () => { color = b.dataset.v; $$('#colSeg button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); });
      $('#goBtn', el).onclick = () => { close(); const col = color === 'r' ? (Math.random() < .5 ? 'w' : 'b') : color; BGPLACE = effectivePlace(id); route('coaches'); ARRIVE = true; coachGame(id, col); };
    });
}

/* ---------------- coach game ---------------- */
let END_GAME = null; // lets the test page end a coach game
/* teach-as-you-play: a short tip before each of your moves, fitted to the league */
/* One plan for the learner's next move. The tip, the coach's Hint line and the Hint arrow all come from it,
   so they always point to the same move, and it is always a move that fits the board right now. */
function teachPlan(ch, user, c){
  const opp = user === 'w' ? 'b' : 'w', W = user === 'w', ply = ch.history().length, N = E.NAMES, VAL = { p:1, n:3, b:3, r:5, q:9, k:0 };
  const legal = ch.moves({ verbose: true });
  const risk = (cc) => E.hanging(cc, user).reduce((t, h) => t + VAL[h.type], 0);
  const now = risk(ch);
  // a move is safe when it leaves the moved piece guarded and puts nothing else of yours up for grabs
  const safe = (m) => { const t = new Chess(ch.fen()); t.move(m); if (t.isCheckmate()) return true;
    if (E.hanging(t, user).some(h => h.square === m.to)) return false;
    if (risk(t) > now) return false;
    for (const r of t.moves({ verbose: true })){ t.move(r); const mate = t.isCheckmate(); t.undo(); if (mate) return false; }
    return true; };
  const find = (from, to) => legal.find(m => m.from === from && m.to === to);
  const mateIn1 = legal.find(m => { const t = new Chess(ch.fen()); t.move(m); return t.isCheckmate(); });
  if (mateIn1) return { m: mateIn1, text: `Checkmate is on the board: move your ${N[mateIn1.piece]} to ${mateIn1.to}.` };
  if (ch.inCheck()){
    const out = legal.filter(safe), take = out.find(m => m.captured), king = out.find(m => m.piece === 'k'), m = take || king || out[0] || legal[0];
    const how = m.captured ? `take the piece giving check with your ${N[m.piece]} on ${m.to}` : m.piece === 'k' ? `move your king to ${m.to}` : `put your ${N[m.piece]} in the way on ${m.to}`;
    return { m, text: `You're in check. Best way out: ${how}.` };
  }
  const prey = E.hanging(ch, opp);
  const grabs = legal.filter(m => m.captured && (prey.some(h => h.square === m.to) || VAL[m.captured] > VAL[m.piece]) && safe(m)).sort((x, y) => VAL[y.captured] - VAL[x.captured]);
  if (grabs.length){ const m = grabs[0], open = !ch.attackers(m.to, opp).length; return { m, text: open ? `Their ${N[m.captured]} on ${m.to} is free: nothing guards it. Take it with your ${N[m.piece]}.` : `Take their ${N[m.captured]} on ${m.to} with your ${N[m.piece]}. It's worth more than your ${N[m.piece]}.` }; }
  const mineRisk = E.hanging(ch, user).sort((x, y) => VAL[y.type] - VAL[x.type])[0];
  if (mineRisk){
    const outs = legal.filter(m => m.from === mineRisk.square && safe(m)).sort((x, y) => Math.abs(3.5 - 'abcdefgh'.indexOf(x.to[0])) - Math.abs(3.5 - 'abcdefgh'.indexOf(y.to[0])));
    if (outs.length) return { m: outs[0], text: `Your ${N[mineRisk.type]} on ${mineRisk.square} can be taken. Move it to ${outs[0].to}.` };
    const guard = legal.filter(m => m.from !== mineRisk.square && safe(m)).find(m => { const t = new Chess(ch.fen()); t.move(m); return !E.hanging(t, user).some(h => h.square === mineRisk.square); });
    if (guard) return { m: guard, text: `Your ${N[mineRisk.type]} on ${mineRisk.square} can be taken. Guard it: move your ${N[guard.piece]} to ${guard.to}.` };
  }
  if (c && c.tier !== 'beginner') return { m: null, text: '' };
  if (ply < 20){
    const h = (sq) => W ? sq : sq[0] + (9 - +sq[1]);
    const myPawn = (sq) => { const x = ch.get(sq); return x && x.type === 'p' && x.color === user; };
    if (!myPawn(h('e4')) && !myPawn(h('d4'))){
      for (const [f, t, word] of [[h('e2'), h('e4'), 'king'], [h('d2'), h('d4'), 'queen']]){ const m = find(f, t); if (m && safe(m)) return { m, text: `Tap the pawn in front of your ${word}, then the dot on ${t}. It grabs the middle.` }; }
    }
    for (const [f, ts] of [[h('g1'), [h('f3')]], [h('b1'), [h('c3'), h('d2')]]]){
      for (const t of ts){ const m = find(f, t); if (m && safe(m)) return { m, text: `Bring your knight (the horse) from ${f} out to ${t}.` }; }
    }
    for (const [f, ts] of [[h('f1'), [h('c4'), h('e2'), h('d3'), h('b5')]], [h('c1'), [h('f4'), h('e3'), h('g5'), h('d2')]]]){
      for (const t of ts){ const m = find(f, t); if (m && safe(m)) return { m, text: `Bring your bishop from ${f} out to ${t}.` }; }
    }
    const oo = legal.find(m => m.flags.includes('k')) || legal.find(m => m.flags.includes('q'));
    if (oo && safe(oo)) return { m: oo, text: `Castle: tap your king, then the dot on ${oo.to}. Your rook jumps over to guard it.` };
  }
  return { m: null, text: pick(["Check what their last move attacks.", "Look for checks, captures, then threats.", "Find a piece with no job and use it.", "Ahead? Trade pieces. Behind? Keep them."]) };
}
function teachTip(ch, user, c){ return teachPlan(ch, user, c).text; }
function coachGame(id, userColor, opt = {}){
  if (ON_LADDER.has(id) && homeLg(id) !== CUR_LG) setLeague(homeLg(id));
  if (isTutor(id) && !opt.practice) return tutorView(id);
  if (COACH[id] && COACH[id].warmup && !opt.practice && !cRec(id).done) return courseView(id);
  if (!opt.warmed && !opt.practice && dueBlunders().length && S.warmDay !== dayKey()) { WARM_RV = ON_LADDER.has(id) ? id : null; return warmupFirst(() => coachGame(id, userColor, Object.assign({}, opt, { warmed: true }))); }
  const c = COACH[id], PLAY = fairPlay(c);
  if (fairEase(c)) setTimeout(() => toast(`${shortName(c)} goes a bit easier this game, to keep it fair`), 900);
  const G = { c, ch: new Chess(), user: userColor, teach: !!opt.practice || c.tier === 'beginner' || c.tier === 'rookie', recs: [], s1p: null, s1: null, busy: false, ready: false, over: false, pausing: null, explain: explainOn(c, opt.practice), clock: CLOCKS[c.tier] ? CLOCKS[c.tier].t : 0, rclock: CLOCKS[c.tier] ? CLOCKS[c.tier].t : 0, inc: CLOCKS[c.tier] ? CLOCKS[c.tier].inc : 0, tick: null, takebacks: 0 };
  main.innerHTML = `
    ${board3d() ? `<div class="row" style="margin:6px 0"><button class="iconbtn" id="backBtn" aria-label="Leave game">${A.icon('back')}</button><h3 class="grow">${esc(c.name)}</h3><span class="load" id="engLoad"><span class="spin"></span> Waking your rival</span>${G.clock ? `<span class="clock rc" id="clkR" role="button" aria-label="Their clock">${fmtClk(G.rclock)}</span><span class="clock" id="clk" role="button" aria-label="Your clock">${fmtClk(G.clock)}</span>` : ''}</div>` : `<h3 class="srh">${esc(c.name)}</h3>`}
    <div class="coachbar" id="cbar" style="--nm:${esc(JSON.stringify(c.name))}">${av(id, 'idle')}<div class="bubble" id="bub">${esc(pick(c.intro))}</div></div>
    ${S.settings.eval ? '<div class="evalbar"><i id="evi" style="width:50%"></i></div>' : ''}
    ${board3d() ? '' : `<div class="plate" id="plTop"><button class="iconbtn pback" id="backBtn" aria-label="Leave game">${A.icon('back')}</button><span class="pin" id="plTopIn"></span><span class="load" id="engLoad"><span class="spin"></span></span>${G.clock ? `<span class="clock rc" id="clkR" role="button" aria-label="Their clock">${fmtClk(G.rclock)}</span>` : ''}</div>`}<div class="boardwrap" id="bw" style="--rc:${esc(c.color || '#f5c542')}"></div>${board3d() ? '' : `<div class="plate" id="plBot"><span class="pin" id="plBotIn"></span>${G.clock ? `<span class="clock" id="clk" role="button" aria-label="Your clock">${fmtClk(G.clock)}</span>` : ''}</div>`}
    ${(S.tapHints || 0) < 3 ? `<div class="taphint" id="tapHint">${A.icon('play')}<span>Tap one of your pieces, then tap where it goes</span></div>` : ''}
    ${G.teach ? '<div class="tipbar" id="tipbar"><i>Tip</i><span>Your move. Tap a piece, then a dot.</span></div>' : ''}
    <div class="movelist imm-bottom" id="ml"${!board3d() && G.teach ? ' hidden' : ''}></div>
    <div class="gbar" id="gbar"><button class="btn ghost" id="hintBtn">Hint</button><button class="btn ghost" id="tbBtn">Take back</button>${G.teach ? '' : `<button class="btn ghost" id="radBtn">Radar ${S.settings.radar ? 'on' : 'off'}</button>`}<button class="btn ghost" id="resBtn">Resign</button></div>
    <div id="pauseBar"></div>`;
  const board = new Board($('#bw'), { coach: id, venue: pickedPlace(), captures: true, immersive: true, hud: hudOf(S.settings.eval ? '.evalbar' : '#cbar', '#tipbar, #ml'), orient: userColor, movable: () => (G.ready && !G.busy && !G.over && !G.pausing && G.ch.turn() === G.user) ? G.user : null, dests: destsFn(() => G.ch), onMove: (f, t, p) => userMove(f, t, p),
    onSelect: (sq, why, tapSq) => { const h = $('#tapHint span');
      if (!G.ready && !G.over){ if ($('#tipbar span')) $('#tipbar span').textContent = `One moment, ${shortName(c)} is sitting down.`; else toast(`One moment, ${shortName(c)} is sitting down.`); return; }
      if (why === 'wait') return;
      // on the 3D table the pill would sit on the board, so the same words go into the tip bar under it
      const tsq = sq || tapSq, tp = tsq && G.board && G.board.pos[tsq], who = shortName(c);
      if (G.teach && tp && !board3d()) G.board.nameTag(tsq, PINFO[tp.type][0]);
      if ((document.body.classList.contains('imm') || $('#main .boardwrap.fl')) && $('#tipbar span')){ const nd = sq ? G.board.o.dests(sq).length : 0, dot = nd === 1 ? 'Tap the glowing dot to move it there.' : nd ? 'Tap a glowing dot to move it there.' : 'It has no move right now. Tap another piece.', txt = sq ? (G.teach && tp ? `Your ${PINFO[tp.type][0].toLowerCase()} ${PINFO[tp.type][1]}. ${dot}` : dot) : why === 'notYours' ? (G.teach && tp ? `That's ${who}'s ${PINFO[tp.type][0].toLowerCase()}. Tap one of yours at the bottom.` : `Those are ${who}'s. Tap one of yours at the bottom.`) : ''; if (txt) $('#tipbar span').textContent = txt; }
      if (!h) return; h.textContent = sq ? 'Now tap a glowing dot to move it there' : why === 'notYours' ? 'Tap one of yours at the bottom first' : 'Tap one of your pieces, then tap where it goes'; } });
  G.board = board; self.CB_GAME = G;
  const say = (mood, line, fact, cls) => {
    $('#cbar').innerHTML = av(id, mood) + `<div class="bubble" id="bub">${cls ? `<span class="cls ${cls}">${clsName(cls)}</span>` : ''}<b>${esc(line)}</b>${fact ? `<span class="fact">${esc(fact)}</span>` : ''}</div>`;
    const bar = $('#cbar'); bar.classList.remove('talk'); void bar.offsetWidth; bar.classList.add('talk');
    speak(c, line + (fact ? ' ' + fact : ''));
    if (board.mood) board.mood(mood, 1200 + line.length * 45);
  };
  const radar = () => (S.settings.radar || G.teach) && G.ch.turn() === G.user ? Object.fromEntries(E.hanging(G.ch, G.user).map(h => [h.square, 'danger'])) : {};
  const paint = (opt={}) => {
    board.setFen(G.ch.fen(), { last: lastOf(G.ch), marks: chessMarks(G.ch, radar()), arrows: opt.arrows || [], animate: opt.animate !== false, slow: !!opt.slow });
    $('#ml').innerHTML = G.ch.history().map((s, i) => { const rec = G.recs.find(r => r.ply === i); return `<span class="${rec ? 'm-' + rec.cls : ''}">${i%2===0 ? (i/2+1) + '.' : ''}${esc(s)}</span>`; }).join('');
    const ml = $('#ml'); ml.scrollLeft = ml.scrollWidth;
    plates();
  };
  // on the flat board each side gets a name plate: whose turn it is, what they have taken, who is ahead
  const plates = () => {
    if (!$('#plTop')) return;
    const left = { w:{}, b:{} }; for (const row of G.ch.board()) for (const x of row) if (x) left[x.color][x.type] = (left[x.color][x.type] || 0) + 1;
    const FULL = { q:1, r:2, b:2, n:2, p:8 }, VAL = { q:9, r:5, b:3, n:3, p:1 };
    const taken = (col) => { let h = '', v = 0; for (const t of ['q','r','b','n','p']){ const k = Math.max(0, FULL[t] - (left[col][t] || 0)); v += k * VAL[t]; for (let i = 0; i < k; i++) h += `<i>${flatPiece(t, col)}</i>`; } return { h, v }; };
    const opp = G.user === 'w' ? 'b' : 'w', mine = taken(opp), theirs = taken(G.user), lead = mine.v - theirs.v;
    const side = (who, col, nm, got, up) => `<span class="pk">${flatPiece('k', col)}</span><b>${esc(nm)}</b><span class="caps">${got.h ? `<span class="cap">${got.h}</span>` : ''}</span>${up > 0 ? `<em>+${up}</em>` : ''}`;
    const myName = S.nick && S.nick.trim().length > 1 ? S.nick.trim().slice(0, 14) : 'You';
    const turn = G.over ? null : G.ch.turn();
    const top = $('#plTop'), bot = $('#plBot');
    $('#plTopIn').innerHTML = side('them', opp, c.name, theirs, -lead) + (turn === opp && !G.clock ? '<span class="tm">Thinking</span>' : ''); top.classList.toggle('on', turn === opp);
    $('#plBotIn').innerHTML = side('you', G.user, myName, mine, lead) + (turn === G.user && !G.clock ? '<span class="tm">Your move</span>' : ''); bot.classList.toggle('on', turn === G.user);
  };
  paint();
  // a rival game opens like a real match: both players, who has White, who moves first
  if (!board3d() && !self.CB_FASTLEAD){
    const me = { n: (S.nick || 'You').slice(0, 14), pic: meAv() }, them = { n: shortName(c), pic: av(id, 'idle') };
    const L = ON_LADDER.has(c.id) ? leagueOf(c.id) : null, lg = L ? `${L.short} · ${passed(L) ? 'rematch' : 'win ' + (leagueDone(L) + 1) + ' of ' + WINS}` : '';
    faceoff(G.user === 'w' ? me : them, G.user === 'w' ? them : me, (lg ? lg + '. ' : '') + (G.user === 'w' ? 'You move first.' : shortName(c) + ' moves first.'));
  }
  cur.cleanup = () => { G.over = true; clearInterval(G.tick); ENG && ENG.stop(); };
  $('#backBtn').onclick = async () => { if (G.over || G.ch.history().length < 2 || await confirmSheet('Leave this game? It counts as a loss.', 'Leave', 'Stay')){ if (!G.over && G.ch.history().length >= 2) finish('l', 'You walked away.'); else route('coaches'); } };
  if ($('#radBtn')) $('#radBtn').onclick = () => { S.settings.radar = !S.settings.radar; save(); $('#radBtn').textContent = 'Radar ' + (S.settings.radar ? 'on' : 'off'); paint({ animate:false }); if (S.settings.radar) toast('Danger radar: red squares are pieces you could lose'); };
  $('#resBtn').onclick = async () => { if (!G.over && await confirmSheet('Resign this game?', 'Resign', 'Keep playing')) finish('l', 'You resigned.'); };
  $('#hintBtn').onclick = async () => {
    if (G.over || G.ch.turn() !== G.user || G.busy) return;
    if (!G.ready || !ENG){ toast(`One moment, ${shortName(c)} is sitting down.`); return; }
    G.busy = true; $('#hintBtn').disabled = true;
    const fen = G.ch.fen();
    // beginners, and any game where the full engine didn't load, get the same move the tip names
    const plan = (G.teach || (ENG && ENG.kind === 'mini')) ? teachPlan(G.ch, G.user, c) : null;
    const res = plan && plan.m ? null : await analysisFor(fen);
    G.busy = false; $('#hintBtn').disabled = false;
    if (G.ch.fen() !== fen) return;
    const mv = plan && plan.m ? plan.m : res && res.lines[0] ? (() => { try { return new Chess(fen).move(E.uciToObj(res.lines[0].uci)); } catch(e){ return null; } })() : null;
    if (!mv) return;
    if (!G.teach) addRespect(-2);
    paint({ arrows: [{ from: mv.from, to: mv.to, kind: 'hint' }], animate: false });
    const words = plan && plan.m ? plan.text : `Move your ${E.NAMES[mv.piece]} from ${mv.from} to ${mv.to}.`;
    if ($('#tipbar span')) $('#tipbar span').textContent = words;
    say('smug', pick(c.hint), `Try this: ${moveWords(mv).replace(/^./, x => x.toLowerCase())}. Follow the arrow.`);
  };
  $('#tbBtn').onclick = () => takeBack();

  function analysisFor(fen){
    if (G.s1fen === fen && G.s1p){ setTimeout(() => ENG && ENG.stop(), 900); return G.s1p; }
    return ENG.analyse(fen, { depth: 12, multipv: 2, movetime: 1500 });
  }
  // both clocks: yours runs on your turn, theirs while they think. Tapping a clock explains it (and stops the time while you read)
  function clockPaint(){
    const me = G.ch.turn() === G.user;
    [['#clk', G.clock, me], ['#clkR', G.rclock, !me]].forEach(([q, ms, on]) => { const el = $(q); if (!el) return; el.textContent = fmtClk(ms); el.classList.toggle('on', on && !G.over && !G.pausing); el.classList.toggle('low', ms <= 30000); });
  }
  function startClock(){
    if (!G.clock) return;
    clearInterval(G.tick);
    $$('#clk, #clkR').forEach(el => el.onclick = () => { if (G.over) return; const was = G.pausing; G.pausing = G.pausing || 'help'; clockHelp(c.tier, null); const w = setInterval(() => { if (!$('.ov #clkGo')){ clearInterval(w); if (G.pausing === 'help') G.pausing = was; } }, 300); });
    let t0 = Date.now();
    G.tick = setInterval(() => {
      const now = Date.now(), dt = now - t0; t0 = now;
      if (G.over) return;
      if (G.pausing){ clockPaint(); return; }
      if (G.ch.turn() === G.user) G.clock -= dt; else G.rclock -= dt;
      clockPaint();
      if (G.clock <= 0){ clearInterval(G.tick); finish('l', 'Out of time.'); }
      else if (G.rclock <= 0){ clearInterval(G.tick); finish('w', `${shortName(c)} ran out of time.`); }
    }, 200);
    clockPaint();
  }
  function userTurn(){
    if (G.over) return;
    paint({ animate: false });
    if (G.teach && $('#tipbar span')){ const t = teachTip(G.ch, G.user, c); $('#tipbar span').textContent = t || 'Your move. Tap a piece, then a dot.'; }
    if (G.teach && !board3d() && G.ch.history().length < 2){ G.board.clearTags(); G.board.frameNames(true); }
    G.s1fen = G.ch.fen(); G.s1grade = canGrade(ENG);
    G.s1p = ENG.analyse(G.s1fen, { depth: 12, multipv: 2, movetime: 2500 });
    const gradeNow = canGrade(ENG);
    G.s1p.then(r => { if (gradeNow && S.settings.eval && $('#evi') && r.lines[0]) $('#evi').style.width = E.wp(r.lines[0].cp) + '%'; });
  }
  // a slip anywhere in a move must never leave the board locked: unlock it and let the player try again
  async function userMove(from, to, promo){
    try { await userMove0(from, to, promo); }
    catch(e){ if (G.over) return; G.busy = false; paint({ animate: false }); if (G.ch.turn() !== G.user && ENG){ G.busy = true; ENG.analyse(G.ch.fen(), { depth: Math.max(8, PLAY.depth), multipv: PLAY.K, movetime: 1200 }).then(coachMove).catch(() => { G.busy = false; }); } }
  }
  async function userMove0(from, to, promo){
    if (G.busy || G.over || !G.ready || !ENG){ paint({ animate: false }); return; }
    const fenBefore = G.ch.fen();
    let mv; try { mv = G.ch.move({ from, to, promotion: promo || 'q' }); } catch(e){ paint({ animate:false }); return; }
    G.busy = true;
    if ($('#tapHint')){ $('#tapHint').remove(); S.tapHints = (S.tapHints || 0) + 1; save(); }
    if (G.clock) G.clock += G.inc;
    if (G.teach){ G.board.clearTags(); if ($('#tipbar span')) $('#tipbar span').textContent = `${shortName(c)} is thinking.`; }
    (mv.captured ? SND.cap : SND.move)(); if (G.ch.inCheck()) SND.check();
    paint();
    if (board.mood) board.mood('think', 6000);
    const uci = mv.from + mv.to + (mv.promotion || '');
    const grading = canGrade(ENG);
    ENG.stop();
    const s1 = (G.s1fen === fenBefore && G.s1p && grading === G.s1grade) ? await G.s1p : await ENG.analyse(fenBefore, { depth: 10, multipv: 2, movetime: 800 });
    if (G.over) return;
    const fenAfter = G.ch.fen();
    let s2;
    if (G.ch.isGameOver()) s2 = { lines: G.ch.isCheckmate() ? [{ uci:'', cp: -E.MATE, mate: 0, pv: [] }] : [{ uci:'', cp:0, mate:null, pv:[] }] };
    else s2 = await ENG.analyse(fenAfter, { depth: Math.max(10, PLAY.depth), multipv: Math.max(2, PLAY.K), movetime: 1800 });
    if (G.over) return;
    if (!grading){
      // the move checker hasn't loaded yet: no grade now, this move gets checked when the game ends
      G.recs.push({ ply: G.ch.history().length - 1, san: mv.san, uci, cls: null, pending: true, fen: fenBefore });
      if (!G.toldPending){ G.toldPending = true; toast("My move checker is still loading. I'll grade your moves at the end."); }
      paint();
      if (G.ch.isGameOver()){ G.busy = false; return endCheck(); }
      return coachMove(s2);
    }
    const j = E.judge(fenBefore, uci, s1, s2);
    const fact = E.explain(fenBefore, uci, s1, s2, j);
    const rec = { ply: G.ch.history().length - 1, san: mv.san, uci, cls: j.cls, loss: j.loss, bestUci: j.bestUci || '', bestCp: j.bestCp, best: j.bestUci ? E.sanOf(fenBefore, j.bestUci) : '', fen: fenBefore, fact };
    G.recs.push(rec);
    const moodBy = { best:'mad', great:'mad', good:'idle', inacc:'smug', mistake:'happy', blunder:'happy' };
    const lineBy = { best:c.best, great:c.great, good:c.good, inacc:c.inacc, mistake:c.mistake, blunder:c.blunder };
    if (j.cls === 'great' || j.cls === 'best'){ SND.good(); if (j.cls === 'great') addRespect(5, 'great move'); }
    if (j.cls === 'blunder' || j.cls === 'mistake'){
      SND.bad();
      const th = E.theme(fenBefore, uci, s2, s1);
      S.themes[th] = (S.themes[th] || 0) + 1; rec.theme = th;
      if (j.bestUci && j.loss >= 15) remember({ fen: fenBefore, best: j.bestUci, bestSan: E.sanOf(fenBefore, j.bestUci), played: mv.san, theme: th, coach: id, bestCp: j.bestCp });
    }
    const showLine = G.teach || j.cls !== 'good' || Math.random() < .5;
    const punished = G.slip && mv.captured && (j.cls === 'best' || j.cls === 'great' || j.cls === 'good') && c.oops;
    G.slip = false;
    if (punished && !G.ch.isGameOver()) say('mad', pick(c.oops), fact, j.cls);
    else if (showLine || G.ch.isGameOver()) say(moodBy[j.cls], pick(lineBy[j.cls]), fact, j.cls);
    paint();
    if (G.ch.isGameOver()){ G.busy = false; return endCheck(); }
    if (j.cls === 'blunder' || j.cls === 'mistake'){
      paint({ arrows: j.bestUci ? [{ from: j.bestUci.slice(0,2), to: j.bestUci.slice(2,4), kind: 'best' }] : [], animate: false });
      if (j.cls === 'blunder' && (S.settings.pause || G.teach)){
        G.pausing = true;
        $('#pauseBar').innerHTML = `<div class="row" style="margin-top:10px"><button class="btn yel grow" id="pTb">Take it back</button><button class="btn ghost grow" id="pGo">Play on</button></div><p class="small mute">The green arrow shows the better move.</p>`;
        await new Promise(res => { $('#pTb').onclick = () => { G.pausing = 'tb'; res(); }; $('#pGo').onclick = () => { G.pausing = 'go'; res(); }; });
        $('#pauseBar').innerHTML = '';
        const choice = G.pausing; G.pausing = null;
        if (choice === 'tb'){ G.busy = false; takeBack(true); return; }
      }
    }
    await coachMove(s2);
  }
  function bookMove(){
    const book = PLAY.book && D.BOOK[PLAY.book];
    if (!book || G.user === 'w') return null;
    const mine = G.ch.history().filter((_, i) => i % 2 === 0);
    for (const line of book){
      if (mine.length >= line.length) continue;
      if (!mine.every((s, i) => s === line[i])) continue;
      const nx = line[mine.length];
      try { const t = new Chess(G.ch.fen()); const m = t.move(nx); if (m.san.includes('Qxf7') && !m.san.includes('#')) continue; return m.from + m.to + (m.promotion || ''); } catch(e){}
    }
    return null;
  }
  async function coachMove(s2){
    if (G.over) return;
    const t0 = Date.now();
    const fen = G.ch.fen();
    const book = bookMove();
    let uci = book || E.pickMove(fen, s2.lines, PLAY);
    if (G.recs.length === 0 && G.user === 'b' && !uci) uci = E.pickMove(fen, s2.lines, PLAY);
    // a human-style slip by the coach: if you punish it next move, the coach reacts in their own voice
    G.slip = !book && !!(E.lastPick && E.lastPick.slip);
    // with explanations on, your own move's verdict stays up a moment longer before the computer answers
    await sleep(Math.max(0, Math.max(G.explain ? 1500 : 0, PLAY.ms + Math.random()*300) - (Date.now() - t0)));
    if (G.over) return;
    const before = new Chess(G.ch.fen()), ply = G.ch.history().length;
    let mv; try { mv = G.ch.move(E.uciToObj(uci)); } catch(e){ const ms = G.ch.moves({ verbose:true }); mv = G.ch.move(ms[0]); }
    if (G.clock) G.rclock += G.inc;
    (mv.captured ? SND.cap : SND.move)(); if (G.ch.inCheck()) SND.check();
    if (G.explain){
      // the move glides over slowly, its two squares stay lit, the coach says what it did and why,
      // and your turn starts when you tap, so nothing flies by
      const w = whyMove(before, mv, G.ch, ply);
      say(mv.captured ? 'happy' : 'talk', w.head, w.why);
      if (G.teach && $('#tipbar span')) $('#tipbar span').textContent = `Read what ${shortName(c)} did, then tap Got it, my move.`;
      paint({ slow: true });
      if (G.ch.isGameOver()) return setTimeout(() => { G.busy = false; endCheck(); }, 1400);
      await waitWhy();
      if (G.over) return;
      G.busy = false;
      return userTurn();
    }
    if (c.id === 'sarge' && !G.ch.isGameOver()){
      const hs = E.hanging(G.ch, G.user);
      if (hs.length) say('mad', 'RECRUIT!', `Your ${E.NAMES[hs[0].type]} on ${hs[0].square} is under attack and not properly guarded.`);
    }
    // each coach talks in their own voice when they take a piece or give check
    if (mv.captured && Math.random() < .6 && c.id !== 'sarge') say('happy', pick(c.grab || ['Mine now.', 'I\'ll take that.']), `Took your ${E.NAMES[mv.captured]} on ${mv.to}.`);
    else if (G.ch.inCheck() && !G.ch.isGameOver() && c.check && Math.random() < .6) say('smug', pick(c.check), `Your king is in check. Move it, block, or take the checking piece.`);
    paint();
    if (G.ch.isGameOver()){ G.busy = false; return endCheck(); }
    await sleep(320);
    if (G.over) return;
    G.busy = false;
    userTurn();
  }
  // one button takes the place of the game buttons until you've read the coach's line
  function waitWhy(){
    G.pausing = 'why';
    const bar = $('#gbar'); if (!bar){ G.pausing = null; return Promise.resolve(); }
    bar.classList.add('why');
    const b = document.createElement('button'); b.className = 'btn pink'; b.id = 'whyGo'; b.textContent = 'Got it, my move'; bar.appendChild(b);
    return new Promise(res => { b.onclick = () => { SND.tap && SND.tap(); b.remove(); bar.classList.remove('why'); G.pausing = null; res(); }; G.whyGo = b.onclick; });
  }
  function takeBack(fromPause){
    if (G.over || G.busy) return;
    const h = G.ch.history().length;
    if (!h) return;
    const plies = fromPause ? 1 : (G.ch.turn() === G.user ? 2 : 1);
    if (h < plies || (!fromPause && G.ch.turn() !== G.user)) return;
    for (let i=0;i<plies;i++) G.ch.undo();
    const lim = G.ch.history().length;
    G.recs = G.recs.filter(r => r.ply < lim);
    G.takebacks++;
    if (S.respect >= 3) addRespect(-3);
    say('smug', pick(c.takeback), '');
    if (G.ch.turn() !== G.user){ G.busy = true; ENG.analyse(G.ch.fen(), { depth: Math.max(10, PLAY.depth), multipv: PLAY.K, movetime: 1500 }).then(coachMove); }
    else userTurn();
  }
  function endCheck(){
    const ch = G.ch;
    if (ch.isCheckmate()) finish(ch.turn() === G.user ? 'l' : 'w', 'Checkmate.');
    else if (ch.isStalemate()) finish('d', 'Stalemate.');
    else if (ch.isThreefoldRepetition()) finish('d', 'Same position three times.');
    else if (ch.isInsufficientMaterial()) finish('d', 'Not enough pieces left to mate.');
    else finish('d', 'Draw.');
  }
  END_GAME = finish;
  function finish(res, why){
    if (G.over) return; G.over = true; clearInterval(G.tick); plates();
    const r = coachRec(id);
    const pend = G.recs.filter(x => x.pending);
    const graded = () => G.recs.filter(x => !x.pending && x.cls);
    const accOf = () => { const a = graded().map(x => E.moveAcc(x.loss)); return a.length ? Math.round(a.reduce((p, q) => p + q, 0) / a.length) : null; };
    const cnt = k => G.recs.filter(x => x.cls === k).length;
    const acc = pend.length ? null : (accOf() ?? 0);
    const bl = cnt('blunder'), mi = cnt('mistake'), bestN = cnt('best') + cnt('great');
    let earn = 5 + bestN;
    if (res === 'w'){ r.w++; S.wins++; earn += c.reward * (1 + 0.05 * Math.min(S.streak, 10)) + rungBeaten(id); }
    else if (res === 'd'){ r.d++; earn += c.reward / 2; } else r.l++;
    // a fair match: losses in a row make this rival ease off next time, a win or a draw puts them back to full strength
    r.ls = res === 'l' ? (r.ls || 0) + 1 : 0; rateGame(c.elo, res === 'w' ? 1 : res === 'd' ? .5 : 0);
    if (acc != null && acc >= 80 && G.recs.length >= 8) earn += 15;
    const gameRec = { coach: id, res, acc, blunders: bl, date: dayKey(), moves: G.ch.history().length };
    S.games.push(gameRec);
    S.games = S.games.slice(-60);
    questProgress('game');
    save();
    addRespect(earn, res === 'w' ? 'win' : res === 'd' ? 'draw' : 'effort');
    (res === 'w' ? SND.win : SND.lose)();
    if (res === 'w') confetti();
    const line = pick(res === 'w' ? c.lose : res === 'd' ? c.draw : c.win);
    speak(c, line);
    const hk = D.HECKLE[id], heckle = hk && res !== 'd' ? pick(res === 'w' ? hk.w : hk.l) : '';
    // the numbers and the review button: shown only once every move has a real grade
    const statsHtml = () => {
      const left = G.recs.filter(x => x.pending).length;
      if (G.gradeState === 'checking') return `<div class="card chwait" style="text-align:center;margin:0"><p class="load" style="justify-content:center"><span class="spin"></span> Checking your moves</p><p class="small" id="gPct" style="font-weight:700">0%</p></div>`;
      if (left) return `<p class="small" style="margin:0">I couldn't load my move checker, so this game has no grades. Your points still count.</p>`;
      const a = accOf() ?? 0, n = k => G.recs.filter(x => x.cls === k).length;
      const ms = bigMoments(G.recs);
      return `<div class="row"><div class="stat"><b>${a}%</b><span>Accuracy</span></div><div class="stat"><b>${n('best') + n('great')}</b><span>Best moves</span></div><div class="stat"><b>${n('mistake')}</b><span>Mistakes</span></div><div class="stat"><b>${n('blunder')}</b><span>Blunders</span></div></div>
      ${ms.length ? `<button class="btn pink full" data-a="rv" style="margin-top:14px">See your ${ms.length === 1 ? 'big moment' : `${ms.length} big moments`}</button>` : ''}`;
    };
    if (pend.length) G.gradeState = 'checking';
    sheet(`<div class="row">${av(id, res === 'w' ? 'mad' : 'happy', 'lg')}<div class="grow"><h2>${res === 'w' ? 'You won!' : res === 'd' ? 'Draw' : 'You lost'}</h2><p class="small mute">${esc(why)}</p></div></div>
      <div class="bubble" style="margin:12px 0 12px 8px">${esc(line)}</div>
      ${ON_LADDER.has(id) ? `<p class="small rbwins endwins">${pipsHtml(leagueOf(id))}<span>${esc(winsLine(leagueOf(id)))}</span></p>` : ''}
      ${heckle ? `<div class="heckle">${av('bully', res === 'w' ? 'mad' : 'smug', 'sm')}<div class="bubble"><b>The Bully:</b> ${esc(heckle)}</div></div>` : ''}
      <div id="endStats">${statsHtml()}</div>
      <div class="row" style="margin-top:8px"><button class="btn ghost grow" data-a="home">Done</button><button class="btn pink grow" data-a="again">Rematch</button></div>`,
      (el, close, ov) => { ov.dataset.sticky = 1; el.querySelector('[data-a=home]').onclick = () => { close(); route('coaches'); };
        const wire = () => {
          const has = !!el.querySelector('[data-a=rv]');
          el.querySelector('[data-a=again]').className = `btn ${has ? 'ghost' : 'pink'} grow`;
          const rv = el.querySelector('[data-a=rv]'); if (rv) rv.onclick = () => { close(); cur.cleanup && cur.cleanup(); reviewView(bigMoments(G.recs), { coach: id, mySide: G.user, back: () => route('coaches') }); };
        };
        wire();
        el.querySelector('[data-a=again]').onclick = () => { close(); coachGame(id, G.user === 'w' ? 'b' : 'w', opt); };
        if (pend.length) gradeLater(pend, (k) => { const g = el.querySelector('#gPct'); if (g) g.textContent = Math.round(k / pend.length * 100) + '%'; }).then(() => {
          G.gradeState = 'done';
          const left = G.recs.filter(x => x.pending).length;
          if (!left){ gameRec.acc = accOf() ?? 0; gameRec.blunders = cnt('blunder'); save(); }
          const box = el.querySelector('#endStats'); if (box){ box.innerHTML = statsHtml(); wire(); }
        });
      });
  }
  // grade the moves played before the move checker loaded, once it has
  async function gradeLater(list, step){
    const sf = await checker(45000);
    if (!sf) return;
    let k = 0;
    for (const rec of list){
      try {
        const after = new Chess(rec.fen); after.move(E.uciToObj(rec.uci));
        const s1 = await sf.analyse(rec.fen, { depth: 11, multipv: 2, movetime: 400 });
        const s2 = after.isGameOver() ? { lines: after.isCheckmate() ? [{ uci:'', cp: -E.MATE, mate: 0, pv: [] }] : [{ uci:'', cp: 0, mate: null, pv: [] }] }
          : await sf.analyse(after.fen(), { depth: 11, multipv: 2, movetime: 400 });
        const j = E.judge(rec.fen, rec.uci, s1, s2);
        Object.assign(rec, { cls: j.cls, loss: j.loss, bestUci: j.bestUci || '', bestCp: j.bestCp, best: j.bestUci ? E.sanOf(rec.fen, j.bestUci) : '', fact: E.explain(rec.fen, rec.uci, s1, s2, j) });
        delete rec.pending;
        if (j.cls === 'blunder' || j.cls === 'mistake'){
          const th = E.theme(rec.fen, rec.uci, s2, s1); S.themes[th] = (S.themes[th] || 0) + 1; rec.theme = th;
          if (j.bestUci && j.loss >= 15) remember({ fen: rec.fen, best: j.bestUci, bestSan: E.sanOf(rec.fen, j.bestUci), played: rec.san, theme: th, coach: id, bestCp: j.bestCp });
        }
      } catch(e){}
      step && step(++k);
    }
    save();
  }

  engine().then(() => {
    const ld = $('#engLoad'); if (ld) ld.remove();
    if (G.over) return;
    if (!canGrade(ENG)) toast('Slow connection, so your rival plays a simpler game for now');
    G.ready = true;
    const go = () => {
      startClock();
      if (userColor === 'w') userTurn();
      else { G.busy = true; say('smug', pick(c.intro), ''); ENG.analyse(G.ch.fen(), { depth: Math.max(8, PLAY.depth), multipv: PLAY.K, movetime: 1200 }).then(coachMove); }
    };
    if (G.clock && !S.clockSeen && !self.CB_FASTLEAD) clockHelp(c.tier, go); else go();
  });
}
function clsName(c){ return { best:'Best', great:'Great find', good:'Good', inacc:'Meh', mistake:'Mistake', blunder:'Blunder' }[c]; }

/* ---------------- after a game: your 3 big moments ---------------- */
// the slips that cost the most, then good moves to fill the rest, in the order they happened
function bigMoments(recs){
  const slips = recs.filter(r => r.bestUci && r.loss >= 8 && ['blunder', 'mistake', 'inacc'].includes(r.cls)).sort((a, b) => b.loss - a.loss).slice(0, 3);
  const rank = (r) => (r.cls === 'great' ? 2 : 0) + (/#/.test(r.san) ? 3 : /x/.test(r.san) ? 1 : 0);
  const goods = recs.filter(r => r.cls === 'great' || (r.cls === 'best' && /[x#+]/.test(r.san))).sort((a, b) => rank(b) - rank(a)).slice(0, 3 - slips.length);
  const worst = slips[0];
  return [...slips.map(r => Object.assign({}, r, { kind: 'slip', worst: r === worst })), ...goods.map(r => Object.assign({}, r, { kind: 'good' }))].sort((a, b) => a.ply - b.ply);
}
function reviewView(ms, o){
  const coach = COACH[o.coach] ? o.coach : 'bully', c = COACH[coach];
  if (!ms.length){ toast('A clean game. No big moments to show.'); return o.back(); }
  let i = 0;
  const show = () => {
    const m = ms[i], last = i === ms.length - 1, side = m.fen.split(' ')[1], no = Math.floor(m.ply / 2) + 1;
    main.innerHTML = `<div class="row" style="margin:6px 0"><button class="iconbtn" id="backBtn" aria-label="Back">${A.icon('back')}</button><h3 class="grow">Your big moments</h3><span class="tag">${i + 1} of ${ms.length}</span></div>
      <div class="coachbar" id="cbar">${av(coach, m.kind === 'slip' ? 'happy' : 'mad')}<div class="bubble" id="rvB"></div></div>
      <div class="boardwrap" id="bw"></div>
      <div class="gbar" id="rvBtns" style="position:relative;z-index:2"></div>`;
    $('#backBtn').onclick = o.back;
    const say = (h) => { $('#rvB').innerHTML = h; };
    const played = { from: m.uci.slice(0, 2), to: m.uci.slice(2, 4) };
    if (m.kind === 'slip') say(`<span class="cls ${m.cls}">${clsName(m.cls)}</span><b>${esc(pick(c[m.cls] || c.mistake))}</b><span class="fact">Move ${no}: you played ${esc(m.san)}. ${esc(m.fact || '')}${/Better was|You had/.test(m.fact || '') ? '' : ` Better was ${esc(m.best)}.`}</span>`);
    else say(`<span class="cls best">Nice one</span><b>${esc(pick(c[m.cls] || c.best))}</b><span class="fact">Move ${no}: ${esc(m.san)}. ${esc(m.fact || 'That was the move.')}</span>`);
    const ch = new Chess(m.fen);
    let trying = false, done = false;
    const board = new Board($('#bw'), { coach, orient: o.mySide, movable: () => trying && !done ? side : null, dests: destsFn(() => ch), onMove: async (f, t, p) => {
      let mv; try { mv = ch.move({ from: f, to: t, promotion: p || 'q' }); } catch(e){ return; }
      done = true;
      const uci = mv.from + mv.to + (mv.promotion || '');
      board.setFen(ch.fen(), { last: mv, marks: chessMarks(ch) });
      let ok = uci === m.bestUci;
      if (!ok){ try { const sf = await checker(20000); const a = sf ? await sf.analyse(ch.fen(), { depth: 11, multipv: 1, movetime: 1000 }) : { lines: [] }; if (!a.lines[0]) throw 0; const after = a.lines[0] ? -a.lines[0].cp : 0; ok = typeof m.bestCp === 'number' && E.wp(m.bestCp) - E.wp(after) < 5; } catch(e){} }
      if (ok){
        SND.good(); addRespect(5, 'slip fixed');
        S.blunders = S.blunders.filter(b => b.fen !== m.fen); save();
        say(`<span class="cls best">Fixed</span><b>${esc(pick(c.best))}</b><span class="fact">${uci === m.bestUci ? `${esc(mv.san)} is the move.` : `${esc(mv.san)} works too.`}</span>`);
      } else {
        SND.bad();
        remember({ fen: m.fen, best: m.bestUci, bestSan: m.best, played: m.san, theme: m.theme || 'other', coach: o.coach || '', bestCp: m.bestCp });
        setTimeout(() => { ch.undo(); board.setFen(ch.fen(), { arrows: [{ from: m.bestUci.slice(0, 2), to: m.bestUci.slice(2, 4), kind: 'best' }], animate: false }); }, 700);
        say(`<span class="cls mistake">Not quite</span><b>${esc(pick(c.mistake))}</b><span class="fact">It was ${esc(m.best)}. I'll bring this one back tomorrow in your warm-up.</span>`);
      }
      buttons();
    }});
    board.setFen(m.fen, { arrows: m.kind === 'slip' ? [{ ...played, kind: 'bad' }, { from: m.bestUci.slice(0, 2), to: m.bestUci.slice(2, 4), kind: 'best' }] : [{ ...played, kind: 'best' }], animate: false });
    const buttons = () => {
      const canTry = m.worst && !trying;
      $('#rvBtns').innerHTML = `${canTry ? '<button class="btn pink grow" id="rvTry">Try it again</button>' : ''}<button class="btn ${canTry ? 'ghost' : 'pink'} grow" id="rvNext">${last ? 'Done' : 'Next moment'}</button>`;
      if ($('#rvTry')) $('#rvTry').onclick = () => { trying = true; board.setFen(m.fen, { animate: false }); say(`<b>Find a better move than ${esc(m.san)}.</b><span class="fact">You're ${side === 'w' ? 'White' : 'Black'}. Make your move on the board.</span>`); $('#rvBtns').innerHTML = '<button class="btn ghost grow" id="rvShow">Show me</button>';
        $('#rvShow').onclick = () => { if (done) return; done = true; remember({ fen: m.fen, best: m.bestUci, bestSan: m.best, played: m.san, theme: m.theme || 'other', coach: o.coach || '', bestCp: m.bestCp });
          board.setFen(m.fen, { arrows: [{ from: m.bestUci.slice(0, 2), to: m.bestUci.slice(2, 4), kind: 'best' }], animate: false }); say(`<b>It was ${esc(m.best)}.</b><span class="fact">I'll bring this one back tomorrow in your warm-up.</span>`); buttons(); }; };
      $('#rvNext').onclick = () => { SND.tap && SND.tap(); if (last) o.back(); else { i++; show(); } };
    };
    buttons();
  };
  show();
}
/* a friend game has no rival watching each move, so the engine looks it over once it ends */
async function reviewHuman(lans, mySide, back, names){
  main.innerHTML = backHead('Your big moments', 'versus') + `<div class="card chwait" style="text-align:center"><p class="load" style="justify-content:center"><span class="spin"></span> Looking over your game</p><p class="small" id="rvPct" style="font-weight:700">0%</p></div>`;
  let gone = false; $('#backBtn').onclick = () => { gone = true; back(); };
  const fens = [], ch = new Chess(); fens.push(ch.fen());
  for (const m of lans){ try { ch.move(m); } catch(e){ break; } fens.push(ch.fen()); }
  const want = new Set(); for (let k = 0; k < fens.length - 1; k++) if (fens[k].split(' ')[1] === mySide){ want.add(k); want.add(k + 1); }
  let sf = null; try { sf = await checker(45000); } catch(e){}
  if (gone) return;
  if (!sf){ toast("I couldn't load my move checker. Try the review again in a minute."); return back(); }
  const res = {}; let n = 0;
  for (const k of [...want].sort((a, b) => a - b)){
    if (gone) return;
    const t = new Chess(fens[k]);
    if (t.isGameOver()) res[k] = { lines: t.isCheckmate() ? [{ uci: '', cp: -E.MATE, mate: 0, pv: [] }] : [{ uci: '', cp: 0, mate: null, pv: [] }] };
    else { try { res[k] = await sf.analyse(fens[k], { depth: 10, multipv: 2, movetime: 350 }); } catch(e){ res[k] = { lines: [] }; } }
    n++; const p = $('#rvPct'); if (p) p.textContent = Math.round(n / want.size * 100) + '%';
  }
  if (gone) return;
  const recs = [];
  for (let k = 0; k < fens.length - 1; k++){
    if (fens[k].split(' ')[1] !== mySide || !res[k] || !res[k].lines.length || !res[k + 1]) continue;
    const uci = lans[k];
    try {
      const j = E.judge(fens[k], uci, res[k], res[k + 1]);
      const fact = E.explain(fens[k], uci, res[k], res[k + 1], j);
      const san = new Chess(fens[k]).move(E.uciToObj(uci)).san;
      const r = { ply: k, san, uci, cls: j.cls, loss: j.loss, bestUci: j.bestUci || '', best: j.bestUci ? E.sanOf(fens[k], j.bestUci) : '', fen: fens[k], fact, bestCp: j.bestCp };
      if (j.cls === 'blunder' || j.cls === 'mistake') r.theme = E.theme(fens[k], uci, res[k + 1], res[k]);
      recs.push(r);
    } catch(e){}
  }
  reviewView(bigMoments(recs), { coach: 'bully', mySide, back });
}
/* yesterday's slips come back for a quick go before the next rival game */
function warmupFirst(go){
  const due = dueBlunders();
  if (!due.length || S.warmDay === dayKey()) return go();
  S.warmDay = dayKey(); save();
  const n = Math.min(3, due.length);
  sheet(`<h2>Quick warm-up?</h2><p class="mute">${n === 1 ? 'One move you missed in an earlier game. Find the better one before you play.' : `${n} moves you missed in earlier games. Find the better ones before you play.`}</p><div class="row" style="margin-top:14px;gap:8px"><button class="btn ghost grow" data-a="n">Skip</button><button class="btn pink grow" data-a="y">Warm up</button></div>`,
    (el, close) => { el.querySelector('[data-a=n]').onclick = () => { close(); go(); }; el.querySelector('[data-a=y]').onclick = () => { close(); drill(due.slice(0, n), go); }; });
}

/* ---------------- blunder memory ---------------- */
const BOXES = [1, 3, 7, 14, 30];
function remember(b){
  if (S.blunders.some(x => x.fen === b.fen)) return;
  S.blunders.push(Object.assign({ box: 0, due: addDays(dayKey(), 1), added: dayKey() }, b));
  S.blunders = S.blunders.slice(-150);
  save();
}
function dueBlunders(){ const t = dayKey(); return S.blunders.filter(b => b.due <= t); }

function rehabView(){
  const due = dueBlunders();
  const all = S.blunders.length;
  if (!due.length){
    main.innerHTML = `<div class="row" style="margin:6px 0"><button class="iconbtn" id="backBtn" aria-label="Back">${A.icon('back')}</button><h3 class="grow">Warm-up</h3></div>
      <div class="card"><div class="row">${av('closer','smug','lg')}<div class="bubble">${all ? `Nothing due today. I've still got ${all} of your mistakes on file though. See you tomorrow.` : 'No blunders on file yet. Go play a rival. You will make some. Trust me.'}</div></div></div>
      ${all ? `<button class="btn ghost full" id="early">Drill one early anyway</button>` : `<button class="btn pink full" data-go="coaches">Play a rival</button>`}`;
    $('#backBtn').onclick = () => route('train');
    bindGo();
    const e = $('#early'); if (e) e.onclick = () => drill([...S.blunders].sort((a,b) => a.due < b.due ? -1 : 1).slice(0, 5));
    return;
  }
  drill(due.slice(0, 8));
}
function plainMove(fen, san){
  try { const ch = new Chess(fen), m = ch.move(san); if (!m) return { say: esc(san) };
    const say = /^O-O/.test(m.san) ? 'castled' : m.captured ? `took their ${PNAME[m.captured]} with your ${PNAME[m.piece]}` : `moved your ${PNAME[m.piece]} to ${m.to}`;
    return { say, from: m.from, to: m.to };
  } catch(e){ return { say: esc(san) }; }
}
let WARM_RV = null;
function drill(list, then){
  let i = 0, fixedNow = 0;
  const out = () => then ? then() : route('home');
  const step = () => {
    if (i >= list.length){
      if (then){ toast(fixedNow === list.length ? 'Warm-up done. Now play.' : `You fixed ${fixedNow} of ${list.length}. The rest come back another day.`); return out(); }
      const lb = (list[list.length - 1] || {}).coach, lastRv = ON_LADDER.has(lb) ? lb : (WARM_RV || nextCoach().id);
      main.innerHTML = `<div class="card"><div class="row">${av(lastRv, fixedNow === list.length ? 'mad' : 'smug', 'lg')}<div class="bubble">${fixedNow === list.length ? (list.length === 1 ? "Okay. You fixed it. Don't get comfortable." : "Okay. You fixed them all. Don't get comfortable.") : `You fixed ${fixedNow} of ${list.length}. The rest come back another day.`}</div></div></div><button class="btn pink full" id="dn">${then ? "Let's play" : 'Done'}</button>`;
      $('#dn').onclick = out; return;
    }
    const b = list[i]; const ch = new Chess(b.fen); const side = ch.turn();
    let tries = 0;
    const rv = ON_LADDER.has(b.coach) ? b.coach : (WARM_RV || nextCoach().id);
    const bad = plainMove(b.fen, b.played), good = plainMove(b.fen, b.bestSan || b.best), badArrow = bad.from ? [{ from: bad.from, to: bad.to, kind: 'bad' }] : [];
    main.innerHTML = `<div class="row" style="margin:6px 0"><button class="iconbtn" id="backBtn" aria-label="Back">${A.icon('back')}</button><h3 class="grow">Fix an old mistake</h3><span class="tag" style="white-space:nowrap">${i+1} of ${list.length}</span></div>
      <div class="coachbar" id="cbar">${av(rv,'smug')}<div class="bubble">In an earlier game you <b>${bad.say}</b> (red arrow), and it cost you. You're ${side === 'w' ? 'White' : 'Black'}. Find a better move.</div></div>
      <div class="boardwrap" id="bw"></div><div class="gbar" style="position:relative;z-index:2"><button class="btn ghost grow" id="shBtn">Show me</button>${then ? '<button class="btn ghost grow" id="skBtn">Skip to the game</button>' : ''}</div>`;
    $('#backBtn').onclick = out;
    if ($('#skBtn')) $('#skBtn').onclick = out;
    const board = new Board($('#bw'), { coach: rv, orient: side, movable: () => side, dests: destsFn(() => ch), onMove: async (f, t, p) => {
      let mv; try { mv = ch.move({ from:f, to:t, promotion:p || 'q' }); } catch(e){ return; }
      const uci = mv.from + mv.to + (mv.promotion || '');
      board.setFen(ch.fen(), { last: mv, marks: chessMarks(ch) });
      let ok = uci === b.best;
      if (!ok){
        const sf = await checker(20000);
        const a = sf ? await sf.analyse(ch.fen(), { depth: 11, multipv: 1, movetime: 1200 }) : { lines: [] };
        if (a.lines[0]){ const after = -a.lines[0].cp; ok = typeof b.bestCp === 'number' && E.wp(b.bestCp) - E.wp(after) < 5; }
      }
      if (ok){
        SND.good(); fixedNow++; b.box++; S.fixed++;
        if (b.box >= BOXES.length){ S.blunders = S.blunders.filter(x => x !== b); toast('Fixed for good'); } else b.due = addDays(dayKey(), BOXES[b.box]);
        questProgress('rehab'); addRespect(8, 'slip fixed');
        $('#cbar').innerHTML = av(rv,'mad') + `<div class="bubble"><span class="cls best">Fixed</span><b>${esc(pick(COACH[rv].best))}</b>${uci !== b.best ? `<span class="fact">Also good: ${good.say.replace(/^moved /, '').replace(/^took/, 'take').replace(/^castled$/, 'castle')}.</span>` : ''}</div>`;
        i++; setTimeout(step, 1300);
      } else {
        SND.bad(); tries++;
        $('#cbar').innerHTML = av(rv,'happy') + `<div class="bubble"><span class="cls mistake">Nope</span><b>${esc(pick(COACH[rv].mistake))}</b><span class="fact">Try again.</span></div>`;
        setTimeout(() => { ch.undo(); board.setFen(ch.fen(), { arrows: badArrow, marks: tries >= 2 ? { [b.best.slice(0,2)]: 'goal' } : {} }); }, 900);
      }
    }});
    board.setFen(ch.fen(), { arrows: badArrow });
    $('#shBtn').onclick = () => {
      board.setFen(ch.fen(), { arrows: [{ from: b.best.slice(0,2), to: b.best.slice(2,4), kind: 'best' }] });
      $('#cbar').innerHTML = av(rv,'smug') + `<div class="bubble">The better move: <b>${good.say.replace(/^moved /, '').replace(/^took/, 'take').replace(/^castled$/, 'castle')}</b> (green arrow). I'll ask you again tomorrow.</div>`;
      b.due = addDays(dayKey(), 1); b.box = 0; save();
      setTimeout(() => { i++; step(); }, 2200);
    };
  };
  step();
}

/* ---------------- train ---------------- */
VIEWS.train = () => {
  const t = trapToday(); const due = dueBlunders().length;
  const lessonsDone = D.LESSONS.filter(l => S.lessons[l.id]).length;
  const L = D.SCHOOL, sDone = L.filter(l => sRec(l.id).done).length, sNx = schoolNext();
  const pct = Math.round(100 * sDone / L.length), k = sNx ? L.indexOf(sNx) : L.length - 1;
  const near = L.slice(Math.max(0, Math.min(k - 1, L.length - 3)), Math.max(0, Math.min(k - 1, L.length - 3)) + 3);
  const bar = (a, b) => `<span class="lbar"><i style="width:${b ? Math.round(100 * a / b) : 0}%"></i></span>`;
  const tick = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const step = (l) => { const r = sRec(l.id), now = l === sNx; return `<button class="lstep${r.done ? ' done' : ''}${now ? ' now' : ''}" data-sl="${l.n}"><span class="schn">${r.done ? tick : l.n}</span><span class="grow schtx"><b>${esc(l.t)}</b>${now ? `<small>${r.at ? `You're on step ${r.at + 1}` : 'Up next'}</small>` : ''}</span></button>`; };
  const tile = (id, ic, t, sub, a, b) => `<button class="tile ltile" id="${id}"><span class="lico">${ic}</span><span class="big">${t}</span>${sub ? `<span class="small">${sub}</span>` : ''}${b != null ? `<span class="lcnt"><b>${a}</b> of ${b}</span>${bar(a, b)}` : ''}</button>`;
  const pc = (t, c) => A.piece(t, c || 'w');
  const cnt = (a, b) => `${a} of ${b}`;
  const pt = (id, ic, t, sub) => `<button class="ptile" ${id === 'trap' ? 'data-go="trap"' : `id="${id}"`}><span class="lico">${ic}</span><span class="grow"><b>${t}</b><small>${sub}</small></span></button>`;
  main.innerHTML = `<div class="lhead"><h1>Learn</h1></div>
  <div class="card schcard lcourse"><div class="lctop">${av('bully', 'talk', 'sm')}<p class="lmeta grow">${!sDone && planFrom() ? `You start at lesson ${planFrom() + 1}, since you know the moves` : `${sDone} of ${L.length} lessons done`}</p></div>${bar(sDone, L.length)}
    <h2>${sNx ? `Lesson ${sNx.n}: ${esc(sNx.t)}` : 'Every lesson done'}</h2><p class="lsub">${sNx ? esc(sNx.sub) : 'Replay any lesson to sharpen up.'}</p>
    <button class="btn pink full" id="tSchool">${sNx ? (sRec(sNx.id).at ? `Continue lesson ${sNx.n}` : `Start lesson ${sNx.n}`) : 'Replay'}</button>
    <div class="lpath">${near.map(step).join('')}</div>
    <button class="btn ghost full" id="tSchoolAll">See all ${L.length} lessons</button>${sNx && sNx.n > 1 ? '<button class="linkbtn" id="tFrom1">Start from lesson 1</button>' : ''}</div>
  <h3 class="lsec">Practice</h3>
  <div class="grid2 pgrid">
    ${pt('trap', A.icon('trophy'), 'Trap of the day', S.traps[dayKey()] ? 'Done today ✓' : '+25 points')}
    ${pt('tMate1', pc('k'), 'Mate in one', cnt(S.puzzles.m1.length, D.MATE1.length))}
    ${pt('tTac', A.icon('swordsbold'), 'Tricks', cnt(S.puzzles.tac.length, D.TACTICS.length))}
    ${pt('tOpen', pc('p'), 'Openings', cnt(Object.keys(S.openings).length, D.OPENINGS.length))}
    ${pt('tEnd', pc('r'), 'Endgames', cnt(Object.keys(S.endgames).length, D.ENDGAMES.length))}
    ${pt('tRules', A.icon('book'), 'All the rules', 'Look one up')}
  </div>`;
  $$('#main .lstep').forEach(b => b.onclick = () => schoolLesson(+b.dataset.sl));
  bindGo();
  $('#tSchool').onclick = () => schoolLesson(sNx ? sNx.n : 1); $('#tSchoolAll').onclick = () => route('school'); const f1 = $('#tFrom1'); if (f1) f1.onclick = () => { S.startOne = true; save(); schoolLesson(1); };
  $('#tRules').onclick = rulebookView; $('#tMate1').onclick = () => mate1View(); $('#tTac').onclick = () => tacticView();
  $('#tOpen').onclick = openingsMenu; $('#tEnd').onclick = endgameMenu;
};
// marks a lesson screen: on the 3D table the note sits up top in one compact card so the coach's face stays clear
const LS3 = '<i class="ls3m" hidden></i>';
function backHead(t, to='train', extra=''){ return `<div class="row" style="margin:6px 0"><button class="iconbtn" id="backBtn" aria-label="Back">${A.icon('back')}</button><h3 class="grow">${esc(t)}</h3>${extra}</div>`; }
function bindBack(to='train'){ $('#backBtn').onclick = () => route(to); }

// lesson screens on the 3D table: one way out (the arrow at the bottom, beside the buttons) and an X that closes the note
function lessonChrome(){
  if (!board3d() || !$('#main .ls3m') || !$('#lsBtns') || $('#main .lsfoot')) return;
  const top = $('#backBtn') && $('#backBtn').closest('.row'), bar = $('#main .coachbar'), bub = bar && bar.querySelector('.bubble');
  if (top){ const foot = document.createElement('div'); foot.className = 'row lsfoot'; const lb = $('#lsBtns'); lb.parentNode.insertBefore(foot, lb); foot.appendChild($('#backBtn')); lb.classList.add('grow'); foot.appendChild(lb); top.remove(); }
  if (!bar || !bub) return;
  bar.insertAdjacentHTML('beforeend', '<button class="bx" id="noteX" aria-label="Close the note">&times;</button><button class="tipopen" id="noteOpen" aria-label="Show the note">Show tip</button>');
  $('#noteX').onclick = () => bar.classList.add('shut');
  $('#noteOpen').onclick = () => bar.classList.remove('shut');
  new MutationObserver(() => bar.classList.remove('shut')).observe(bub, { childList: true, subtree: true, characterData: true });
}
/* lessons on an empty board */
function lessonsMenu(){
  main.innerHTML = backHead('How the pieces move') + D.LESSONS.map(l => `<div class="card"><button class="coachcard" data-l="${l.id}"><div class="avw" style="background:var(--card2);padding:6px">${A.piece(l.piece, 'w')}</div><div class="grow"><h3>${esc(l.name)}</h3><p class="small">${'★'.repeat(S.lessons[l.id]||0)}${'☆'.repeat(3-(S.lessons[l.id]||0))}</p></div></button></div>`).join('');
  bindBack(); $$('[data-l]').forEach(b => b.onclick = () => lessonView(D.LESSONS.find(l => l.id === b.dataset.l)));
}
function pieceDests(type, sq, occupied={}){
  const f = FILES.indexOf(sq[0]), r = +sq[1]-1, out = [];
  const on = (x,y) => x>=0 && y>=0 && x<8 && y<8;
  const add = (x,y) => out.push(FILES[x]+(y+1));
  const slide = (dirs) => { for (const [dx,dy] of dirs){ let x=f+dx, y=r+dy; while (on(x,y)){ add(x,y); if (occupied[FILES[x]+(y+1)]) break; x+=dx; y+=dy; } } };
  if (type === 'r') slide([[1,0],[-1,0],[0,1],[0,-1]]);
  if (type === 'b') slide([[1,1],[-1,1],[1,-1],[-1,-1]]);
  if (type === 'q') slide([[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]);
  if (type === 'n') for (const [dx,dy] of [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]) if (on(f+dx,r+dy)) add(f+dx,r+dy);
  if (type === 'k') for (let dx=-1;dx<=1;dx++) for (let dy=-1;dy<=1;dy++) if ((dx||dy) && on(f+dx,r+dy)) add(f+dx,r+dy);
  if (type === 'p'){ if (on(f,r+1)) add(f,r+1); if (r === 1) add(f,r+2); }
  return out;
}
let LESSON_MOVE = null; // lets the test page make lesson moves
function lessonView(L, o = {}){
  let sq = L.start, stars = [...L.stars], moves = 0, type = L.piece;
  const who = o.coach || 'bully', pn = E.NAMES[L.piece];
  const left = () => stars.length ? `Stars left: <b>${stars.join(', ')}</b>` : 'All stars collected';
  main.innerHTML = backHead(o.title || L.name, o.back || 'train') + LS3 + `<div class="coachbar">${av(who,'talk')}<div class="bubble" id="bub"><b>${esc(L.name)}: your turn</b><span class="fact">${esc(L.text)}</span><span class="tipline"><i>Do this</i>Tap a glowing dot to move your ${pn}. Reach every star.</span></div></div><div class="boardwrap" id="bw"></div><p class="center small lscnt" id="cnt">${left()} · Moves: 0 · Par ${L.par}</p><div class="row" id="lsBtns"><button class="btn ghost grow sm" id="rs">Restart</button></div>`;
  bindBack(o.back || 'train'); lessonChrome();
  const paint = (last) => board.set({ [sq]: { type, color:'w' } }, { stars, last, labels: stars, marks: last ? { [last.from]:'last', [last.to]:'last' } : {} });
  const board = new Board($('#bw'), { coach: who, faceClear: true, autoSel: true, orient:'w', movable: () => stars.length ? 'w' : null, dests: (s) => pieceDests(type, s), promo:false, onMove: LESSON_MOVE = (f, t) => {
    moves++; const last = { from:f, to:t }; sq = t;
    if (stars.includes(t)){ stars = stars.filter(x => x !== t); SND.good(); } else SND.move();
    if (type === 'p' && t[1] === '8'){ type = 'q'; $('#bub').innerHTML = '<b>Promotion!</b> Your pawn just became a queen.'; }
    $('#cnt').innerHTML = `${left()} · Moves: ${moves} · Par ${L.par}`;
    paint(last);
    if (!stars.length){
      const got = moves <= L.par ? 3 : moves <= L.par + 2 ? 2 : 1;
      const first = !S.lessons[L.id];
      S.lessons[L.id] = Math.max(S.lessons[L.id]||0, got); save(); markActive();
      if (first) addRespect(15, 'lesson');
      confetti();
      $('#bub').innerHTML = `<b>${got === 3 ? 'Perfect. Even I\'m impressed.' : got === 2 ? 'Not bad. Can you do it in fewer moves?' : 'Done. Took you a while though.'}</b><span class="fact">${'★'.repeat(got)}${'☆'.repeat(3-got)}</span>`;
      if (o.next){ const b = document.createElement('button'); b.className = 'btn pink grow'; b.id = 'lsNext'; b.textContent = o.label || 'Next'; b.onclick = o.next; $('#lsBtns').appendChild(b); }
    }
  }});
  paint();
  $('#rs').onclick = () => lessonView(L, o);
}

/* ---------------- Beginner League lessons ----------------
   Each tutor walks you through a few cards with a little board picture, then you try the pieces
   on the board, then a quick quiz. Pass it and the next tutor opens. */
function miniBoard(d){
  const at = {};
  if (d.fen === 'start'){ const back = 'rnbqkbnr'; for (let f = 0; f < 8; f++){ at[FILES[f] + 1] = 'w' + back[f]; at[FILES[f] + 2] = 'wp'; at[FILES[f] + 7] = 'bp'; at[FILES[f] + 8] = 'b' + back[f]; } }
  (d.p || '').split(' ').filter(Boolean).forEach(t => { const ch = t[0]; at[t.slice(1)] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase(); });
  const set = (k) => new Set((d[k] || '').split(' ').filter(Boolean));
  const dots = set('dots'), hl = set('hl'), x = set('x');
  let h = '';
  for (let r = 8; r >= 1; r--) for (let f = 0; f < 8; f++){
    const sq = FILES[f] + r, pc = at[sq], light = (f + r) % 2 === 0;
    h += `<i class="${light ? 'l' : 'd'}${hl.has(sq) ? ' hl' : ''}${x.has(sq) ? ' x' : ''}">${pc ? A.piece(pc[1], pc[0]) : ''}${dots.has(sq) ? '<b class="dt"></b>' : ''}` +
      (d.coords && hl.has(sq) && !pc ? `<em class="nm">${sq}</em>` : '') + `</i>`;
  }
  const rk = [8, 7, 6, 5, 4, 3, 2, 1].map(r => `<span>${r}</span>`).join(''), fl = [...FILES].map(f => `<span>${f}</span>`).join('');
  return `<div class="mbf"><div class="mbr">${rk}</div><div class="mb">${h}</div><span></span><div class="mbfl">${fl}</div></div>`;
}
// the same lesson picture, shown on the real 3D table in the place you picked
let SLIDE_BOARD = null; // lets the test page see the lesson board
function slideBoard3d(el, d, coach){
  const pos = {}, marks = {};
  if (d.fen === 'start'){ const back = 'rnbqkbnr'; for (let f = 0; f < 8; f++){ pos[FILES[f] + 1] = { type: back[f], color: 'w' }; pos[FILES[f] + 2] = { type: 'p', color: 'w' }; pos[FILES[f] + 7] = { type: 'p', color: 'b' }; pos[FILES[f] + 8] = { type: back[f], color: 'b' }; } }
  (d.p || '').split(' ').filter(Boolean).forEach(t => { const ch = t[0]; pos[t.slice(1)] = { type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? 'w' : 'b' }; });
  const each = (k, kind) => (d[k] || '').split(' ').filter(Boolean).forEach(sq => { marks[sq] = kind; });
  each('dots', 'dot'); each('hl', 'goal'); each('x', 'bad');
  const hot = (d.hl || '').split(' ').filter(Boolean);
  const b = new Board(el, { coach, faceClear: true, orient: 'w', movable: () => null, dests: () => [], promo: false, onMove: () => {}, labelHot: hot });
  b.set(pos, { marks, animate: false, labels: d.coords ? 'all' : hot.length ? hot : null });
  SLIDE_BOARD = { pos, marks, is3d: !!(b && b.constructor && b.constructor.name === 'Board3D') };
  return b;
}
/* Find the square: the coach calls out a name, you tap it. Teaches files and ranks for real. */
const FIND_SQ = ['e4', 'a1', 'h8', 'd5', 'c2', 'f7', 'g3', 'b6'];
function squareHunt(o){
  let i = 0, miss = 0;
  const who = o.coach || 'pops', list = FIND_SQ.slice(0, o.n || 6);
  main.innerHTML = backHead(o.title || 'Find the square', o.back || 'train') + LS3 + `<div class="coachbar">${av(who,'talk')}<div class="bubble" id="bub"></div></div><div class="boardwrap" id="bw"></div><p class="center small lscnt" id="cnt"></p><div class="row" id="lsBtns"></div>`;
  bindBack(o.back || 'train'); lessonChrome();
  const ask = (msg) => {
    const t = list[i];
    $('#bub').innerHTML = `<b>${msg || 'Find the square'}</b><span class="fact">Letter first (the file, a to h along the bottom), then the number (the rank, 1 to 8 up the side).</span><span class="tipline"><i>Do this</i>Tap <b style="color:#f5c84c;font-size:19px">${t}</b></span>`;
    $('#cnt').innerHTML = `Square ${i + 1} of ${list.length}`;
  };
  const board = new Board($('#bw'), { coach: who, faceClear: true, orient: 'w', movable: () => null, dests: () => [], promo: false, onMove: () => {}, labelHot: [], onSquare: SQ_TAP = (sq) => {
    if (i >= list.length) return;
    const t = list[i];
    if (sq === t){ SND.good(); i++; board.set({}, { marks: { [sq]: 'good' }, labels: [sq], animate: false });
      if (i < list.length){ const k = i; setTimeout(() => { if (i === k) board.set({}, { animate: false }); }, 650); return ask(pick(['Yes!', 'Right on.', 'That\'s it.', 'Good eye.'])); }
      if (!miss) addRespect(10, 'square names');
      confetti(); $('#bub').innerHTML = `<b>${miss ? 'Done. You know your squares.' : 'Perfect. Every square, first try.'}</b><span class="fact">Now every move I call out, you can find.</span>`;
      $('#cnt').innerHTML = 'All squares found';
      const b = document.createElement('button'); b.className = 'btn pink grow'; b.id = 'lsNext'; b.textContent = o.label || 'Next'; b.onclick = o.next; $('#lsBtns').appendChild(b);
    } else { miss++; SND.bad ? SND.bad() : SND.move(); board.set({}, { marks: { [sq]: 'bad', [t]: 'goal' }, labels: [sq, t], animate: false });
      $('#bub').innerHTML = `<b>That's ${sq}.</b><span class="fact">${sq[0] !== t[0] ? `Wrong file: you want the ${t[0]} column.` : `Right file, wrong rank: go to row ${t[1]}.`} I lit up ${t} for you.</span><span class="tipline"><i>Do this</i>Tap <b style="color:#f5c84c;font-size:19px">${t}</b></span>`; }
  } });
  board.set({}, { animate: false });
  ask();
}
let SQ_TAP = null;
function lessonRung(id){ return isTutor(id) ? tutorView(id) : pregame(id); }

/* ---------------- Beginner course: every step is done with real pieces on the board ----------------
   Step kinds (data.js, coach.lesson.course):
     look  - a picture on the board with one idea, then Next
     stars - move your piece to every star (black pieces stand still; you may take them). safe: red squares are guarded
     tap   - tap the right squares (ans: list, or 'auto' = every square the piece on `from` can move to)
     move  - make one move that does the job (want: check, mate, escape, castle, ep, promo, safe, take, or ok: SAN list); rounds for several
     game  - a mini-game against the coach (goal: eat = take every black pawn before one reaches row 1, race = first pawn to the end wins) */
const CMSG = { good: ['Yes!', 'That\'s it.', 'Nice.', 'Good eye.', 'Clean.'], bad: ['Not that one.', 'Nope, look again.', 'Close. Try again.'] };
function cPos(p){ // 'Ke1 pd5' -> chess.js position with White to move and no rules about kings
  const grid = Array.from({ length: 8 }, () => Array(8).fill(''));
  (p || '').split(' ').filter(Boolean).forEach(t => { const f = FILES.indexOf(t[1]), r = +t[2] - 1; grid[7 - r][f] = t[0]; });
  const rows = grid.map(row => { let s = '', n = 0; for (const x of row){ if (!x){ n++; continue; } if (n){ s += n; n = 0; } s += x; } return s + (n || ''); });
  return rows.join('/');
}
/* a step that explains something acts it out too: the pieces move, squares light up and a short line under the board
   says what you're seeing. It plays over and over while the step is open, and stops the moment you leave it. */
function playDemo(board, st, host, cnt){
  const base = () => ({ pos: cBoard(cChess(st.fen || st.p)), marks: Object.assign({}, st.marks || {}), arrows: st.arrows || [] });
  let k = 0, cur = base(), timer = 0;
  const alive = () => COURSE_ACT && COURSE_ACT.board === board && (COURSE_ACT.step === st || COURSE_ACT.step === st.of) && !board.demoOff && host && host.isConnected;
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(() => { if (!alive()) return; if (document.hidden) return later(fn, 600); fn(); }, ms); };
  const show = (f, last, anim) => { board.set(Object.assign({}, cur.pos), { marks: cur.marks, arrows: cur.arrows, glow: (f && f.gl) || [], labels: (f && f.lb) || st.labels || null, last, animate: anim != null ? anim : !!last }); };
  const frame = (f) => {
    if (f.reset) cur = base();
    if (f.fen || f.p) cur.pos = cBoard(cChess(f.fen || f.p));
    let last = null;
    for (const t of (f.m || '').split(' ').filter(Boolean)){
      let m;
      if ((m = /^x([a-h][1-8])$/.exec(t))){ delete cur.pos[m[1]]; continue; }
      if ((m = /^([a-h][1-8])=([qrbn])$/.exec(t))){ const p = cur.pos[m[1]]; if (p) cur.pos[m[1]] = { type: m[2], color: p.color }; continue; }
      if (!(m = /^([a-h][1-8])-([a-h][1-8])$/.exec(t)) || !cur.pos[m[1]]) continue;
      cur.pos[m[2]] = cur.pos[m[1]]; delete cur.pos[m[1]]; if (!last) last = { from: m[1], to: m[2] };
    }
    cur.marks = f.mk !== undefined ? Object.assign({}, f.mk) : Object.assign({}, st.marks || {});
    cur.arrows = f.ar || [];
    show(f, last);
    if (f.g && board.demo){ const [a, b] = f.g.split('-'); board.demo(a, b); }
    cnt(f.c ? `<span class="dmcap">${esc(f.c)}</span>` : '');
  };
  const step = () => {
    if (k >= st.demo.length){
      // back to the start: pieces slide home, then it plays again
      k = 0; cur = base(); show(null, null, true); cnt('');
      return later(step, 1500);
    }
    const f = st.demo[k++]; frame(f); later(step, f.ms || 1400);
  };
  later(step, 1300);
}
function cChess(fenOrP, turn = 'w'){
  const full = /\//.test(fenOrP || '') ? fenOrP : cPos(fenOrP) + ` ${turn} - - 0 1`;
  return new Chess(full, { skipValidation: true });
}
function cTurn(ch, t){ const f = ch.fen().split(' '); f[1] = t; f[3] = '-'; return new Chess(f.join(' '), { skipValidation: true }); }
function cBoard(ch){ const pos = {}; for (const row of ch.board()) for (const x of row) if (x) pos[x.square] = { type: x.type, color: x.color }; return pos; }
function cDests(ch, sq){ return ch.moves({ square: sq, verbose: true }).map(m => m.to); }
function cGuarded(ch){ const out = []; for (let r = 1; r <= 8; r++) for (const f of FILES){ const sq = f + r; if (ch.isAttacked(sq, 'b') && !(ch.get(sq) && ch.get(sq).color === 'b')) out.push(sq); } return out; }
// fewest moves to collect every star (black stands still, so this is a small search)
function cPar(step){ return cRoute(cChess(step.p), step.stars || [], step.safe, step.mover).d; }
// the shortest way to collect every star from here: how many moves, and the first one.
// A fast search of its own (only White moves, Black stands still and can be taken), so a phone never stalls on it
const SQI = (s) => FILES.indexOf(s[0]) + 8 * (+s[1] - 1), SQN = (i) => FILES[i & 7] + ((i >> 3) + 1);
const CSLIDE = { r: [[1,0],[-1,0],[0,1],[0,-1]], b: [[1,1],[1,-1],[-1,1],[-1,-1]] };
const CSTEP = { n: [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]], k: [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]] };
function cGen(ws, bs, mover){
  const occ = new Set(ws.map(x => x[1])), out = [], on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
  ws.forEach(([t, i], k) => {
    if (mover && !mover.includes(t)) return;
    const f = i & 7, r = i >> 3, add = (ff, rr) => { const j = ff + 8 * rr; if (occ.has(j)) return false; out.push([k, j]); return !bs.has(j); };
    if (t === 'p'){ const j = i + 8; if (r < 7 && !occ.has(j) && !bs.has(j)){ out.push([k, j]); if (r === 1 && !occ.has(j + 8) && !bs.has(j + 8)) out.push([k, j + 8]); }
      for (const df of [-1, 1]) if (on(f + df, r + 1) && bs.has(i + 8 + df)) out.push([k, i + 8 + df]); return; }
    const dirs = t === 'r' ? CSLIDE.r : t === 'b' ? CSLIDE.b : t === 'q' ? CSLIDE.r.concat(CSLIDE.b) : null;
    if (dirs){ for (const [df, dr] of dirs){ let ff = f + df, rr = r + dr; while (on(ff, rr) && add(ff, rr)){ ff += df; rr += dr; } } return; }
    for (const [df, dr] of CSTEP[t] || []) if (on(f + df, r + dr)) add(f + df, r + dr);
  });
  return out;
}
function cRoute(ch0, stars, safe, mover){
  const list = Object.entries(cBoard(ch0));
  if (safe || (list.some(([, x]) => x.color === 'w' && x.type === 'k') && list.some(([, x]) => x.color === 'b'))) return cRouteSlow(ch0, stars, safe, mover);
  const ws0 = list.filter(([, x]) => x.color === 'w').map(([s, x]) => [x.type, SQI(s)]), bs0 = new Set(list.filter(([, x]) => x.color === 'b').map(([s]) => SQI(s)));
  const key = (ws, bs, left) => ws.map(x => x[0] + x[1]).sort().join() + '|' + [...bs].sort((a, b) => a - b).join() + '|' + left.join();
  // every state keeps all the first moves that reach it on a shortest way, so the guide can pick the friendliest one
  let fr = [[ws0, bs0, stars, null]]; const seen = new Set([key(ws0, bs0, stars)]);
  for (let d = 1; d <= 12; d++){
    const nx = new Map(), done = [];
    for (const [ws, bs, left, firsts] of fr) for (const [k, j] of cGen(ws, bs, mover)){
      const to = SQN(j), fs = firsts || [{ from: SQN(ws[k][1]), to }];
      const l2 = left.filter(s => s !== to);
      if (!l2.length){ for (const f of fs) if (!done.some(g => g.from === f.from && g.to === f.to)) done.push(f); continue; }
      const w2 = ws.map((x, n) => n === k ? [x[0] === 'p' && j >= 56 ? 'q' : x[0], j] : x);
      let b2 = bs; if (bs.has(j)){ b2 = new Set(bs); b2.delete(j); }
      const kk = key(w2, b2, l2);
      if (nx.has(kk)){ const st = nx.get(kk)[3]; for (const f of fs) if (!st.some(g => g.from === f.from && g.to === f.to)) st.push(f); continue; }
      if (seen.has(kk)) continue; seen.add(kk); nx.set(kk, [w2, b2, l2, fs.slice()]);
    }
    if (done.length) return { d, first: done[0], firsts: done };
    fr = [...nx.values()]; if (!fr.length) break;
  }
  return { d: 99, first: null, firsts: [] };
}
// the same search with the full rules (kings that can't walk into check, guarded squares)
function cRouteSlow(ch0, stars, safe, mover){
  const key = (ch, left) => ch.fen().split(' ')[0] + '|' + left.join(',');
  let frontier = [[ch0, stars, null]], seen = new Set([key(ch0, stars)]);
  for (let d = 1; d <= 12; d++){
    const next = [];
    for (const [ch, left, first] of frontier) for (const m of ch.moves({ verbose: true })){
      if (mover && !mover.includes(m.piece)) continue;
      if (safe && m.piece !== 'k'){ const t = cChess(ch.fen()); t.move(m); if (t.isAttacked(m.to, 'b')) continue; }
      const t = cChess(ch.fen()); t.move(m.promotion ? { from: m.from, to: m.to, promotion: 'q' } : m);
      const f = first || { from: m.from, to: m.to };
      const l2 = left.filter(s => s !== m.to); if (!l2.length) return { d, first: f };
      const w = cTurn(t, 'w'), k = key(w, l2); if (seen.has(k)) continue; seen.add(k); next.push([w, l2, f]);
    }
    frontier = next; if (!frontier.length) break;
  }
  return { d: 99, first: null };
}
// the next square to show a lost beginner: a move on the shortest way, and of those the one that heads toward a star
// (never a step back when a step forward is just as short)
function cGuide(ch, left, safe, mover, back){
  const base = cRoute(ch, left, safe, mover); if (!base.first || base.d >= 99) return base;
  const near = (sq) => left.includes(sq) ? -1 : Math.min(...left.map(s => Math.max(Math.abs(s.charCodeAt(0) - sq.charCodeAt(0)), Math.abs(+s[1] - +sq[1]))));
  let firsts = base.firsts;
  if (!firsts){ // the full-rules search: try each move
    firsts = [];
    for (const m of ch.moves({ verbose: true })){
      if (mover && !mover.includes(m.piece)) continue;
      const t = cChess(ch.fen()); t.move(m.promotion ? { from: m.from, to: m.to, promotion: 'q' } : m);
      if (safe && m.piece !== 'k' && t.isAttacked(m.to, 'b')) continue;
      const l2 = left.filter(s => s !== m.to), d = l2.length ? 1 + cRouteSlow(cTurn(t, 'w'), l2, safe, mover).d : 1;
      if (d === base.d) firsts.push({ from: m.from, to: m.to });
    }
  }
  // closest to a star first; then never straight back to where the piece just came from; then closest to all the stars
  const all = (sq) => left.reduce((a, s) => a + Math.max(Math.abs(s.charCodeAt(0) - sq.charCodeAt(0)), Math.abs(+s[1] - +sq[1])), 0);
  let best = null; for (const f of firsts){ const sc = near(f.to) + (f.to === back ? .5 : 0) + all(f.to) * .01; if (!best || sc < best.sc) best = { sc, f }; }
  return { d: base.d, first: best ? best.f : base.first };
}

// the coach's side in a mini-game: a short look-ahead with a simple score
function miniScore(ch, goal){
  let s = 0, wp = 0, bp = 0;
  for (const row of ch.board()) for (const x of row){ if (!x) continue; const r = +x.square[1];
    if (x.color === 'b' && x.type === 'p'){ bp++; s += 10 + (7 - r) * (7 - r); if (r === 1) return 5000; }
    if (x.color === 'b' && x.type !== 'p' && x.type !== 'k') return 5000;   // a black pawn became a piece
    if (x.color === 'w' && x.type === 'p'){ wp++; s -= 10 + (r - 2) * (r - 2); if (r === 8) return -5000; }
    if (x.color === 'w' && x.type !== 'p' && goal === 'race' && x.type !== 'k') return -5000; }
  if (goal === 'eat' && !bp) return -5000;
  return s;
}
function miniSearch(ch, depth, goal, a, b){
  const sc = miniScore(ch, goal);
  if (depth === 0 || Math.abs(sc) >= 5000) return sc - (Math.sign(sc) * (Math.abs(sc) >= 5000 ? (9 - depth) : 0));
  let ms = ch.moves({ verbose: true });
  const black = ch.turn() === 'b';
  if (!ms.length){ const p = cTurn(ch, black ? 'w' : 'b'); if (!p.moves().length) return sc; return miniSearch(p, depth - 1, goal, a, b); }
  ms.sort((x, y) => (y.captured ? 1 : 0) - (x.captured ? 1 : 0));
  let best = black ? -1e9 : 1e9;
  for (const m of ms){ const t = cChess(ch.fen()); t.move(m.promotion ? { from: m.from, to: m.to, promotion: 'q' } : m);
    const v = miniSearch(t, depth - 1, goal, a, b);
    if (black){ if (v > best) best = v; if (best > a) a = best; } else { if (v < best) best = v; if (best < b) b = best; }
    if (a >= b) break; }
  return best;
}
function miniMove(ch, goal, depth = 3, slack = 6){
  const ms = ch.moves({ verbose: true }); if (!ms.length) return null;
  const scored = ms.map(m => { const t = cChess(ch.fen()); t.move(m.promotion ? { from: m.from, to: m.to, promotion: 'q' } : m); return { m, v: miniSearch(t, depth - 1, goal, -1e9, 1e9) }; });
  const top = Math.max(...scored.map(x => x.v));
  const ok = scored.filter(x => x.v >= top - (top >= 5000 ? 0 : slack));
  return ok[Math.floor(Math.random() * ok.length)].m;
}
// a gentler opponent for the first mini-games: a pawn step that can't be taken right away, picked at random
function miniEasy(ch){
  const ms = ch.moves({ verbose: true }); if (!ms.length) return null;
  const safe = ms.filter(x => { const u = cChess(ch.fen()); u.move(x.promotion ? { from: x.from, to: x.to, promotion: 'q' } : x); return !cTurn(u, ch.turn() === 'b' ? 'w' : 'b').moves({ verbose: true }).some(y => y.to === x.to); });
  const pool = safe.length ? safe : ms; return pool[Math.floor(Math.random() * pool.length)];
}
let COURSE_ACT = null; // lets the test page play the course: COURSE_ACT.move(from, to, promo) / .tap(sq) / .next()
function cRec(id){ S.course = S.course || {}; return S.course[id] || (S.course[id] = { at: 0, st: {} }); }
function sRec(id){ S.school = S.school || {}; return S.school[id] || (S.school[id] = { at: 0, st: {}, pts: {} }); }
let LAST_STEP_FEN = null;
function courseView(id, at, sc){
  const cid = sc ? sc.coach : id, c = COACH[cid], C = sc ? sc.steps : (c.lesson && c.lesson.course) || c.warmup, rec = sc ? sRec(sc.id) : cRec(id), title = sc ? `Lesson ${sc.n}: ${sc.t}` : c.boss ? `${c.name}: warm-up` : `Lesson ${c.rung}: ${c.name}`;
  const home = sc ? (sc.via ? 'tutor' : 'school') : 'coaches';
  document.body.classList.remove('intro', 'leaving');
  let i = Math.max(0, Math.min(C.length - 1, at != null ? at : rec.at || 0));
  const checks = C.filter(s => s.check).length;
  const go = (k) => { if (k >= C.length) return sc ? schoolDone(sc) : courseDone(id); i = k; rec.at = k; save(); show(); };
  const show = () => {
    const st = C[i], n = C.filter((s, k) => k <= i && s.check).length;
    const prevFen = LAST_STEP_FEN; LAST_STEP_FEN = null;
    // the bar tracks what the label counts: the steps while you learn, then the quiz, and it moves with every part
    const progAt = (f) => { const ph = sc ? C.filter(s => !!s.check === !!st.check) : C, k = ph.indexOf(st); return Math.round(100 * Math.min(1, (k + f) / Math.max(1, ph.length))); };
    const prog = (f) => { const b = $('#main .cprog i'); if (b) b.style.width = progAt(f) + '%'; };
    const tag = st.check ? `${sc ? 'Quiz' : 'Checkup'} ${n} of ${checks}` : st.k === 'game' ? 'Mini-game' : sc ? `Step ${C.filter((s, k) => k <= i && !s.check).length} of ${C.length - checks}` : `Step ${i + 1} of ${C.length}`;
    main.innerHTML = backHead(title, home) + LS3 + `<div class="coachbar">${av(cid, 'talk')}<div class="bubble" id="bub"></div></div><div class="boardwrap" id="bw"></div>
      <div class="cprog"><i style="width:${progAt(0)}%"></i></div><p class="center small lscnt" id="cnt"></p><div class="row" id="lsBtns"></div>${!sc && !c.boss && coachRec(id).w ? `<button class="btn ghost full sm" id="skipPlay">Skip to a real game with ${esc(shortName(c))}</button>` : ''}`;
    bindBack(home);
    if ($('#skipPlay')) $('#skipPlay').onclick = () => { ARRIVE = true; coachGame(id, 'w', { practice: true }); };
    lessonChrome();
    // the coach talks to you across the table: a speech bubble that pops up from them, mouth moving, one thing at a time
    let todoNow = '';
    const say = (head, fact, todo) => { const b = $('#bub'); if (!b) return; todoNow = todo || ''; b.innerHTML = `<b>${head}</b>${fact ? `<span class="fact">${fact}</span>` : ''}${todo ? `<span class="tipline"><i>Do this</i>${todo}</span>` : ''}`;
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); const bd = COURSE_ACT && COURSE_ACT.board; bd && bd.mood && bd.mood('talk', 1600); };
    const cnt = (extra) => { $('#cnt').innerHTML = `<span class="ctag">${tag}</span>${extra ? ' · ' + extra : ''}`; };
    const btns = (html) => { $('#lsBtns').innerHTML = html; };
    let usedHint = false; // full points without the Hint, half with it
    const hintBtn = (fn) => { const b = document.createElement('button'); b.className = 'btn ghost sm'; b.id = 'lsHint'; b.textContent = 'Hint'; b.onclick = () => { SND.tap && SND.tap(); const first = !usedHint; usedHint = true; fn(); if (first && sc && !(rec.pts && rec.pts[i]) && $('#bub')) $('#bub').insertAdjacentHTML('beforeend', '<span class="fact">Using the hint halves the points for this one.</span>'); }; $('#lsBtns').appendChild(b); };
    const nextBtn = (label) => { const b = document.createElement('button'); b.className = 'btn pink grow'; b.id = 'lsNext'; b.textContent = label || (i < C.length - 1 ? 'Next' : 'Finish'); b.onclick = () => { SND.tap && SND.tap(); go(i + 1); }; $('#lsBtns').appendChild(b); };
    const restart = () => { const b = document.createElement('button'); b.className = 'btn ghost sm'; b.id = 'lsRe'; b.textContent = 'Start over'; b.onclick = () => show(); $('#lsBtns').prepend(b); };
    const score = (got) => { rec.st[i] = Math.max(rec.st[i] || 0, got); save(); };
    const award = (want, key, why) => { if (!sc) return 0; rec.pts = rec.pts || {}; const d = want - (rec.pts[key] || 0); if (d <= 0) return 0; rec.pts[key] = want; save(); addRespect(d, why); return d; };
    const won = (got, why) => { score(got); const tbl = st.check ? [0, 2, 3, 5] : [0, 1, 2, 3], full = tbl[3];
      const pts = award(usedHint ? Math.min(tbl[got], Math.ceil(full / 2)) : tbl[got], i, (st.check ? 'quiz answer' : 'step learned') + (usedHint ? ', half with the hint' : got === 3 ? ', no hint' : '')); confetti(); SND.good(); say(got === 3 ? pick(['Perfect.', 'Flawless.', 'Three stars.']) : got === 2 ? 'Done. Two stars.' : 'Done.', why || '', ''); cnt(`<b class="cst">${'★'.repeat(got)}${'☆'.repeat(3 - got)}</b>${pts ? ` <b class="ptsup">+${pts} pts</b>${usedHint ? ' · half, you used the hint' : got === 3 ? ' · no hint, full points' : ''}` : ''}`); btns(''); restart(); nextBtn();
      const me = st; setTimeout(() => { if (COURSE_ACT && COURSE_ACT.step === me && COURSE_ACT.i === i && $('#lsNext') && !document.hidden) $('#lsNext').click(); }, 2200); };
    speak(c, st.t + '. ' + (st.s || ''));
    COURSE_ACT = { step: st, i, next: () => $('#lsNext') && $('#lsNext').click() };
    // a tap that does nothing still gets an answer, so the board never feels stuck
    const onMiss = (sq, sel, why) => { const b = COURSE_ACT.board, p = sel && b && b.pos[sel]; if (!sq || !b || !b.o.movable()) return;
      COURSE_ACT.missed = true;
      if (why === 'stuck' && b.pos[sq]) return say(`Your ${E.NAMES[b.pos[sq].type]} stays put.`, '', todoNow || (p ? `Move your ${E.NAMES[p.type]}.` : ''));
      if (p) return say(`The ${E.NAMES[p.type]} can't go to ${sq}.`, '', todoNow || 'Tap a green dot.');
      // when the step has one right move, name that one piece and where it stands, and light only it
      const w = COURSE_ACT.want; if (w && b.pos[w]){ const n = E.NAMES[b.pos[w].type]; if (COURSE_ACT.glowMine) COURSE_ACT.glowMine([w]); else if (board3d() && !b.impl) b.glow = [w]; return say(`First, tap your ${n} on ${w}.`, '', todoNow || 'Then tap a green dot.'); }
      const side = b.o.movable(), mine = Object.keys(b.pos).filter(q => b.pos[q].color === side && b.o.dests(q).length);
      const names = [...new Set(mine.map(q => E.NAMES[b.pos[q].type]))];
      const list = names.length === 1 && mine.length > 1 ? `one of your ${names[0]}s` : 'your ' + (names.length > 1 ? names.slice(0, -1).join(', ') + ' or ' + names[names.length - 1] : names[0] || 'piece');
      const shown = COURSE_ACT.glowMine ? COURSE_ACT.glowMine(mine) : board3d() && !b.impl ? (b.glow = mine, true) : false;
      say(`First, tap ${list}.`, '', todoNow || 'Then tap a green dot.'); };
    const mk = (o) => (COURSE_ACT.board = new Board($('#bw'), Object.assign({ coach: cid, faceClear: true, autoSel: true, orient: 'w', promo: true, movable: () => null, dests: () => [], onMove: () => {}, onMiss, labelHot: [] }, o)));
    const glowOf = (ch, list) => Array.isArray(st.glow) ? st.glow : st.glow ? (list || Object.keys(cBoard(ch)).filter(s => ch.get(s).color === 'w')) : [];
    const lit = (m, g) => { g.forEach(s => { if (!m[s]) m[s] = 'goal'; }); return m; };

    if (st.k === 'look'){
      say(esc(st.t), esc(st.s), '');
      if (board3d()) slideBoard3d($('#bw'), st.d || {}, id); else $('#bw').outerHTML = `<div class="boardwrap fl slide" id="bw">${miniBoard(st.d || {})}</div>`;
      cnt(''); nextBtn('Got it'); return;
    }

    if (st.k === 'show'){
      say(esc(st.t), esc(st.s), '');
      const board = mk({}); board.set(cBoard(cChess(st.fen || st.p)), { marks: Object.assign({}, st.marks || {}), arrows: st.arrows || [], labels: st.labels || null, animate: false });
      cnt(''); nextBtn('Got it'); const b = $('#lsNext'), go1 = b.onclick; b.onclick = () => { award(1, i, 'step learned'); go1(); };
      if (st.demo) playDemo(board, st, $('#bw'), cnt);
      return;
    }

    if (st.k === 'stars'){
      // show, then do: one star at a time, always on a square the piece can reach with this move. A see-through copy
      // of the piece slides there first, an arrow stays on the board, and the note names the square in one line.
      let ch = cChess(st.p), left = [...st.stars], moves = 0, prev = null, nxt = null, need = 0; const start = cRoute(ch, left, st.safe, st.mover), par = st.par || start.d;
      const guard = st.safe ? cGuarded(ch) : [];
      const can = (s) => { const x = ch.get(s); return !st.mover || (x && st.mover.includes(x.type)); };
      const marks = (last) => { const m = {}; guard.forEach(s => { if (!(ch.get(s) && ch.get(s).color === 'w')) m[s] = 'bad'; }); if (last){ m[last.from] = 'last'; m[last.to] = 'last'; } return m; };
      const plan = () => { const r = left.length ? cGuide(ch, left, st.safe, st.mover, prev) : { d: 0, first: null }; nxt = r.first; need = r.d < 99 ? r.d : 0; };
      const act = () => { if (!nxt) return ''; const x = ch.get(nxt.from), y = ch.get(nxt.to); if (!x) return '';
        return y && y.color === 'b' ? `Take the ${E.NAMES[y.type]} on ${nxt.to}.` : `${{ p: 'Push', n: 'Jump', k: 'Step' }[x.type] || 'Slide'} your ${E.NAMES[x.type]} to ${nxt.to}.`; };
      const enemyOn = (q) => ch.get(q) && ch.get(q).color === 'b';
      const paint = (last) => { const m = marks(last); if (nxt) m[nxt.to] = 'goal';
        board.set(cBoard(ch), { stars: nxt && !enemyOn(nxt.to) ? [nxt.to] : [], labels: nxt ? [nxt.to] : [], marks: m, glow: nxt ? [nxt.from] : [], last, animate: !!last, arrows: nxt ? [{ from: nxt.from, to: nxt.to, kind: 'hint' }] : [] }); };
      const show = () => { const want = nxt; if (want && board.demo) setTimeout(() => { if (COURSE_ACT && COURSE_ACT.board === board && nxt === want) board.demo(want.from, want.to); }, 450); };
      const status = () => cnt(left.length ? `Move ${moves + 1} of ${moves + need}` : `Moves ${moves}`);
      const board = mk({ movable: () => left.length ? 'w' : null, dests: (s) => can(s) ? cDests(ch, s) : [], onMove: (f, t, pr) => {
        const m = ch.moves({ square: f, verbose: true }).find(x => x.to === t); if (!m || !can(f)) return paint();
        if (st.safe && m.piece !== 'k'){ const tst = cChess(ch.fen()); tst.move({ from: f, to: t, promotion: pr || 'q' }); if (tst.isAttacked(t, 'b')){ SND.bad ? SND.bad() : SND.move(); say(`Black can take you on ${t}.`, '', act()); show(); return paint(); } }
        const onPath = nxt && nxt.from === f && nxt.to === t;
        ch.move({ from: f, to: t, promotion: pr || 'q' }); ch = cTurn(ch, 'w'); moves++; prev = f;
        const hit = left.includes(t) || !!m.captured; left = left.filter(s => s !== t);
        hit ? SND.good() : SND.move();
        const was = need; plan(); const closer = onPath || hit || need < was;
        if (left.length) say(closer ? (m.captured && st.taunt ? esc(pick(st.taunt)) : pick(['Good.', 'Nice.', 'Yes!', "That's it."])) : 'Not that way.', '', act());
        status(); paint({ from: f, to: t }); show();
        if (!left.length){ const got = moves <= par ? 3 : moves <= par + 2 ? 2 : 1; won(got, got < 3 ? `${moves} moves. ${par} is perfect.` : esc(st.why || '')); }
      } });
      COURSE_ACT.move = (f, t, pr) => board.o.onMove(f, t, pr);
      plan(); say(esc(st.t), '', act()); status(); paint(); show(); restart(); return;
    }

    if (st.k === 'tap'){
      const ch = cChess(st.fen || st.p);
      const ans = st.ans === 'auto' ? cDests(ch, st.from) : st.ans;
      const found = new Set(), marks = {}; let miss = 0, hinted = false;
      // one lit square reads "the lit square", more read "the 3 lit squares"
      const litWord = () => { const rem = ans.filter(s => !found.has(s)), n = rem.length; return n === 1 ? `Tap the lit square, ${rem[0]}.` : `Tap the ${n} lit squares.`; };
      if (st.from) marks[st.from] = 'goal';
      const board = mk({ tapPieces: ans.every(s => ch.get(s)), squareOk: (sq) => ans.includes(sq) && !found.has(sq), onSquare: (sq) => {
        if (found.size >= ans.length || sq === st.from) return;
        if (ans.includes(sq)){ if (found.has(sq)) return; found.add(sq); marks[sq] = 'good'; SND.good(); }
        else { miss++; if (miss >= (st.check ? 2 : 1)) hinted = true; marks[sq] = 'bad'; SND.bad ? SND.bad() : SND.move(); say(esc(pick(CMSG.bad)), esc(st.no || st.s), hinted ? litWord() : esc(st.do)); setTimeout(() => { if (marks[sq] === 'bad'){ delete marks[sq]; paint(); } }, 700); }
        paint(); cnt(ans.length > 1 ? `Found ${found.size} of ${ans.length}` : '');
        if (found.size >= ans.length) won(miss === 0 ? 3 : miss <= 2 ? 2 : 1, esc(st.why || ''));
      } });
      const paint = () => { const rem = ans.filter(s => !found.has(s)), g = hinted ? rem : []; board.set(cBoard(ch), { marks: lit(Object.assign({}, marks), g), glow: g, animate: false }); };
      COURSE_ACT.tap = (sq) => board.o.onSquare(sq);
      hintBtn(() => { miss = Math.max(miss, 1); hinted = true; paint(); say('Here\'s a hint.', '', litWord()); });
      say(esc(st.t), esc(st.s), esc(st.do)); cnt(ans.length > 1 ? `Found 0 of ${ans.length}` : ''); paint(); return;
    }

    if (st.k === 'move'){
      const rounds = st.rounds || [st]; let r = 0, miss = 0, ch, hintA = null;
      const R = () => Object.assign({}, st, rounds[r]);
      const load = () => { ch = new Chess(R().fen, { skipValidation: true }); hintA = null; prog(r / rounds.length); COURSE_ACT.want = (() => { try { const fr = new Set(ch.moves({ verbose: true }).filter(x => { const af = new Chess(ch.fen(), { skipValidation: true }); af.move({ from: x.from, to: x.to, promotion: x.promotion }); return judge(x, af) === ''; }).map(x => x.from)); return fr.size === 1 ? [...fr][0] : null; } catch(e){ return null; } })(); const bm = rounds[r].bm; paint(bm ? { from: bm.slice(0, 2), to: bm.slice(2, 4), bm: true } : undefined); say(esc(R().t || st.t), esc(R().s || st.s), esc(R().do || st.do)); cnt(''); };
      const paint = (last) => { const g = last && !last.bm ? [] : (miss || usedHint) ? glowOf(ch, []) : []; const m = lit({}, g); if (ch.inCheck()){ for (const row of ch.board()) for (const x of row) if (x && x.type === 'k' && x.color === ch.turn()) m[x.square] = 'bad'; } if (last){ m[last.from] = 'last'; m[last.to] = 'last'; } if (hintA) m[hintA.to] = 'goal'; board.set(cBoard(ch), { marks: m, glow: g, last, animate: !!last && !last.bm, labels: R().labels || null, arrows: hintA ? [hintA] : [] }); };
      const rightOne = () => ch.moves({ verbose: true }).find(m => { if (m.promotion && m.promotion !== 'q') return false; const a = new Chess(ch.fen(), { skipValidation: true }); a.move({ from: m.from, to: m.to, promotion: m.promotion ? 'q' : undefined }); return !judge(m, a); });
      const showHint = () => { const m = rightOne(); if (!m) return paint(); hintA = { from: m.from, to: m.to, kind: 'hint' }; paint(); say('Here\'s a hint.', '', `Follow the arrow: move the ${E.NAMES[m.piece]} to ${m.to}.`); };
      const judge = (m, after) => { const q = R(), w = q.want;
        if (q.from && m.from !== q.from) return q.fromMsg || 'Move the piece that\'s in danger.';
        if (q.ok) return q.ok.includes(m.san) ? '' : (q.no || 'That\'s legal, but it isn\'t the move.');
        if (w === 'mate') return after.isCheckmate() ? '' : after.isStalemate() ? 'Stalemate! The king can\'t move but isn\'t in check. That\'s only a draw. Find the checkmate.' : after.inCheck() ? 'Check, but the king can still get away. Find the mate.' : 'Not checkmate. Look for a check he can\'t escape.';
        if (w === 'check') return after.inCheck() ? '' : 'That doesn\'t attack the king. Find a check.';
        if (w === 'castle') return /[kq]/.test(m.flags) ? '' : 'Move the king two squares toward the rook. The rook hops over.';
        if (w === 'ep') return m.flags.includes('e') ? '' : 'Take the pawn that just jumped, by moving to the square behind it.';
        if (w === 'promo') return m.promotion ? '' : 'Push the pawn all the way to the last row.';
        if (w === 'take') return m.captured === q.take ? '' : m.captured ? `You took a ${E.NAMES[m.captured]}. There's a bigger prize.` : 'Take a piece. The biggest one you can.';
        if (w === 'safe') return after.isAttacked(m.to, 'b') ? `On ${m.to} a black piece can take it. Find a square no one guards.` : '';
        if (w === 'escape'){ const way = q.way; if (way === 'move' && m.piece !== 'k') return 'Get out by moving the king.'; if (way === 'block' && (m.piece === 'k' || m.captured)) return 'Put a piece in the way of the check.'; if (way === 'capture' && !m.captured) return 'Take the piece that gives check.'; return ''; }
        return '';
      };
      let leading = false;
      const board = mk({ movable: () => leading ? null : ch.turn(), dests: (s) => cDests(ch, s), onMove: (f, t, pr) => {
        if (leading) return;
        const m = ch.moves({ square: f, verbose: true }).find(x => x.to === t && (!x.promotion || x.promotion === (pr || 'q'))) || ch.moves({ square: f, verbose: true }).find(x => x.to === t);
        if (!m){ SND.bad ? SND.bad() : SND.move(); if (ch.inCheck()) say('You\'re in check.', 'That move leaves your king attacked. Get him safe first.', esc(R().do || st.do)); return paint(); }
        const after = new Chess(ch.fen(), { skipValidation: true }); after.move({ from: f, to: t, promotion: m.promotion ? (pr || 'q') : undefined });
        const why = judge(m, after);
        if (why){ miss++; SND.bad ? SND.bad() : SND.move(); board.set(cBoard(after), { marks: { [f]: 'last', [t]: 'bad' }, animate: true, last: { from: f, to: t } }); say(esc(pick(CMSG.bad)), esc(why), esc(R().do || st.do)); const bd = board; setTimeout(() => { if (COURSE_ACT.board !== bd) return; if (miss >= 2 && !hintA) showHint(); else paint(); }, 1300); return; }
        hintA = null; ch = after; LAST_STEP_FEN = after.fen().split(' ')[0]; paint({ from: f, to: t }); SND.good();
        if (r < rounds.length - 1){ const p = award(usedHint ? 1 : 2, i + '.' + r, usedHint ? 'good move, half with the hint' : 'good move'); say(esc(pick(CMSG.good)), esc(R().why || ''), p ? `+${p} pts` : ''); setTimeout(() => { r++; load(); }, 1200); return; }
        won(miss === 0 ? 3 : miss <= 2 ? 2 : 1, esc(R().why || st.why || ''));
      } });
      COURSE_ACT.move = (f, t, pr) => board.o.onMove(f, t, pr);
      hintBtn(() => { if (leading) return; miss = Math.max(miss, 1); showHint(); });
      // a step that starts later in a game gets there in front of you: the coach plays the moves one at a time and says each one,
      // starting from where your last move left the board when that's on the way
      if (st.lead && !st.rounds && !self.CB_FASTLEAD){
        const from = st.leadFrom || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', seq = [], t = new Chess(from);
        for (const x of st.lead) seq.push(t.move(x));
        const walk = new Chess(from); let k = 0;
        for (let j = 0; j <= seq.length; j++){ if (prevFen && walk.fen().split(' ')[0] === prevFen) k = j; if (j < seq.length) walk.move(seq[j].san); }
        const cur = new Chess(from); for (let j = 0; j < k; j++) cur.move(seq[j].san);
        leading = true; ch = cur; board.set(cBoard(cur), { animate: false });
        say(k ? 'Let\'s keep going.' : 'New game.', k ? 'I\'ll play the next moves for both of us. Watch.' : 'I\'ll play the first moves for both of us. Watch.', '');
        let j = k, bd = board;
        const step = () => {
          if (COURSE_ACT.board !== bd) return;
          if (j >= seq.length){ setTimeout(() => { if (COURSE_ACT.board !== bd) return; leading = false; load(); }, 900); return; }
          const m = cur.move(seq[j++].san); SND.move && SND.move();
          board.set(cBoard(cur), { marks: { [m.from]: 'last', [m.to]: 'last' }, last: { from: m.from, to: m.to }, animate: true });
          say('Watch.', m.color === 'w' ? `I moved your ${E.NAMES[m.piece]} to ${m.to}.` : `My ${E.NAMES[m.piece]} goes to ${m.to}.`, '');
          setTimeout(step, 1300);
        };
        setTimeout(step, 1100); return;
      }
      load(); return;
    }

    if (st.k === 'game'){
      // a mini-game opens with its goal: the red row is where their pawns must not arrive, and a short demo plays it out.
      // Then Start. During play a pawn close to the red row gets an arrow and a warning, and Hint shows a good move.
      let ch = cChess(st.p), over = false, n = 0, started = false, warnA = null, hintA = null, waiting = false, slowP = false;
      const explain = explainOn(null, true);
      const eat = st.goal === 'eat', seen = (self.CB_GSEEN = self.CB_GSEEN || {});
      const pawns = (c) => { const o = []; for (const row of ch.board()) for (const x of row) if (x && x.type === 'p' && x.color === c) o.push(x.square); return o; };
      const lane = () => { const m = {}; for (const f of FILES){ m[f + '1'] = 'bad'; if (!eat) m[f + '8'] = 'goal'; } return m; };
      const status = () => { cnt(eat ? `Pawns left: <b>${pawns('b').length}</b> · Moves ${n}` : `Moves ${n}`); };
      const end = (win, why) => { over = true; warnA = hintA = null; status(); if (win){ won(3, why); } else { SND.bad ? SND.bad() : SND.move(); say(esc(pick(c.win || ['Got you.'])), esc(why), ''); btns(''); const b = document.createElement('button'); b.className = 'btn pink grow'; b.id = 'lsAgain'; b.textContent = 'Rematch'; b.onclick = () => show(); $('#lsBtns').appendChild(b); } };
      const check = () => {
        const sc = miniScore(ch, st.goal);
        if (sc <= -5000) return end(true, esc(st.why || 'You beat the coach at their own game.')), true;
        if (sc >= 5000) return end(false, eat ? 'A pawn reached the red row and became a queen. Stop the closest one first.' : 'Their pawn reached the red row first.'), true;
        return false; };
      // your pieces light up until your first move, and again whenever a tap misses, so it's clear what to touch
      const mine = () => Object.keys(cBoard(ch)).filter(q => ch.get(q).color === 'w' && cDests(ch, q).length);
      const paint = (last, g) => { const m = lane(); if (last){ m[last.from] = 'last'; m[last.to] = 'last'; } if (hintA) m[hintA.to] = 'goal';
        board.set(cBoard(ch), { last, marks: m, animate: !!last, slow: slowP, arrows: [warnA, hintA].filter(Boolean), glow: g || (n === 0 && started && !over ? mine() : []) }); slowP = false; };
      const runner = () => { let best = null; for (const s of pawns('b')) if (+s[1] <= 3 && (!best || +s[1] < +best[1])) best = s; return best; };
      const bestW = () => { let best = 1e9, bm = null; for (const x of ch.moves({ verbose: true })){ const t = cChess(ch.fen()); t.move(x.promotion ? { from: x.from, to: x.to, promotion: 'q' } : x); const v = miniSearch(t, 3, st.goal, -1e9, 1e9); if (v < best){ best = v; bm = x; } } return bm; };
      const black = () => {
        if (over) return; let t = ch; if (t.turn() !== 'b') t = cTurn(t, 'b');
        const m = st.mild != null && Math.random() >= st.mild ? miniEasy(t) : miniMove(t, st.goal, st.depth || 3, st.slack == null ? 6 : st.slack);
        if (!m){ ch = cTurn(t, 'w'); if (!ch.moves().length){ end(false, 'Nobody can move. Call it a draw and try again.'); } return; }
        const before = new Chess(t.fen(), { skipValidation: true });
        const mv = t.move(m.promotion ? { from: m.from, to: m.to, promotion: 'q' } : m); ch = cTurn(t, 'w');
        if (check()) return paint({ from: m.from, to: m.to }), SND.move();
        const rn = runner(); warnA = rn ? { from: rn, to: rn[0] + '1', kind: 'bad' } : null;
        slowP = explain; paint({ from: m.from, to: m.to }); SND.move();
        const todo = rn ? (eat ? 'Take it, or stand right in front of it.' : 'Take it if you can, or win the race.') : '';
        if (explain && mv){
          // the coach says what they just did and why, and your turn starts when you tap
          const w = whyMove(before, mv, ch); let why = w.why;
          if (rn){ const k = +rn[1] - 1; why = `My ${rn[0]}-pawn is ${k} step${k > 1 ? 's' : ''} from the red row.`; }
          else if (mv.piece === 'p' && !mv.captured){ const k = +mv.to[1] - 1; why = `It's ${k} step${k > 1 ? 's' : ''} from the red row.`; }
          say(esc(w.head), esc(why), esc(todo));
          if (ch.moves().length) holdTurn();
        } else if (rn){ const k = +rn[1] - 1; say(`Watch the ${rn[0]}-pawn!`, `It's ${k} step${k > 1 ? 's' : ''} from the red row.`, todo); }
        if (!ch.moves().length){ ch = cTurn(ch, 'b'); setTimeout(black, 500); }
      };
      // one button stands in for Hint and Start over until you've read the line
      const goOn = () => { if (!waiting) return; waiting = false; const b = $('#lsWhy'); if (b) b.remove(); $('#lsBtns') && $('#lsBtns').classList.remove('why'); paint(); };
      const holdTurn = () => { waiting = true; const host = $('#lsBtns'); if (!host) return; host.classList.add('why'); const b = document.createElement('button'); b.className = 'btn pink grow'; b.id = 'lsWhy'; b.textContent = 'Got it, my move'; b.onclick = () => { SND.tap && SND.tap(); goOn(); }; host.appendChild(b); };
      const board = mk({ movable: () => started && !over && !waiting && ch.turn() === 'w' ? 'w' : null, dests: (s) => cDests(ch, s), onMove: (f, t, pr) => {
        if (waiting) goOn();
        const m = ch.moves({ square: f, verbose: true }).find(x => x.to === t); if (!m || over || !started) return paint();
        const warned = !!warnA || !!hintA; hintA = warnA = null;
        ch.move({ from: f, to: t, promotion: m.promotion ? (pr || 'q') : undefined }); n++; paint({ from: f, to: t }); m.captured ? SND.good() : SND.move(); status();
        if (COURSE_ACT.missed || warned){ COURSE_ACT.missed = false; say(esc(st.t), esc(st.s), esc(st.do)); }
        if (check()) return;
        ch = cTurn(ch, 'b'); setTimeout(black, explain ? 650 : 450);
      } });
      const begin = () => { if (started) return; started = true; seen[st.t] = 1; board.demoOff = true; btns(''); restart();
        hintBtn(() => { if (over || ch.turn() !== 'w') return; const m = bestW(); if (!m) return; hintA = { from: m.from, to: m.to, kind: 'hint' }; paint(); say('Here\'s a hint.', '', `Move your ${E.NAMES[m.piece]} to ${m.to}.`); });
        say(esc(st.t), esc(st.s), esc(st.do)); status(); paint(); };
      // the demo: their pawns walk to the red row, one becomes a queen, then one of your pieces takes a pawn
      const demoOf = () => { const c0 = cChess(st.p), bp = pawns('b'), lm = lane(), F = [];
        F.push({ mk: lm, ar: bp.map(q => ({ from: q, to: q[0] + '1', kind: 'bad' })), c: 'Their pawns walk down to the red row.', ms: 2000 });
        const rq = bp[bp.length - 1];
        if (rq){ const mid = rq[0] + Math.max(2, +rq[1] - 2), to = rq[0] + '1';
          F.push({ m: `${rq}-${mid}`, mk: lm, ar: [{ from: mid, to, kind: 'bad' }], c: 'One step each turn, straight down.', ms: 1700 });
          F.push({ m: `${mid}-${to} ${to}=q`, mk: Object.assign({}, lm, { [to]: 'danger' }), c: 'If one gets there, it becomes a queen. You lose.', ms: 2100 }); }
        let path = null; const ws = c0.moves({ verbose: true }); path = ws.filter(x => x.captured).slice(0, 1);
        if (!path.length) for (const a of ws){ if (a.piece === 'p') continue; const t = cChess(c0.fen()); t.move(a); const b2 = cTurn(t, 'w').moves({ verbose: true }).find(x => x.captured && x.from === a.to); if (b2){ path = [a, b2]; break; } }
        if (path.length){ F.push({ reset: true, m: path.length > 1 ? `${path[0].from}-${path[0].to}` : '', mk: lm, ar: [{ from: path[path.length - 1].from, to: path[path.length - 1].to, kind: 'best' }], c: 'Your pieces hunt them.', ms: 1700 });
          const z = path[path.length - 1]; F.push({ m: `x${z.to} ${z.from}-${z.to}`, mk: Object.assign({}, lm, { [z.to]: 'good' }), c: 'Land on a pawn to take it.', ms: 1900 }); }
        if (!eat){ const wp = pawns('w')[0]; if (wp) F.push({ reset: true, m: `${wp}-${wp[0]}4`, mk: lm, ar: [{ from: wp[0] + '4', to: wp[0] + '8', kind: 'you' }], c: 'Yours walk up. First to the far row wins.', ms: 2000 }); }
        return { p: st.p, marks: lm, demo: F, of: st }; };
      COURSE_ACT.move = (f, t, pr) => { begin(); board.o.onMove(f, t, pr); };
      COURSE_ACT.start = begin; COURSE_ACT.goOn = goOn; COURSE_ACT.waiting = () => waiting;
      COURSE_ACT.ch = () => ch;
      COURSE_ACT.glowMine = (g) => { if (over || !started || ch.turn() !== 'w') return false; paint(undefined, g); return true; };
      if (seen[st.t]) return begin();
      say(esc(st.t), esc(st.goalLine || (eat ? 'Stop every black pawn. If one reaches the red row, you lose.' : 'Get a pawn to the yellow row first. If theirs reaches the red row, you lose.')), '');
      board.set(cBoard(ch), { marks: lane(), arrows: pawns('b').map(q => ({ from: q, to: q[0] + '1', kind: 'bad' })), animate: false });
      cnt(eat ? `Pawns to stop: <b>${pawns('b').length}</b>` : 'Race to the far row');
      btns(''); const sb = document.createElement('button'); sb.className = 'btn pink grow'; sb.id = 'lsStart'; sb.textContent = 'Start'; sb.onclick = () => { SND.tap && SND.tap(); begin(); }; $('#lsBtns').appendChild(sb);
      playDemo(board, demoOf(), $('#bw'), cnt);
      return;
    }
  };
  show();
}
function schoolLesson(n, at){ const sc = D.SCHOOL[n - 1]; if (sc) courseView(sc.id, at, sc); }
function schoolNext(){ const S2 = S.school || {}, from = planFrom(), open = (l) => !(S2[l.id] && S2[l.id].done);
  return D.SCHOOL.find(l => S2[l.id] && !S2[l.id].done && S2[l.id].at) || D.SCHOOL.find((l, i) => i >= from && open(l)) || D.SCHOOL.find(open) || null; }
/* The study plan follows the level you picked: never played starts at lesson 1, knowing the moves starts at check, anyone stronger at the next steps.
   The lessons before your start stay open as an optional refresher. */
const PLAN_FROM = { new: 0, moves: 9, casual: 15, club: 15, pro: 15, master: 15 };
const planFrom = () => S.startOne ? 0 : PLAN_FROM[S.level] || 0;
function planLine(){ const f = planFrom(); return f ? `You start at lesson ${f + 1}. Lessons 1 to ${f} are there if you want a refresher.` : 'Every lesson, in order, starting at lesson 1.'; }
/* Settings level picker: only the three choices that change anything here (where lessons start). A stronger player keeps the level they picked at sign-up. */
const PLAN_PICK = [['new','Never played'],['moves','Know the moves'],['casual','Play games already']];
const planKey = () => (!S.level || S.level === 'new') ? 'new' : S.level === 'moves' ? 'moves' : 'casual';
const planName = () => PLAN_PICK.find(([k]) => k === planKey())[1];
function planSheet(){
  sheet(`<h2>How good are you?</h2>
    <div class="planpick">${PLAN_PICK.map(([k, t]) => `<button class="setrow" data-l="${k}" aria-pressed="${planKey() === k}"><b>${esc(t)}</b><span>${planKey() === k ? '✓' : ''}</span></button>`).join('')}</div>`, (el, close) => {
    $$('[data-l]', el).forEach(b => b.onclick = () => { const k = b.dataset.l; if (planKey() !== k) S.level = k; S.startOne = false; save(); SND.tap && SND.tap(); close(); settingsSheet(); });
  });
}
/* Beginner League tutors teach the school's own lessons. A lesson done in Learn is done here too, and the other way round. */
const isTutor = (id) => !!(COACH[id] && COACH[id].tutor);
const tutorSet = (id) => (COACH[id] && COACH[id].tutor || []).map(sid => D.SCHOOL.find(l => l.id === sid)).filter(Boolean);
const tutorLeft = (id) => tutorSet(id).filter(l => !sRec(l.id).done);
const tutorOf = (sid) => D.COACHES.find(c => c.tutor && c.tutor.includes(sid));
const viaTutor = (l, id) => Object.assign({}, l, { coach: id, via: id });
function tutorLesson(id, n){ const L = tutorSet(id), left = tutorLeft(id); const l = n ? L.find(x => x.n === n) : left.find(x => sRec(x.id).at) || left[0] || L[0]; if (l) courseView(l.id, null, viaTutor(l, id)); }
// all three of a tutor's lessons done, wherever you did them: that rung counts as beaten. The boss still has to be beaten in a real game.
function tutorCheck(id){ const c = COACH[id]; if (!isTutor(id) || c.boss || tutorLeft(id).length) return null; const r = coachRec(id); if (r.w) return null; r.w = 1; r.taught = true; const earn = rungBeaten(id); save(); if (earn) addRespect(earn, 'lessons done'); return null; }
let TUTOR_ID = 'pops';
VIEWS.tutor = () => tutorView(TUTOR_ID);
function tutorView(id){
  TUTOR_ID = id; const c = COACH[id], nm = shortName(c), L = tutorSet(id), left = tutorLeft(id), nx = left.find(l => sRec(l.id).at) || left[0];
  const started = L.some(l => sRec(l.id).done || sRec(l.id).at), learnFirst = !S.level || S.level === 'new';
  document.body.classList.remove('intro', 'leaving');
  const tick = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const row = (l) => { const r = sRec(l.id), now = l === nx; return `<button class="lstep${r.done ? ' done' : ''}${now ? ' now' : ''}" data-sl="${l.n}"><span class="schn">${r.done ? tick : l.n}</span><span class="grow schtx"><b>Lesson ${l.n}: ${esc(l.t)}</b><small>${r.done ? 'Done' : now ? (r.at ? `You're on step ${r.at + 1}` : 'Up next') : esc(l.sub)}</small></span></button>`; };
  const nxC = D.COACHES[D.COACHES.indexOf(c) + 1];
  const note = `Finishing all the lessons counts as one win. Beat ${esc(nm)} ${WINS} times to move up to ${esc(shortName(nxC))}.`;
  const learnBtn = nx ? `<button class="btn ${learnFirst ? 'pink' : 'ghost'} full" id="tvLearn">${started ? `Keep learning: lesson ${nx.n}` : 'Learn it first'}</button>` : '';
  const playBtn = `<button class="btn ${learnFirst && nx ? 'ghost' : 'pink'} full" id="tvPlay">${c.boss ? `Play ${esc(nm)} for real` : `Just play: a game with ${esc(nm)}`}</button>`;
  main.innerHTML = backHead(c.name, 'coaches') + `<div class="coachbar">${av(id, 'talk')}<div class="bubble"><b>${esc(pick(c.intro))}</b><span class="fact">${nx ? 'Learn first, or skip straight to a game. Your call.' : 'You finished my lessons. Now show me at the board.'}</span></div></div>
    <div class="card lcourse tutorcard"><p class="lkick">${esc(c.skill)}</p>
      <div class="lpath">${L.map(row).join('')}</div>
      <p class="small tvnote">Same lessons as Learn. Finish one here or there and it counts in both.</p>
      <div class="tvbtns">${learnFirst ? learnBtn + playBtn : playBtn + learnBtn}</div>
      <p class="small mute tvnote">${note}</p></div>`;
  bindBack('coaches'); speak(c, pick(c.intro));
  $$('#main [data-sl]').forEach(b => b.onclick = () => { SND.tap && SND.tap(); tutorLesson(id, +b.dataset.sl); });
  if ($('#tvLearn')) $('#tvLearn').onclick = () => { SND.tap && SND.tap(); tutorLesson(id); };
  $('#tvPlay').onclick = () => { SND.tap && SND.tap(); ARRIVE = true; coachGame(id, 'w', { practice: true }); };
}
function schoolDone(sc){
  const rec = sRec(sc.id), C = sc.steps, qs = C.map((s, k) => k).filter(k => C[k].check);
  const right = qs.filter(k => (rec.st || [])[k] === 3).length, first = !rec.done, perfect = qs.length && right === qs.length;
  rec.done = true; rec.at = 0; rec.pts = rec.pts || {};
  const bonus = first ? 10 + (perfect ? 10 : 0) : 0; if (bonus) rec.pts.bonus = bonus;
  save(); markActive(); if (bonus) addRespect(bonus, perfect ? 'lesson done, perfect quiz' : 'lesson done'); confetti(); SND.win && SND.win();
  const total = Object.values(rec.pts).reduce((x, y) => x + y, 0);
  // the same lesson counts in Play: finishing a tutor's last lesson clears that tutor and opens the next one
  const tu = sc.via ? COACH[sc.via] : tutorOf(sc.id), opened = tu ? tutorCheck(tu.id) : null, setDone = tu && !tutorLeft(tu.id).length;
  if (sc.via) return tutorDone(sc, tu, { right, qs, total, perfect, opened, setDone });
  const nx = D.SCHOOL[sc.n];
  const line = sc.game ? 'You just played a whole game of chess. You know every rule now.' : perfect ? pick(['Perfect quiz. I might have to stop roasting you.', 'Every answer right. Who taught you? Oh, me.']) : 'Lesson done. Replay it any time to get every quiz answer right first try.';
  main.innerHTML = backHead(`Lesson ${sc.n}: ${sc.t}`, 'school') + `<div class="card center lessondone">${av(sc.coach, 'happy', 'lg')}<h2>Lesson ${sc.n} done!</h2><p>${esc(line)}</p>${qs.length ? `<p class="small"><b class="cst">Quiz: ${right} of ${qs.length} right first try</b></p>` : ''}<p class="schpts">${total} points from this lesson</p>${opened ? `<p class="small tvnote">That also finishes ${esc(shortName(tu))}'s lessons in Play.</p>` : ''}</div>
    ${sc.game ? '<button class="btn pink full" id="sdPlay">Play a real game now</button>' : ''}
    ${nx ? `<button class="btn ${sc.game ? 'ghost' : 'pink'} full" id="sdNext" style="margin-top:8px">Next: Lesson ${nx.n}, ${esc(nx.t)}</button>` : ''}
    <button class="btn ghost full" id="sdAll" style="margin-top:8px">All lessons</button>`;
  bindBack('school'); $('#sdAll').onclick = () => route('school');
  if ($('#sdNext')) $('#sdNext').onclick = () => schoolLesson(nx.n);
  if ($('#sdPlay')) $('#sdPlay').onclick = () => { ARRIVE = true; coachGame('pops', 'w', { practice: true }); };
}
function tutorDone(sc, tu, o){
  const id = tu.id, nm = shortName(tu), left = tutorLeft(id), nx = left[0], nxC = D.COACHES[D.COACHES.indexOf(tu) + 1];
  const line = o.setDone ? `That's every rule in chess, and it counts as a win. ${winsLine(leagueOf(id))}` : o.perfect ? pick(tu.win) : 'Lesson done. It counts in Learn too.';
  main.innerHTML = backHead(`Lesson ${sc.n}: ${sc.t}`, 'tutor') + `<div class="card center lessondone">${av(id, 'happy', 'lg')}<h2>Lesson ${sc.n} done!</h2><p>${esc(line)}</p>${o.qs.length ? `<p class="small"><b class="cst">Quiz: ${o.right} of ${o.qs.length} right first try</b></p>` : ''}<p class="schpts">${o.total} points from this lesson</p></div>
    ${nx ? `<button class="btn pink full" id="tdNext">Next: Lesson ${nx.n}, ${esc(nx.t)}</button>` : `<button class="btn pink full" id="tdPlay">${tu.boss ? `Play ${esc(nm)} for real` : `Play ${esc(nm)}: a real game, tips as you go`}</button>`}
    ${nx ? `<button class="btn ghost full" id="tdPlay" style="margin-top:8px">Play a game with ${esc(nm)}</button>` : ''}
    <button class="btn ghost full" id="tdBack" style="margin-top:8px">${esc(nm)}'s lessons</button>`;
  bindBack('tutor'); $('#tdBack').onclick = () => tutorView(id);
  if ($('#tdNext')) $('#tdNext').onclick = () => tutorLesson(id, nx.n);
  $('#tdPlay').onclick = () => { ARRIVE = true; coachGame(id, 'w', { practice: true }); };
  if ($('#tdOn')) $('#tdOn').onclick = () => { INTRO.coach = nxC.id; coachGame(nxC.id, 'w'); };
}
VIEWS.school = () => {
  const L = D.SCHOOL, done = L.filter(l => sRec(l.id).done).length, nx = schoolNext(); let part = '';
  main.innerHTML = backHead('Chess school', 'train') + `<div class="card schtop"><div class="schbar"><i style="width:${Math.round(100 * done / L.length)}%"></i></div><p class="small"><b>${done} of ${L.length}</b> lessons done</p><button class="btn pink full" id="schGo">${nx ? `${done ? 'Continue' : 'Start'}: Lesson ${nx.n}, ${esc(nx.t)}` : 'All done. Replay lesson 1'}</button></div>` +
    L.map(l => { const r = sRec(l.id), head = l.part !== part ? (part = l.part, `<h3 class="schpart">${esc(l.part)}</h3>`) : '';
      const tagR = r.done ? `<b class="schok" aria-label="done"><svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></b>` : r.at ? `<b class="schmid">Step ${r.at + 1}</b>` : l === nx ? '<b class="schnow">Next</b>' : '';
      return head + `<button class="schrow${r.done ? ' done' : ''}${l === nx ? ' now' : ''}" data-sl="${l.n}"><span class="schn">${l.n}</span><span class="grow schtx"><b>${esc(l.t)}</b></span>${tagR}</button>`; }).join('');
  bindBack('train'); $('#schGo').onclick = () => schoolLesson(nx ? nx.n : 1);
  $$('[data-sl]').forEach(b => b.onclick = () => schoolLesson(+b.dataset.sl));
};
function courseDone(id){
  const c = COACH[id], rec = cRec(id), C = (c.lesson && c.lesson.course) || c.warmup;
  const got = Object.values(rec.st).reduce((a, b) => a + b, 0), max = C.filter(s => s.k !== 'look').length * 3;
  rec.at = 0; const first = !rec.done; rec.done = true;
  if (c.boss){
    save(); if (first) addRespect(15, 'warm-up'); confetti();
    main.innerHTML = backHead(`${c.name}: warm-up`, 'coaches') + `<div class="card center lessondone">${av(id, 'smug', 'lg')}<h2>Warm-up done</h2><p>${esc(pick(c.intro))}</p><p class="small mute">${got} of ${max} stars</p></div>
      <button class="btn pink full" id="ldPlay">Play ${esc(shortName(c))} for real</button><button class="btn ghost full" id="ldBack" style="margin-top:8px">${use3d() ? 'Home' : 'All rivals'}</button>`;
    bindBack('coaches'); $('#ldBack').onclick = () => route('coaches'); $('#ldPlay').onclick = () => pregame(id, true); return;
  }
  const r = coachRec(id), firstWin = !r.w; r.w++;
  const earn = (firstWin ? c.reward : 5) + rungBeaten(id);
  save(); markActive(); addRespect(earn, 'lesson'); confetti(); SND.win();
  const nx = D.COACHES[D.COACHES.indexOf(c) + 1], fact = pick(D.FACTS);
  main.innerHTML = backHead(`Lesson ${c.rung}: ${c.name}`, 'coaches') + `<div class="card center lessondone">${av(id, 'happy', 'lg')}<h2>Lesson ${c.rung} done!</h2><p>${esc(pick(c.win))}</p><p class="small"><b class="cst">${got} of ${max} stars</b></p><p class="small mute">+${Math.round(earn)} points</p></div>
    <div class="card factcard"><p class="small mute">Fun fact</p><h3>${esc(fact.t)}</h3><p class="small">${esc(fact.s)}</p></div>
    <button class="btn pink full" id="ldPlay">Play ${esc(shortName(c))} now: real game, tips as you go</button>
    <div class="row" style="margin-top:8px"><button class="btn ghost grow" id="ldBack">${use3d() ? 'Home' : 'All rivals'}</button>${nx ? `<button class="btn ghost grow" id="ldNext">${nx.lesson && !nx.boss ? 'Next lesson: ' + esc(nx.name) : 'Next: ' + esc(nx.name)}</button>` : ''}</div>`;
  readFact(fact.id);
  bindBack('coaches'); $('#ldBack').onclick = () => route('coaches');
  $('#ldPlay').onclick = () => { ARRIVE = true; coachGame(id, 'w', { practice: true }); };
  if ($('#ldNext')) $('#ldNext').onclick = () => pregame(nx.id);
}

/* ---------------- the rule book and fun facts ---------------- */
/* How chess works: four topic cards, each rule a small tap-to-open chip (no paragraphs, no flat boards).
   Tapping a rule shows its one line and a button into the lesson that teaches it. */
const RULE_GROUPS = [
  ['Board and setup', [['Welcome to chess', 1], ['The board', 1], ['Square names', 1], ['Setting up', 2], ['How you win', 1]]],
  ['The pieces', [['The pawn', 3], ['Pawn captures', 3], ['The rook', 4], ['Blocked', 4], ['The bishop', 5], ['Two bishops', 5], ['The knight', 6], ['The jumper', 6], ['The queen', 7], ['Keep her safe', 7], ['The king', 8]]],
  ['Taking pieces', [['Capturing', 9], ['What pieces are worth', 9], ['The fork', 17], ['Your first moves', 16]]],
  ['Special rules', [['Check', 10], ['Checkmate and stalemate', 11], ['Castling', 12], ['Promotion', 13], ['En passant', 13], ['Other draws', 14]]],
];
const RULE_NAME = { 'Welcome to chess': 'The players', 'What pieces are worth': 'Piece values', 'Checkmate and stalemate': 'Checkmate', 'Keep her safe': 'Queen safety', 'Your first moves': 'First moves' };
function ruleSlides(){ const all = {}; D.COACHES.forEach(c => c.lesson && c.lesson.slides.forEach(sl => { all[sl.t] = all[sl.t] || sl; })); return all; }
function rulebookView(){
  const all = ruleSlides();
  main.innerHTML = backHead('All the rules') + RULE_GROUPS.map(([h, rs]) => `<div class="card rulecard"><h3>${esc(h)}</h3><div class="rchips">${rs.filter(([t]) => all[t]).map(([t]) => `<button class="rchip" data-rule="${esc(t)}">${esc(RULE_NAME[t] || t)}</button>`).join('')}</div></div>`).join('');
  $$('[data-rule]', main).forEach(b => b.onclick = () => ruleSheet(b.dataset.rule));
  bindBack(); try { window.scrollTo(0, 0); } catch (e) {}
}
function ruleSheet(t){
  const sl = ruleSlides()[t]; if (!sl) return; const n = RULE_GROUPS.flatMap(g => g[1]).find(([x]) => x === t)[1], L = D.SCHOOL[n - 1];
  const line = sl.s.replace(/\s*(Like here|Here [^.]*)\.\s*$/, '');
  sheet(`<h2>${esc(RULE_NAME[t] || t)}</h2><p class="ruleline">${esc(line)}</p><button class="btn pink full" id="rlGo">Play lesson ${n}: ${esc(L.t)}</button>`, (el, close) => {
    $('#rlGo', el).onclick = () => { close(); schoolLesson(n); };
  });
}
function readFact(fid){ S.facts = S.facts || {}; if (S.facts[fid]) return false; S.facts[fid] = 1; save(); return true; }
/* ---------------- stories, read like a storybook, with legend cards to collect ----------------
   Every story is free to read. Finishing one earns card points, and wins earn more. A card costs 100 points.
   Cards only go to legends from long ago and to chess history itself, never to living or recently passed people. */
const CARD_COST = 100, STORY_PTS = 20, WIN_PTS = 10;
const CARDS = { india: 'Born in India', shahmat: 'Checkmate', queen: 'The Queen', lewis: 'The Lewis Chessmen', shannon: 'More Games Than Atoms', steinitz: 'Wilhelm Steinitz', morphy: 'Paul Morphy', capa: 'José Capablanca', menchik: 'Vera Menchik', turing: 'Alan Turing', boom: 'The Chess Boom', blind: 'Blindfold Chess', touch: 'Touch-Move', stalemate: 'Stalemate' };
const CARD_IDS = () => D.FACTS.map(f => f.id).filter(id => CARDS[id]);
// one kind of points: the same points you earn everywhere open a new Legend card every 100, and nothing is spent
const peakPts = () => Math.max(S.peak || 0, S.respect || 0);
const cardPts = () => S.respect || 0;
const ownCard = (id) => !!(S.cards && S.cards[id]);
const cardsOpen = () => Math.max(0, Math.floor(peakPts() / CARD_COST) - CARD_IDS().filter(ownCard).length);
const toNextCard = () => CARD_COST - peakPts() % CARD_COST;
function getCard(id){ if (!CARDS[id] || ownCard(id) || cardsOpen() < 1) return false; S.cards = S.cards || {}; S.cards[id] = 1; save(); SND.win && SND.win(); confetti(); return true; }
const ptsBar = () => `<div class="pbar"><i style="width:${cardsOpen() ? 100 : Math.max(3, Math.round(100 * (CARD_COST - toNextCard()) / CARD_COST))}%"></i></div>`;
const cardNote = () => { const n = cardsOpen(); return n ? `You can open ${n === 1 ? 'a card' : n + ' cards'} now` : `${toNextCard()} more points for your next card`; };
let STORY_AT = 0;
function factsView(i){
  S.facts = S.facts || {};
  if (i == null){ i = D.FACTS.findIndex(f => !S.facts[f.id]); if (i < 0) i = STORY_AT || 0; }
  STORY_AT = i;
  const f = D.FACTS[i], fresh = readFact(f.id), N = D.FACTS.length;
  if (fresh) addRespect(STORY_PTS, 'story');
  const owned = CARD_IDS().filter(ownCard).length, pts = cardPts(), has = !!CARDS[f.id];
  const reward = () => {
    const hd = `<div class="hd"><span>${fresh ? 'You finished the story' : 'You read this story'}</span>${fresh ? `<i class="chip gold">+${STORY_PTS} points</i>` : ''}</div>`;
    if (!has) return `<div class="sbrew">${hd}<p class="hint">This story has no card, but every story you finish earns points. You have ${pts} points.</p></div>`;
    const mine = ownCard(f.id);
    return `<div class="sbrew">${hd}<div class="crow"><img src="stories/${f.id}.jpg" alt="" class="${mine ? '' : 'locked'}"><div class="grow"><p class="cn">${esc(CARDS[f.id])} card</p>` +
      (mine ? `<p class="cp">It's in your album</p>` : `<p class="cp">A new card opens every ${CARD_COST} points</p>${ptsBar()}<p class="hint">${cardNote()}</p>`) +
      `</div></div>${!mine && cardsOpen() ? `<button class="btn pink" id="sbGet">Open this card</button>` : ''}</div>`;
  };
  main.innerHTML = backHead('Stories', 'train', `<button class="btn ghost sm" id="myCards">My cards ${owned}/${CARD_IDS().length}</button>`) +
    `<article class="sbook" id="sbook"><img class="sbart" src="stories/${f.id}.jpg" alt=""><p class="sbkick">Chapter ${i + 1} · ${esc(f.tag)}</p><h2 class="sbtitle">${esc(f.t)}</h2><p class="sbtext">${esc(f.s)}</p><p class="sbend">The end</p>${reward()}<p class="sbnum">page ${i + 1} of ${N}</p></article>
    <div class="row sbnav"><button class="btn ghost" id="fPrev">Back</button><button class="btn pink grow" id="fNext">Next story</button></div>
    <h3 style="margin:18px 0 6px">All stories <small class="mute">${Object.keys(S.facts).length} of ${N} read</small></h3>
    <div class="factlist">${D.FACTS.map((x, k) => `<button class="fl${S.facts[x.id] ? ' read' : ''}${k === i ? ' on' : ''}" data-f="${k}"><b>${esc(x.t)}</b><span class="small mute">${CARDS[x.id] ? (ownCard(x.id) ? 'Card earned' : 'Has a card') : esc(x.tag)}</span></button>`).join('')}</div>`;
  bindBack();
  const go = (k) => { factsView((k + N) % N); scrollTo && scrollTo(0, 0); };
  $('#fPrev').onclick = () => go(i - 1);
  $('#fNext').onclick = () => go(i + 1);
  $('#myCards').onclick = () => cardsView();
  if ($('#sbGet')) $('#sbGet').onclick = () => { if (getCard(f.id)){ toast(`${CARDS[f.id]} card added to your album`); factsView(i); } };
  // swipe the page left or right to turn it
  let x0 = null; const bk = $('#sbook');
  bk.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  bk.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) go(dx < 0 ? i + 1 : i - 1); });
  $$('[data-f]').forEach(b => b.onclick = () => go(+b.dataset.f));
}
// a card, drawn like a real collectible: the story's own painting in an ivory frame with a gold edge, or the card's back while locked
const factOf = (id) => D.FACTS.find(x => x.id === id) || {};
const cardFace = (id, n, big) => { const f = factOf(id);
  return `<div class="lc front${big ? ' big' : ''}"><div class="art"><img src="stories/${id}.jpg" alt="" loading="lazy"></div><div class="lcb"><p class="kick">${esc(f.tag || 'Chess')}</p><p class="nm">${esc(CARDS[id])}</p>${big ? `<p class="line">${esc(String(f.s || '').split(/(?<=\.)\s/)[0])}</p>` : ''}<p class="no">No. ${n}</p></div></div>`; };
const cardBack = (id, n) => `<div class="lc back"><div class="bk">${A.piece('k', 'w')}</div><p class="bnm">${esc(CARDS[id])}</p><p class="bno">${A.icon('lock')}No. ${n}</p></div>`;
function cardSheet(id, n, opened){
  const k = D.FACTS.findIndex(x => x.id === id);
  sheet(`<div class="cshow${opened ? ' flip' : ''}">${cardFace(id, n, true)}</div>
    ${opened ? `<p class="cnew">New card for your album</p>` : ''}
    <button class="btn pink full" id="csRead">Read its story</button>
    <button class="btn ghost full" id="csDone" style="margin-top:8px">Back to my cards</button>`, (el, close) => {
    $('#csRead', el).onclick = () => { close(); if (k >= 0){ factsView(k); scrollTo && scrollTo(0, 0); } };
    $('#csDone', el).onclick = () => { close(); cardsView(); };
  });
}
function cardsView(){
  const ids = CARD_IDS(), owned = ids.filter(ownCard).length, pts = cardPts(), open = cardsOpen();
  main.innerHTML = backHead('My cards', 'train', `<span class="cnt">${owned} of ${ids.length}</span>`) +
    `<div class="ptsbox"><div class="r"><span>Your points</span><b>${pts.toLocaleString()}</b></div>${ptsBar()}
      <p class="pnote">${open ? `You can open ${open === 1 ? '1 card' : open + ' cards'}. Tap any locked card to open it.` : `${toNextCard()} more points opens your next card.`}</p>
      <p class="psub">Every ${CARD_COST} points opens a card. Points are never spent.</p></div>
    <div class="cgrid">${ids.map((id, k) => { const mine = ownCard(id);
      return `<button class="lcw${mine ? ' own' : open ? ' can' : ''}" data-c="${id}" data-n="${k + 1}" aria-label="${esc(CARDS[id])}${mine ? '' : ', locked'}">${mine ? cardFace(id, k + 1) : cardBack(id, k + 1)}</button>`; }).join('')}</div>`;
  $('#backBtn').onclick = () => factsView(STORY_AT);
  $$('[data-c]').forEach(el => el.onclick = () => { const id = el.dataset.c, n = +el.dataset.n;
    if (ownCard(id)) return cardSheet(id, n, false);
    if (cardsOpen() < 1) return tip(el, `${toNextCard()} more points opens your next card`);
    if (getCard(id)){ cardsView(); cardSheet(id, n, true); }
  });
}

/* puzzles */
/* ---------------- puzzle of the day ---------------- */
function dailyPick(){
  const lg = nextCoach().tier; const hard = !['beginner', 'rookie'].includes(lg);
  const pool = hard ? D.DAILY.hard : D.DAILY.easy;
  return { P: pool[((dayNum() % pool.length) + pool.length) % pool.length], hard };
}
const dailyDone = () => !!(S.daily && S.daily.day === dayKey() && S.daily.done);
let DAILY_MOVE = null; // lets the test page make puzzle moves
function dailyView(pk = dailyPick()){
  const { P, hard } = pk; const today = dayKey();
  const ch = new Chess(P.fen); const side = ch.turn(); let stage = 0, busy = false, tries = 0, solved = false, usedHint = false;
  main.innerHTML = backHead('Puzzle of the day', 'home', `<span class="tag">${hard ? 'Mate in 2' : 'Mate in 1'}</span>`) + `<div class="coachbar" id="cbar"></div><div class="boardwrap" id="bw"></div><div class="row"><button class="btn ghost grow" id="dpHint">Hint</button><button class="btn ghost grow" id="dpReset">Start over</button></div>`;
  bindBack('home');
  const say = (mood, html) => { $('#cbar').innerHTML = av('bully', mood) + `<div class="bubble">${html}</div>`; };
  const intro = () => say('talk', `<b>${esc(P.name)}.</b> ${side === 'w' ? 'White' : 'Black'} to move. Checkmate in ${hard ? 'two moves. I get one move in between.' : 'one move.'}`);
  dailyDone() ? say('smug', `<span class="cls best">Solved</span><b>You already got today's. Run it back if you want, no extra points.</b>`) : intro();
  const board = new Board($('#bw'), { coach: 'bully', orient: side, movable: () => (busy || solved) ? null : side, dests: destsFn(() => ch), onMove: DAILY_MOVE = (f, t, p) => {
    if (busy || solved) return;
    let mv; try { mv = ch.move({ from:f, to:t, promotion:p || 'q' }); } catch(e){ return; }
    board.setFen(ch.fen(), { last: mv, marks: chessMarks(ch) });
    if (ch.isCheckmate()){
      solved = true; SND.win(); confetti();
      const full = hard ? 25 : 15, got = usedHint ? Math.round(full / 2) : full, first = !dailyDone();
      if (first){ S.daily = { day: today, done: true }; addRespect(got, usedHint ? 'puzzle of the day, half with the hint' : 'puzzle of the day, no hint'); questProgress('puzzle'); }
      say('happy', `<span class="cls best">Mate</span><b>${esc(pick(D.DAILY.right))}</b><span class="fact">${first ? (usedHint ? `+${got} points, half because you used the hint. ` : `+${got} points, full points with no hint. `) : ''}New puzzle tomorrow.</span>`);
      $('#dpHint').textContent = 'Done'; $('#dpHint').onclick = () => route('home');
      return;
    }
    if (hard && stage === 0 && (P.keys || []).includes(mv.san)){
      stage = 1; busy = true; SND.move && SND.move();
      say('smug', `<b>Hm. Okay.</b> My move.`);
      setTimeout(() => {
        const rs = ch.moves({ verbose: true }); const r = rs.find(x => x.captured) || rs.find(x => x.san.includes('+')) || rs[0];
        ch.move(r); board.setFen(ch.fen(), { last: r, marks: chessMarks(ch) }); busy = false;
        say('talk', `<b>I played ${esc(r.san)}.</b> Finish it if you can.`);
      }, 700);
      return;
    }
    tries++; SND.bad(); busy = true;
    say('smug', `<span class="cls mistake">Not it</span><b>${esc(pick(D.DAILY.wrong))}</b>${tries >= 2 ? '<span class="fact">Tap Hint if you need it.</span>' : ''}`);
    setTimeout(() => { ch.undo(); board.setFen(ch.fen(), {}); busy = false; }, 1000);
  }});
  board.setFen(ch.fen(), {});
  // the hint shows on the board too: the square that matters glows, and arrows come from the pieces that do the work.
  // after his reply in a mate in two, only the square where the mate lands glows
  const hint = () => {
    if (busy || solved) return;
    usedHint = true;
    let sh = P.show, words = P.hint;
    if (stage){ const m = ch.moves({ verbose: true }).find(x => { ch.move(x); const ok = ch.isCheckmate(); ch.undo(); return ok; }); sh = m ? { mk: { [m.to]: 'goal' }, ar: [] } : null; words = 'One move finishes it. The mate lands on the glowing square.'; }
    say('talk', `<b>Hint:</b> ${esc(words)}${dailyDone() ? '' : `<span class="fact">Solving it now earns half points: ${Math.round((hard ? 25 : 15) / 2)} instead of ${hard ? 25 : 15}.</span>`}`);
    if (sh) board.setFen(ch.fen(), { animate: false, marks: Object.assign(chessMarks(ch), sh.mk), arrows: (sh.ar || []).map(a => { const [ft, k] = a.split(':'), [from, to] = ft.split('-'); return { from, to, kind: k === 'bad' ? 'bad' : 'hint' }; }) });
  };
  $('#dpHint').onclick = hint;
  $('#dpReset').onclick = () => { ch.load(P.fen); stage = 0; busy = false; solved = false; board.setFen(ch.fen(), {}); $('#dpHint').textContent = 'Hint'; $('#dpHint').onclick = hint; intro(); };
}

// a move in plain words: "Rook to d8", "Knight to f7, taking the pawn"
const moveWords = (m) => { const n = E.NAMES[m.piece]; return n[0].toUpperCase() + n.slice(1) + ' to ' + m.to + (m.captured ? ', taking the ' + E.NAMES[m.captured] : '') + (m.promotion ? ' and it becomes a ' + E.NAMES[m.promotion] : ''); };
function mate1View(i){
  if (i == null){ i = D.MATE1.findIndex((_, k) => !S.puzzles.m1.includes(k)); if (i < 0) i = 0; }
  const P = D.MATE1[i]; const ch = new Chess(P.fen); const side = ch.turn();
  main.innerHTML = backHead('Mate in one', 'train', `<span class="tag">${i+1}/${D.MATE1.length}</span>`) + `<div class="coachbar" id="cbar">${av('gertie','talk')}<div class="bubble"><b>${esc(P.name)}.</b> ${side === 'w' ? 'White' : 'Black'} to move. Find checkmate in one move, dear.</div></div><div class="boardwrap" id="bw"></div><div class="row"><button class="btn ghost grow" id="pv">Previous</button><button class="btn ghost grow" id="m1Show">Show me</button><button class="btn ghost grow" id="nx">Skip</button></div>`;
  bindBack();
  // the answer, so Show me can play it
  const answer = () => { const c2 = new Chess(P.fen); return c2.moves({ verbose: true }).filter(m => !m.promotion || m.promotion === 'q').find(m => { c2.move(m); const ok = c2.isCheckmate(); c2.undo(); return ok; }); };
  let shown = false;
  const board = new Board($('#bw'), { coach: 'gertie', orient: side, movable: () => side, dests: destsFn(() => ch), onMove: (f, t, p) => {
    let mv; try { mv = ch.move({ from:f, to:t, promotion:p || 'q' }); } catch(e){ return; }
    board.setFen(ch.fen(), { last: mv, marks: chessMarks(ch) });
    if (ch.isCheckmate()){
      SND.win(); confetti(); $('#m1Show')?.remove();
      if (!S.puzzles.m1.includes(i)){ S.puzzles.m1.push(i); addRespect(10, 'puzzle'); }
      questProgress('puzzle');
      $('#cbar').innerHTML = av('gertie','happy') + `<div class="bubble"><span class="cls best">Mate</span><b>${esc(pick(COACH.gertie.best))}</b></div>`;
      $('#nx').textContent = 'Next';
    } else {
      SND.bad();
      $('#cbar').innerHTML = av('gertie','smug') + `<div class="bubble"><span class="cls mistake">Not mate</span><b>${ch.inCheck() ? 'That\'s check, but the king can still get away.' : 'That isn\'t even check, sweetie.'}</b><span class="fact">Try again.</span></div>`;
      setTimeout(() => { ch.undo(); board.setFen(ch.fen(), {}); }, 1000);
    }
  }});
  board.setFen(ch.fen(), {});
  // Show me: Gertie plays the mate herself and says why it works. No points for this one, but Next moves on
  $('#m1Show').onclick = () => {
    if (shown || ch.isCheckmate()) return;
    const m = answer(); if (!m) return; shown = true;
    const mv = ch.move({ from: m.from, to: m.to, promotion: m.promotion }); board.setFen(ch.fen(), { last: mv, marks: chessMarks(ch), animate: true });
    SND.move && SND.move();
    $('#cbar').innerHTML = av('gertie','talk') + `<div class="bubble"><span class="cls best">Mate</span><b>${esc(moveWords(mv))}.</b><span class="fact">It's check, and the king has no safe square left: nothing can block it or take the ${esc(E.NAMES[mv.promotion || mv.piece])}.</span></div>`;
    $('#m1Show')?.remove(); $('#nx').textContent = 'Next';
  };
  $('#nx').onclick = () => mate1View((i+1) % D.MATE1.length);
  $('#pv').onclick = () => mate1View((i-1+D.MATE1.length) % D.MATE1.length);
}
function tacticView(i){
  if (i == null){ i = D.TACTICS.findIndex((_, k) => !S.puzzles.tac.includes(k)); if (i < 0) i = 0; }
  const P = D.TACTICS[i]; const ch = new Chess(P.fen); const side = ch.turn(); let best = null, solved = false;
  main.innerHTML = backHead('Tricks', 'train', `<span class="tag">${i+1}/${D.TACTICS.length}</span>`) + `<div class="coachbar" id="cbar">${av('prodigy','talk')}<div class="bubble"><b>${esc(P.name)}.</b> ${side === 'w' ? 'White' : 'Black'} wins something here. ${esc(P.tip)}</div></div><div class="boardwrap" id="bw"></div><div class="row"><button class="btn ghost grow" id="pv">Previous</button><button class="btn ghost grow" id="tcShow"${P.ans ? '' : ' disabled'}>Show me</button><button class="btn ghost grow" id="nx">Skip</button></div><p class="load" id="ld"><span class="spin"></span> Checking with the engine</p>`;
  bindBack();
  checker(60000).then(async (sf) => { const l = $('#ld'); if (!sf){ if (l) l.textContent = "My move checker didn't load. Check your connection, then open this trick again."; return; } const a = await sf.analyse(P.fen, { depth: 14, multipv: 1, movetime: 2000 }); best = a.lines[0]; G_SF = sf; if (l) l.remove(); const sb = $('#tcShow'); if (sb && best && !solved) sb.disabled = false; });
  const board = new Board($('#bw'), { coach: 'prodigy', orient: side, movable: () => best ? side : null, dests: destsFn(() => ch), onMove: async (f, t, p) => {
    let mv; try { mv = ch.move({ from:f, to:t, promotion:p || 'q' }); } catch(e){ return; }
    board.setFen(ch.fen(), { last: mv, marks: chessMarks(ch) });
    const uci = mv.from + mv.to + (mv.promotion || '');
    let ok = uci === best.uci;
    if (!ok){ const a = await (G_SF || ENG).analyse(ch.fen(), { depth: 12, multipv: 1, movetime: 1500 }); ok = E.wp(best.cp) - E.wp(a.lines[0] ? -a.lines[0].cp : 0) < 5; }
    if (ok){ solved = true; $('#tcShow')?.remove(); SND.win(); confetti(); if (!S.puzzles.tac.includes(i)){ S.puzzles.tac.push(i); addRespect(15, 'tactic'); } questProgress('puzzle');
      $('#cbar').innerHTML = av('prodigy','mad') + `<div class="bubble"><span class="cls best">Solved</span><b>${esc(pick(COACH.prodigy.best))}</b><span class="fact">Engine line: ${esc(E.pvSan(P.fen, best.pv, 4).join(' '))}</span></div>`; $('#nx').textContent = 'Next'; }
    else { SND.bad(); $('#cbar').innerHTML = av('prodigy','happy') + `<div class="bubble"><span class="cls mistake">Nope</span><b>${esc(pick(COACH.prodigy.mistake))}</b><span class="fact">Try again.</span></div>`; setTimeout(() => { ch.undo(); board.setFen(ch.fen(), {}); }, 1000); }
  }});
  board.setFen(ch.fen(), {});
  // Show me: the prodigy plays the winning move and says what it wins. No points, but Next moves on
  $('#tcShow').onclick = () => {
    const u = P.ans || (best && best.uci); if (solved || !u) return; solved = true;
    let mv; try { mv = ch.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); } catch(e){ return; }
    board.setFen(ch.fen(), { last: mv, marks: chessMarks(ch), animate: true }); SND.move && SND.move();
    $('#cbar').innerHTML = av('prodigy','talk') + `<div class="bubble"><span class="cls best">The move</span><b>${esc(moveWords(mv))}.</b><span class="fact">${esc(P.why || P.tip)}</span></div>`;
    $('#tcShow')?.remove(); $('#nx').textContent = 'Next';
  };
  $('#nx').onclick = () => tacticView((i+1) % D.TACTICS.length);
  $('#pv').onclick = () => tacticView((i-1+D.TACTICS.length) % D.TACTICS.length);
}

/* trap of the day, and every other trap: flip through them, watch the setup, then spring it yourself */
const PNAME = { p:'pawn', n:'knight', b:'bishop', r:'rook', q:'queen', k:'king' };
function trapView(T = trapToday()){
  const L = D.TRAPS, today = trapToday(); let idx = L.indexOf(T); if (idx < 0){ idx = 0; T = L[0]; }
  const ch = new Chess(T.fen || undefined);
  let k = 0, wrong = 0, run = 0, busy = false;
  const side = T.side === 'w' ? 'White' : 'Black';
  const done = S.traps['t:' + T.name] || (T === today && S.traps[dayKey()]);
  main.innerHTML = backHead(T === today ? 'Trap of the day' : 'Traps', 'train') + `<div class="row trapnav" style="align-items:center;gap:8px;margin:2px 0 4px">
      <button class="iconbtn" id="tPrev" aria-label="Previous trap">${A.icon('back')}</button>
      <div class="grow center"><h2 style="margin:0">${esc(T.name)}</h2><p class="small" style="margin:2px 0 0;font-weight:700">${idx + 1} of ${L.length}${done ? ' · <span style="color:#3fb874">Cracked</span>' : ''}</p></div>
      <button class="iconbtn" id="tNext" aria-label="Next trap" style="transform:scaleX(-1)">${A.icon('back')}</button></div>
    <div class="coachbar" id="cbar">${av('gertie','talk')}<div class="bubble" id="bub"><b>Watch the first moves, dear.</b><span class="fact">Then it's your turn. You play ${side}.</span></div></div>
    <div class="boardwrap" id="bw"></div><div class="row" id="tBtns"><button class="btn ghost grow" id="tAgain">Watch again</button><button class="btn yel grow" id="tShow">Show me</button></div>`;
  bindBack('home');
  const want = () => k < T.moves.length ? new Chess(ch.fen()).move(T.moves[k]) : null;
  const yourTurn = () => k >= T.quiz && k < T.moves.length && ch.turn() === T.side;
  const paint = (last, extra = {}) => { const w = yourTurn() ? want() : null; const g = w && !busy ? [w.from] : [];
    const marks = chessMarks(ch, Object.assign(g.length ? { [w.from]: 'goal' } : {}, extra.marks || {}));
    board.set(cBoard(ch), { last: last || lastOf(ch), marks, glow: g, arrows: extra.arrows || [], animate: !!last }); };
  const say = (h, f) => { $('#bub').innerHTML = `${h}${f ? `<span class="fact">${f}</span>` : ''}`; };
  const prompt = () => { const w = want(); say(`<b>Your turn.</b> You're ${side}.`, `Move the glowing ${PNAME[w.piece]} to spring the trap.${w.promotion ? ` When it reaches the end, pick a ${PNAME[w.promotion]}.` : ''}${wrong >= 2 ? ` It goes to ${w.to}.` : ''}`); };
  const board = new Board($('#bw'), { coach: 'gertie', orient: T.side, movable: () => (!busy && yourTurn()) ? T.side : null, dests: destsFn(() => ch), onMove: (f, t, p) => {
    const w = want();
    if (w && w.from === f && w.to === t && (!w.promotion || w.promotion === (p || 'q') || (w.promotion === 'n' && p === 'n'))){ play(true); }
    else {
      wrong++; SND.bad();
      say(`<span class="cls mistake">Not that one</span><b>Look again, sweetie.</b>`, wrong >= 2 ? `The glowing ${PNAME[w.piece]} goes to ${w.to}. Or tap Show me.` : `Move the glowing ${PNAME[w.piece]}. Think about where it hurts most.`);
      paint(null, wrong >= 2 ? { arrows: [{ from: w.from, to: w.to, kind: 'hint' }] } : {});
    }
  }});
  const play = (mine) => { const mv = ch.move(T.moves[k]); k++; (mv.captured ? SND.cap : SND.move)(); if (ch.inCheck()) SND.check();
    if (mine){ wrong = 0; say(`<span class="cls best">Yes</span><b>${esc(mv.san)}</b>`, k < T.moves.length ? 'Now watch the reply.' : ''); }
    paint(mv); if (mine) autoplay(); };
  const finish = () => {
    SND.win(); confetti(); busy = false; paint(null);
    say(`<b>That's the ${esc(T.name)}!</b>`, esc(T.lesson));
    S.traps['t:' + T.name] = true;
    if (T === today && !S.traps[dayKey()]){ S.traps[dayKey()] = true; addRespect(25, 'trap of the day'); questProgress('trap'); }
    save && save();
    $('#tBtns').innerHTML = `<button class="btn ghost grow" id="tAgain">Watch again</button><button class="btn pink grow" id="tGo">Next trap</button>`;
    $('#tAgain').onclick = () => trapView(T); $('#tGo').onclick = () => trapView(L[(idx + 1) % L.length]);
  };
  const autoplay = async () => {
    const me = ++run; busy = true;
    while (k < T.moves.length && (k < T.quiz || ch.turn() !== T.side)){
      await sleep(k < T.quiz ? 750 : 650);
      if (me !== run || !document.body.contains(board.el)) return;
      play(false);
    }
    busy = false;
    if (k >= T.moves.length) return finish();
    prompt(); paint(null);
  };
  board.set(cBoard(ch), {});
  $('#tShow').onclick = () => { if (busy || !yourTurn()) return; const w = want(); SND.tap && SND.tap(); busy = true;
    paint(null, { arrows: [{ from: w.from, to: w.to, kind: 'hint' }] }); say(`<b>Like this:</b> ${esc(w.san)}`, `The ${PNAME[w.piece]} goes to ${w.to}.`);
    setTimeout(() => { if (!document.body.contains(board.el)) return; busy = false; const mv = ch.move(T.moves[k]); k++; (mv.captured ? SND.cap : SND.move)(); paint(mv); autoplay(); }, 1300); };
  $('#tAgain').onclick = () => trapView(T);
  $('#tPrev').onclick = () => trapView(L[(idx - 1 + L.length) % L.length]);
  $('#tNext').onclick = () => trapView(L[(idx + 1) % L.length]);
  autoplay();
}

/* opening school */
function openingsMenu(){
  main.innerHTML = backHead('Openings') + D.OPENINGS.map(o => `<div class="card"><button class="coachcard" data-o="${o.id}"><div class="grow"><h3>${esc(o.name)}</h3><p class="small mute">${o.side === 'w' ? 'As White' : 'As Black'} · ${Math.ceil(o.moves.length/2)} moves</p><p class="small">${'★'.repeat(S.openings[o.id] || 0)}${'☆'.repeat(3 - (S.openings[o.id] || 0))}</p></div></button></div>`).join('');
  bindBack(); $$('[data-o]').forEach(b => b.onclick = () => openingView(D.OPENINGS.find(o => o.id === b.dataset.o)));
}
function openingView(O){
  const ch = new Chess(); let k = 0, errs = 0;
  main.innerHTML = backHead(O.name) + `<div class="coachbar" id="cbar">${av('winters','talk')}<div class="bubble" id="bub">You are ${O.side === 'w' ? 'White' : 'Black'}. Play the ${esc(O.name)} with me.</div></div><div class="boardwrap" id="bw"></div><div class="movelist" id="ml"></div>`;
  bindBack();
  const paintML = () => { $('#ml').innerHTML = ch.history().map((s,i) => `<span>${i%2===0 ? (i/2+1)+'.' : ''}${esc(s)}</span>`).join(''); };
  const board = new Board($('#bw'), { coach: 'winters', orient: O.side, movable: () => (k < O.moves.length && ch.turn() === O.side) ? O.side : null, dests: destsFn(() => ch), onMove: (f, t, p) => {
    const want = new Chess(ch.fen()).move(O.moves[k]);
    if (want.from === f && want.to === t){
      const mv = ch.move(O.moves[k]); k++; SND.move();
      board.setFen(ch.fen(), { last: mv, marks: chessMarks(ch) }); paintML();
      $('#bub').innerHTML = `<span class="cls best">Book</span><b>${esc(mv.san)}</b><span class="fact">${esc(O.tips[mv.san] || 'Good, that is the book move.')}</span>`;
      setTimeout(reply, 700);
    } else {
      errs++; SND.bad();
      board.setFen(ch.fen(), { last: lastOf(ch), marks: chessMarks(ch), arrows: [{ from: want.from, to: want.to, kind: 'best' }] });
      $('#bub').innerHTML = `<span class="cls mistake">Off book</span><b>The book move is ${esc(want.san)}.</b><span class="fact">${esc(O.tips[want.san] || '')}</span>`;
    }
  }});
  const reply = () => {
    if (k >= O.moves.length){
      const got = errs === 0 ? 3 : errs <= 2 ? 2 : 1; const first = !S.openings[O.id];
      S.openings[O.id] = Math.max(S.openings[O.id]||0, got); save(); markActive(); if (first) addRespect(20, 'opening learned'); confetti();
      $('#bub').innerHTML = `<b>${got === 3 ? 'Flawless. You know this one.' : 'Line complete. Again, with fewer slips.'}</b><span class="fact">${'★'.repeat(got)}${'☆'.repeat(3-got)}</span>`;
      return;
    }
    if (ch.turn() !== O.side){ const mv = ch.move(O.moves[k]); k++; SND.move(); board.setFen(ch.fen(), { last: mv, marks: chessMarks(ch) }); paintML(); if (k >= O.moves.length) reply(); }
  };
  board.setFen(ch.fen(), {});
  if (O.side === 'b') setTimeout(reply, 600);
}

/* endgame gym */
function endgameMenu(){
  main.innerHTML = backHead('Endgames') + `<div class="coachbar">${av('winters','idle')}<div class="bubble">Openings win games. Endgames win tournaments. I defend at full strength.</div></div>` + D.ENDGAMES.map(g => `<div class="card"><button class="coachcard" data-g="${g.id}"><div class="grow"><h3>${esc(g.name)}</h3><p class="small mute">${g.goal === 'mate' ? 'Checkmate' : 'Make a queen'} within ${g.limit} moves</p>${S.endgames[g.id] ? '<p class="small">Cleared ✓</p>' : ''}</div></button></div>`).join('');
  bindBack(); $$('[data-g]').forEach(b => b.onclick = () => endgameView(D.ENDGAMES.find(g => g.id === b.dataset.g)));
}
function endgameView(Gm){
  const ch = new Chess(Gm.fen); const side = ch.turn(); let n = 0, busy = false, done = false;
  main.innerHTML = backHead(Gm.name) + `<div class="coachbar" id="cbar">${av('winters','talk')}<div class="bubble" id="bub">${esc(Gm.tip)}</div></div><div class="boardwrap" id="bw"></div><p class="small mute" id="cnt">Moves used: 0 of ${Gm.limit}</p><button class="btn ghost full sm" id="rs">Restart</button>`;
  bindBack();
  const end = (ok, msg) => { done = true; if (ok){ SND.win(); confetti(); if (!S.endgames[Gm.id]){ S.endgames[Gm.id] = true; addRespect(40, 'endgame cleared'); } else markActive(); } else SND.lose(); $('#bub').innerHTML = `<b>${esc(msg)}</b>`; save(); };
  const board = new Board($('#bw'), { coach: 'winters', orient: side, movable: () => (!busy && !done && ch.turn() === side) ? side : null, dests: destsFn(() => ch), onMove: async (f, t, p) => {
    let mv; try { mv = ch.move({ from:f, to:t, promotion:p || 'q' }); } catch(e){ return; }
    n++; busy = true; (mv.captured ? SND.cap : SND.move)();
    board.setFen(ch.fen(), { last: mv, marks: chessMarks(ch) }); $('#cnt').textContent = `Moves used: ${n} of ${Gm.limit}`;
    if (ch.isCheckmate()) return end(true, 'Checkmate. Precisely.');
    if (ch.isStalemate()) return end(false, 'Stalemate. All that work, and a draw. Try again.');
    if (ch.isDraw()) return end(false, 'A draw. Not good enough.');
    if (Gm.goal === 'promote' && mv.promotion) return end(true, 'A new queen. That is how it is done.');
    if (n >= Gm.limit) return end(false, 'Out of moves. Tighten your technique.');
    await engine();
    const a = await ENG.analyse(ch.fen(), { depth: 12, multipv: 1, movetime: 900 });
    if (!document.body.contains(board.el)) return;
    const r = ch.move(E.uciToObj(a.lines[0].uci)); (r.captured ? SND.cap : SND.move)();
    board.setFen(ch.fen(), { last: r, marks: chessMarks(ch) }); busy = false;
    if (r.captured && Gm.goal === 'promote' && r.captured === 'p') return end(false, 'Your pawn is gone. Again.');
    if (r.captured && (r.captured === 'q' || r.captured === 'r')) return end(false, 'You lost your piece. Again.');
    if (ch.isDraw()) return end(false, 'A draw. Not good enough.');
  }});
  board.setFen(ch.fen(), {});
  engine();
  $('#rs').onclick = () => endgameView(Gm);
}

/* ---------------- versus ---------------- */
VIEWS.versus = () => {
  const lr = liveRec.get(), lrOn = lr && lr.phase === 'play' && lr.colors, lrWait = lr && !lrOn && lr.host && lr.link;
  main.innerHTML = `<h1 style="margin:8px 0 12px">Versus</h1>
  ${lrOn ? `<div class="card livebackc"><button class="coachcard" id="vBack"><span class="lbpic">${(() => { const os = lr.colors.w === lr.pid ? 'b' : 'w'; return avArt((lr.colors.avs || {})[os]) || letterAv(oppNick(lr)); })()}</span><div class="grow"><h3>Back to your game</h3><p class="small mute">${esc(oppNick(lr))} is waiting for you.</p></div></button></div>` : ''}
  ${lrWait ? `<div class="card livebackc"><button class="coachcard" id="vOpen"><span class="lbpic">${meAv()}</span><div class="grow"><h3>Your challenge is open</h3><p class="small mute">Tap to wait for your friend there.</p></div></button></div>` : ''}
  <div class="card vlv"><div class="row"><b class="grow">Your level: ${esc(levelWord(myLv()))}</b><b class="vlvn">${myLv()}</b></div><p class="small mute" style="margin:2px 0 0">Your rating. It goes up when you win and down when you lose, so games stay fair.</p></div>
  <div class="card"><button class="coachcard" id="vPass">${A.player('#c8102e').replace('class="av"','class="av" style="width:64px;height:64px"')}<div class="grow"><h3>Pass and play</h3><p class="small mute">Two players, one phone.</p></div></button></div>
  <div class="card"><button class="coachcard" id="vLive">${A.player('#3fb6ff').replace('class="av"','class="av" style="width:64px;height:64px"')}<div class="grow"><h3>Challenge a friend</h3><p class="small mute">Send a link. They tap it to play.</p></div></button></div>
  <div class="card"><button class="coachcard" id="vQuick">${A.player('#7fbf3f').replace('class="av"','class="av" style="width:64px;height:64px"')}<div class="grow"><h3>Quick match</h3><p class="small mute">Play someone near your level now.</p></div></button></div>
  <div class="card"><button class="coachcard" id="vTour">${A.player('#ffd23f').replace('class="av"','class="av" style="width:64px;height:64px"')}<div class="grow"><h3>${TOUR ? 'Your tournament' : 'Tournament'}</h3><p class="small mute">${TOUR ? 'Tap to go back to your bracket.' : '4 or 8 friends, one link.'}</p></div></button></div>
  ${S.versus.played ? `<p class="small mute">Record: ${S.versus.won} wins from ${S.versus.played} games.</p>` : ''}`;
  $('#vPass').onclick = passSetup;
  if ($('#vOpen')) $('#vOpen').onclick = () => resumeLive(liveRec.get());
  if ($('#vBack')) $('#vBack').onclick = () => resumeLive(liveRec.get());
  $('#vLive').onclick = liveMenu; $('#vQuick').onclick = quickMatch; $('#vTour').onclick = tourneySetup;
};
const WIN_CROWN = '<svg viewBox="0 0 100 60" aria-hidden="true"><defs><linearGradient id="wcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#b8860b"/></linearGradient></defs><path d="M10 52L4 14l24 18L50 4l22 28 24-18-6 38z" fill="url(#wcg)" stroke="#6b4a00" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="34" r="6" fill="#e63946" stroke="#6b4a00" stroke-width="2"/><circle cx="26" cy="40" r="4" fill="#3fb6ff" stroke="#6b4a00" stroke-width="2"/><circle cx="74" cy="40" r="4" fill="#3fb6ff" stroke="#6b4a00" stroke-width="2"/></svg>';
/* both players face to face before the first move; tap to skip */
function faceoff(w, b, tip){
  const el = document.createElement('div'); el.className = 'faceoff';
  el.innerHTML = `<div class="fo-side fo-w"><span class="fo-pic">${w.pic}</span><b>${esc(w.n)}</b><small>White</small>${w.lv ? `<em class="fo-lv">${esc(levelWord(w.lv))} level</em>` : ''}</div><div class="fo-vs">VS</div><div class="fo-side fo-b"><span class="fo-pic">${b.pic}</span><b>${esc(b.n)}</b><small>Black</small>${b.lv ? `<em class="fo-lv">${esc(levelWord(b.lv))} level</em>` : ''}</div><p class="fo-tip">${esc(tip || (w.n + ' moves first'))}</p>`;
  document.body.appendChild(el);
  let gone = false; const go = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 400); };
  el.onclick = go; setTimeout(go, 2800);
  try { tone(330, .12); setTimeout(() => tone(440, .12), 380); setTimeout(() => tone(660, .2), 760); } catch(e){}
}
/* pass and play: names, pictures, scene and board style, then the face-off */
const PASS = { p: null, place: null };
function passSetup(){
  const has3 = use3d(), P = has3 ? CB_3D.PLACES : {}, order = has3 ? CB_3D.PLACE_ORDER : [];
  if (!PASS.p) PASS.p = [{ n: S.nick || '', av: avArt(S.avatar) ? S.avatar : 'a0' }, { n: '', av: avArt(S.avatar) && S.avatar !== 'a0' ? 'a0' : 'a7' }];
  let place = PASS.place || pickedPlace() || 'night'; if (has3 && !P[place]) place = order[0];
  const card = (i) => `<div class="card pscard"><div class="row" style="gap:10px"><p class="pside">${i ? 'Black' : 'White<span>moves first</span>'}</p><input class="grow" id="psN${i}" maxlength="14" autocomplete="off" placeholder="Player ${i + 1}" value="${esc(PASS.p[i].n)}"></div>
    <div class="psavs" data-i="${i}">${AVS.map(k => `<button data-av="a${k}" aria-label="${A.PLAYERS[k].name}">${avArt('a' + k)}</button>`).join('')}</div></div>`;
  main.innerHTML = backHead('Pass and play', 'versus') + `${card(0)}${card(1)}` +
    (has3 ? `<p class="pslbl">Where you play</p><div class="strip pscroll psplace" id="psPlace">${[place, ...order.filter(id => id !== place)].map(id => `<button class="plc" data-p="${id}" aria-pressed="${id === place}"><img alt="" src="places/${id}.jpg?v=2" loading="lazy"><span>${plTwo(id)}</span></button>`).join('')}</div>
      <p class="pslbl">Board</p><div class="strip psbs" id="psBs">${styles3d().map(([k, l, d, a, b, f, pw, pb]) => `<button data-bs="${k}" aria-pressed="${(S.settings.board || 'pro') === k}"><img class="bsimg" src="boards/${k}.jpg" alt=""><b>${esc(l)}</b></button>`).join('')}</div>` : '') +
    `<button class="btn pink full psgo" id="psGo">Start the game</button>`;
  bindBack('versus');
  const paint = () => {
    for (const i of [0, 1]){ $$(`.psavs[data-i="${i}"] [data-av]`).forEach(b => { b.setAttribute('aria-pressed', b.dataset.av === PASS.p[i].av); b.classList.toggle('taken', b.dataset.av === PASS.p[1 - i].av); }); }
  };
  paint();
  $$('.psavs').forEach(row => row.onclick = (e) => { const b = e.target.closest('[data-av]'); if (!b) return; const i = +row.dataset.i;
    if (PASS.p[1 - i].av === b.dataset.av) PASS.p[1 - i].av = PASS.p[i].av; PASS.p[i].av = b.dataset.av; SND.tap && SND.tap(); paint(); });
  for (const i of [0, 1]) $('#psN' + i).oninput = (e) => { PASS.p[i].n = e.target.value; };
  if (has3){
    $$('#psPlace [data-p]').forEach(b => b.onclick = () => { place = PASS.place = b.dataset.p; $$('#psPlace [data-p]').forEach(x => x.setAttribute('aria-pressed', x === b)); SND.tap && SND.tap(); try { backdrop(place); } catch(e){} });
    $$('#psBs [data-bs]').forEach(b => b.onclick = () => { S.settings.board = b.dataset.bs; applySettings(); save(); $$('#psBs [data-bs]').forEach(x => x.setAttribute('aria-pressed', x === b)); SND.tap && SND.tap(); });
    try { backdrop(place); } catch(e){}
  }
  const start = () => {
    const nm = (i) => cleanNick(PASS.p[i].n || '') || ('Player ' + (i + 1));
    const w = { n: nm(0), av: PASS.p[0].av }, b = { n: nm(1), av: PASS.p[1].av };
    humanGame({ names:[w.n, b.n], avs:{ w: w.av, b: b.av }, local:true, venue: has3 ? place : null,
      rematch: () => { PASS.p.reverse(); start(); }, done: () => route('versus') });
    faceoff({ n: w.n, pic: avArt(w.av) }, { n: b.n, pic: avArt(b.av) });
  };
  $('#psGo').onclick = start;
}
/* A human vs human game. opts: {names:[w,b], local, mySide, net, done(result)} */
function humanGame(opts){
  const ch = new Chess(opts.fen || undefined);
  for (const m of (opts.moves || [])){ try { ch.move(m); } catch(e){ break; } }
  let over = false, drawAsked = false, drawSeen = 0;
  const lans = () => ch.history({ verbose:true }).map(m => m.lan);
  const mySide = opts.local ? null : opts.mySide;
  main.innerHTML = `${backHead(opts.title || 'Versus', 'versus')}
    <div class="row" id="topP"></div><div class="boardwrap" id="bw"></div><div class="row imm-bottom" id="botP"></div>
    <div class="movelist" id="ml"></div>
    <p class="small" id="netNote"></p><div class="row" id="taunts">${D.TAUNTS.map(t => `<button class="btn ghost sm" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="row" style="margin-top:8px;gap:8px">${opts.net ? '<button class="btn ghost grow" id="draw">Offer a draw</button>' : ''}<button class="btn ghost grow" id="resign">Resign</button></div>`;
  $('#backBtn').onclick = async () => { if (over || await confirmSheet(opts.leaveAsk || 'Leave this game?', 'Leave', 'Stay')){ const was = over;
    if (!was && opts.leaveResigns && opts.net){ opts.net.send({ moves: lans(), resign: mySide }); end(mySide === 'w' ? 'b' : 'w', 'You left', true); await new Promise(r => setTimeout(r, 400)); }
    over = true; opts.onLeave && opts.onLeave(was); route(opts.backTo || 'versus'); } };
  const orient = () => opts.local ? (S.settings.flip ? ch.turn() : 'w') : mySide;
  const face = (side) => !opts.local && side === opts.mySide ? meAv() : (avArt(opts.avs && opts.avs[side]) || (opts.net ? letterAv(opts.names[side === 'w' ? 0 : 1]) : A.player(side === 'w' ? '#fbf6ea' : '#2a2632')));
  const pl = (side) => `<div class="row" style="gap:8px;padding:4px 0"><span class="avw" style="width:36px;height:36px;border:2px solid var(--line)">${face(side)}</span><b class="grow">${esc(opts.names[side === 'w' ? 0 : 1])}</b>${ch.turn() === side && !over ? '<span class="tag">to move</span>' : ''}<span class="small mute" id="bub-${side}"></span></div>`;
  const board = new Board($('#bw'), { venue: opts.venue || pickedPlace() || 'night', captures: true, immersive: true, hud: hudOf('#topP', '#botP'), orient: orient(), movable: () => over ? null : opts.local ? ch.turn() : (ch.turn() === mySide ? mySide : null), dests: destsFn(() => ch), onMove: (f, t, p) => {
    let mv; try { mv = ch.move({ from:f, to:t, promotion:p || 'q' }); } catch(e){ return; }
    after(mv, true);
  }});
  const paint = (last) => {
    const o = orient(); board.setOrient(o);
    $('#topP').innerHTML = pl(o === 'w' ? 'b' : 'w'); $('#botP').innerHTML = pl(o);
    board.setFen(ch.fen(), { last, marks: chessMarks(ch) });
    $('#ml').innerHTML = ch.history().map((s,i) => `<span>${i%2===0 ? (i/2+1)+'.' : ''}${esc(s)}</span>`).join('');
  };
  const after = (mv, mine) => {
    (mv.captured ? SND.cap : SND.move)(); if (ch.inCheck()) SND.check();
    paint(mv);
    if (mine && opts.net) opts.net.send({ moves: lans() });
    if (opts.net && drawAsked && ch.history().length > drawSeen + 1){ drawAsked = false; const b = $('#draw'); if (b){ b.disabled = false; b.textContent = 'Offer a draw'; } }
    if (ch.isGameOver()) end(ch.isCheckmate() ? (ch.turn() === 'w' ? 'b' : 'w') : 'd', ch.isCheckmate() ? 'Checkmate' : 'Draw');
  };
  const end = (winner, why, quiet) => {
    if (over) return; over = true;
    const db = $('#draw'); if (db) db.disabled = true;
    S.versus.played++; if (!opts.local && winner === mySide) S.versus.won++;
    if (!opts.local && opts.oppLv) rateGame(opts.oppLv, winner === 'd' ? .5 : winner === mySide ? 1 : 0, 24);
    markActive(); save();
    if (!opts.local && winner === mySide) addRespect(30, 'versus win');
    opts.onEnd && opts.onEnd(winner);
    if (quiet) return;
    (winner === 'd' || opts.local || winner === mySide ? SND.win : SND.lose)();
    if (winner !== 'd' && (opts.local || winner === mySide)) confetti();
    paint(lastOf(ch));
    const wn = winner === 'd' ? null : opts.names[winner === 'w' ? 0 : 1];
    if (opts.done && opts.tourney){ setTimeout(() => opts.done(winner), 300); return; }
    const iWon = !opts.local && winner === mySide, canReview = !!opts.review && ch.history().length >= 6;
    const head = winner === 'd' ? 'Draw' : opts.local ? `${esc(wn)} wins!` : iWon ? 'You win!' : `${esc(wn)} wins`;
    sheet(`<div class="winbox${winner === 'd' ? ' draw' : ''}">${winner === 'd' ? `<div class="winpair"><span class="winpic sm">${face('w')}</span><span class="winpic sm">${face('b')}</span></div>` : `<div class="winpic"><i class="wincrown">${WIN_CROWN}</i>${face(winner)}</div>`}<h2>${head}</h2><p class="mute">${esc(why)}.</p>${opts.endNote ? `<p class="tendnote">${esc(opts.endNote(winner))}</p>` : ''}</div>
      ${canReview ? '<button class="btn pink full" data-a="rv" style="margin-top:14px">See your big moments</button>' : ''}
      <div class="row" style="margin-top:${canReview ? 8 : 14}px;gap:8px"><button class="btn ${opts.endNote ? 'pink' : 'ghost'} grow" data-a="x">${opts.endNote ? 'Back to the bracket' : 'Done'}</button>${opts.rematch ? `<button class="btn ${canReview ? 'ghost' : 'pink'} grow" data-a="r">Rematch</button>` : ''}</div>${opts.again ? '<button class="btn ghost full" data-a="g" style="margin-top:8px">Challenge someone else</button>' : ''}`,
      (el, close) => { const rvb = el.querySelector('[data-a=rv]'); if (rvb) rvb.onclick = () => { close(); opts.review(lans(), mySide); }; el.querySelector('[data-a=x]').onclick = () => { close(); opts.done ? opts.done(winner) : route('versus'); }; const r = el.querySelector('[data-a=r]'); if (r) r.onclick = () => { close(); opts.rematch(); };
        const g = el.querySelector('[data-a=g]'); if (g) g.onclick = () => { close(); opts.again(); }; });
  };
  $('#resign').onclick = async () => {
    if (over) return;
    const side = opts.local ? ch.turn() : mySide;
    if (!await confirmSheet(opts.local ? `${opts.names[side === 'w' ? 0 : 1]}, resign?` : 'Resign this game?', 'Resign', 'Keep playing')) return;
    if (opts.net) opts.net.send({ moves: lans(), resign: side });
    end(side === 'w' ? 'b' : 'w', opts.local ? `${opts.names[side === 'w' ? 0 : 1]} resigned` : 'You resigned');
  };
  if ($('#draw')) $('#draw').onclick = async () => {
    if (over || drawAsked) return;
    if (!await confirmSheet(`Offer ${opts.names[mySide === 'w' ? 1 : 0]} a draw?`, 'Offer a draw', 'Keep playing')) return;
    if (over) return;
    drawAsked = true; drawSeen = ch.history().length; opts.net.ping({ moves: lans(), draw: 'offer' });
    const b = $('#draw'); b.disabled = true; b.textContent = 'Draw offered';
  };
  $('#taunts').onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; const side = opts.local ? ch.turn() : mySide; showTaunt(side, b.dataset.t); if (opts.net) opts.net.taunt(b.dataset.t); };
  const showTaunt = (side, t) => { const el = $('#bub-' + side); if (el){ el.textContent = '"' + t + '"'; tone(520, .06); setTimeout(() => { if (el.textContent === '"' + t + '"') el.textContent = ''; }, 3000); } };
  paint();
  /* network hooks */
  if (opts.net){
    const oppSide = mySide === 'w' ? 'b' : 'w', oppName = () => opts.names[oppSide === 'w' ? 0 : 1];
    let drawSheet = false;
    opts.net.onState = (st) => {
      if (over || !st || !Array.isArray(st.moves)) return;
      const mine = lans();
      if (st.moves.length < mine.length) { opts.net.send({ moves: mine }); return; }
      for (let i=0;i<mine.length;i++) if (mine[i] !== st.moves[i]) return;
      if (st.moves.length > mine.length){
        const t = new Chess();
        try { for (const m of st.moves) t.move(m); } catch(e){ return; }
        let last = null;
        for (const m of st.moves.slice(mine.length)){ try { last = ch.move(m); } catch(e){ break; } }
        if (last) after(last, false);
        opts.net.seen && opts.net.seen(lans());
        if (over) return;
      }
      if (st.resign === oppSide) return end(mySide, `${oppName()} resigned`);
      if (st.abandon === mySide) return end(oppSide, `You were away too long, so ${oppName()} took the win`);
      if (st.draw === 'yes' && drawAsked) return end('d', 'Draw agreed');
      if (st.draw === 'no' && drawAsked){ toast(`${oppName()} wants to keep playing`); const b = $('#draw'); if (b) b.textContent = 'Offer a draw'; }
      if (st.draw === 'offer' && !drawSheet){ drawSheet = true;
        sheet(`<h2>${esc(oppName())} offers a draw</h2><p class="mute">A draw ends the game with no winner.</p><div class="row" style="margin-top:14px;gap:8px"><button class="btn ghost grow" data-a="n">Keep playing</button><button class="btn pink grow" data-a="y">Take the draw</button></div>`,
          (el, close) => { el.querySelector('[data-a=n]').onclick = () => { drawSheet = false; close(); opts.net.ping({ moves: lans(), draw: 'no' }); };
            el.querySelector('[data-a=y]').onclick = () => { drawSheet = false; close(); if (over) return; opts.net.send({ moves: lans(), draw: 'yes' }); end('d', 'Draw agreed'); }; }); }
    };
    opts.net.onTaunt = (t) => showTaunt(mySide === 'w' ? 'b' : 'w', t);
    const note = (h) => { const n = $('#netNote'); if (n) n.innerHTML = h; };
    opts.net.onGone = () => { if (!over) note(`${esc(oppName())} stepped away. Waiting for them to come back.`); };
    opts.net.onAway = () => { if (over) return; const away = opts.net.away ? opts.net.away() : 0;
      const nn = $('#netNote'); if (!nn) return;
      if (away < 60000){ if (!nn.textContent) opts.net.onGone(); return; }
      if ($('#claimWin')) return;
      note(`${esc(oppName())} has been gone a minute. <button class="btn pink sm" id="claimWin" style="margin-left:6px;padding:4px 12px;min-height:0">Take the win</button>`);
      $('#claimWin').onclick = () => { if (over) return; opts.net.send({ moves: lans(), abandon: oppSide }); end(mySide, `${oppName()} left the game`); note(''); }; };
    opts.net.onBack = () => { if (!over) note(''); };
    opts.net.onNet = (up) => { if (!over) note(up ? '' : 'Your connection dropped. Reconnecting...'); };
  }
}

/* live play through the room capability */
function needNick(then){
  if (S.nick) return then();
  profileSheet(then);
}
/* your picture: one of the drawn ones (that's what other players see) and, if you like, a photo that stays on this phone */
const AVS = [0, 1, 2, 3, 4, 5, 6, 7];
/* a player who never picked a picture: the first letter of their name on a colored circle */
function letterAv(name){ const n = String(name || '?'), cols = ['#3f7fd8', '#7a4fd0', '#1f9a7a', '#d8673f', '#c8102e', '#2f8f3f'];
  let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `<svg class="av" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="${cols[h % cols.length]}" stroke="#f5c84c" stroke-width="4"/><text x="50" y="66" text-anchor="middle" font-family="Rubik,sans-serif" font-weight="900" font-size="46" fill="#fff">${esc(n.trim().charAt(0).toUpperCase() || '?')}</text></svg>`; }
function avArt(id){ const m = /^a(\d{1,2})$/.exec(String(id || '')); return m && A.PLAYERS[+m[1]] ? A.playerAv(+m[1]) : ''; }
function okPhoto(u){ return typeof u === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(u) ? u : ''; }
function meAv(){ const ph = okPhoto(S.photo); return ph ? `<img class="av avph" src="${ph}" alt="">` : (avArt(S.avatar) || (S.nick ? letterAv(S.nick) : A.player('#c8102e'))); }
function profileSheet(then, head){
  let pick = avArt(S.avatar) ? S.avatar : 'a0', photo = okPhoto(S.photo);
  sheet(`<h2>${esc(head || 'Your name and picture')}</h2>${head ? '<p class="mute" style="margin:2px 0 0">Type a name and you are in.</p>' : ''}<div class="pfnow" id="pfNow"></div>
    <label class="small mute" for="pfN" style="display:block;margin-top:10px">Street name</label><input id="pfN" maxlength="16" placeholder="Street name" autocomplete="off" value="${esc(S.nick)}">
    <p class="setlbl">Pick your picture</p><div class="avgrid">${AVS.map((_, i) => `<button data-av="a${i}" aria-label="${A.PLAYERS[i].name}"><span class="avpic">${avArt('a' + i)}</span><b>${A.PLAYERS[i].name}</b></button>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn ghost grow" id="pfPh">Use a photo</button><button class="btn ghost" id="pfNo">No photo</button></div><input type="file" accept="image/*" id="pfFile" hidden>
    <p class="small mute" style="margin-top:8px">Other players see the picture you pick. Your photo stays on this phone.</p>
    <button class="btn pink full" id="pfOk" style="margin-top:12px">Save</button>`, (el, close) => {
    const paint = () => { $('#pfNow', el).innerHTML = `<div class="avw lg">${photo ? `<img class="av avph" src="${photo}" alt="">` : avArt(pick)}</div>`; $$('[data-av]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.av === pick)); $('#pfNo', el).hidden = !photo; };
    paint();
    $$('[data-av]', el).forEach(b => b.onclick = () => { pick = b.dataset.av; paint(); });
    const f = $('#pfFile', el);
    $('#pfPh', el).onclick = () => f.click();
    $('#pfNo', el).onclick = () => { photo = ''; paint(); };
    f.onchange = () => { const file = f.files && f.files[0]; if (!file) return; const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { const z = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 160;
        c.getContext('2d').drawImage(img, (img.naturalWidth - z) / 2, (img.naturalHeight - z) / 2, z, z, 0, 0, 160, 160); photo = okPhoto(c.toDataURL('image/jpeg', .82)); URL.revokeObjectURL(url); paint(); };
      img.onerror = () => { URL.revokeObjectURL(url); toast('That picture would not open. Try another.'); };
      img.src = url; };
    $('#pfOk', el).onclick = () => { const v = cleanNick($('#pfN', el).value); if (!v){ $('#pfN', el).focus(); toast('Add a street name first.'); return; }
      S.nick = v; S.avatar = pick; S.photo = photo; save(); boardSync(); close(); then ? then() : route(cur.tab); };
    if (head) setTimeout(() => { const n = $('#pfN', el); n && n.focus(); }, 350);
  });
}
function noRoom(){
  sheet(`<h3>Live play isn't available here</h3><p class="mute">${self.claude && claude.use ? 'Live games work when this page is open in Claude and shared with your friend as a Contributor. Until then, try Pass and play.' : 'Chess Bully could not reach the game server. Check your connection and try again, or try Pass and play.'}</p><button class="btn pink full" style="margin-top:12px" data-x>Got it</button>`, (el, close) => { el.querySelector('[data-x]').onclick = close; });
}
const newCode = () => Array.from({length:4}, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random()*24)]).join('');
const SHARE_BASE = /(^|\.)chess-bully\.vercel\.app$/.test(location.hostname) ? location.origin + '/' : 'https://chess-bully.vercel.app/';
const challengeLink = (code) => SHARE_BASE + '?c=' + code + (S.nick ? '&from=' + encodeURIComponent(S.nick) : '');
const CHALLENGE_LINES = ['Think you can beat me at Chess Bully? Tap to play.', 'I will wash you at chess. Tap to play me on Chess Bully.', 'You vs me. Chess Bully. Tap if you are not scared.'];
/* opens the iPhone share sheet right from the tap (it needs the tap), or copies the link */
function shareChallenge(code){
  const url = challengeLink(code), text = pick(CHALLENGE_LINES);
  if (navigator.share){ return navigator.share({ title: 'Chess Bully', text, url }).then(() => true, (e) => e && e.name === 'AbortError' ? false : copyChallenge(url, text)); }
  return copyChallenge(url, text);
}
function copyChallenge(url, text){
  const t = text + ' ' + url;
  return (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { toast('Link copied. Paste it in a text.'); return true; }, () => { prompt('Copy this and text it to your friend:', t); return true; });
}
function challenge(){ const code = newCode(); shareChallenge(code).then(ok => { if (ok) liveGame(code, true, false, { link: true }); }); }
function liveMenu(){
  if (!CAP.room) return noRoom();
  needNick(() => {
    main.innerHTML = backHead('Challenge a friend', 'versus') + `<div class="card chcard"><div class="chpics"><span class="chpic">${meAv()}</span><b class="chvs">VS</b><span class="chpic who">?</span></div>
      <h2>Who wants smoke?</h2><p class="mute">Send a link by text. They tap it, type a name, and you play.</p>
      <button class="btn pink full chgo" id="chGo">${A.icon('versus')} Challenge a friend</button><button class="btn ghost full" id="chCopy" style="margin-top:8px">Copy the link instead</button></div>
      <details class="chcode"><summary>Got a game code?</summary><div class="row" style="gap:8px;margin-top:8px"><input id="code" maxlength="4" placeholder="CODE" autocomplete="off" style="text-transform:uppercase;letter-spacing:4px;font:20px Bungee,sans-serif;text-align:center"><button class="btn" id="jn">Join</button></div></details>`;
    bindBack('versus');
    $('#chGo').onclick = challenge;
    $('#chCopy').onclick = () => { const code = newCode(); copyChallenge(challengeLink(code), pick(CHALLENGE_LINES)).then(() => liveGame(code, true, false, { link: true })); };
    $('#jn').onclick = () => { const code = $('#code').value.trim().toUpperCase(); if (/^[A-Z]{4}$/.test(code)) liveGame(code, false); else toast('Codes are 4 letters'); };
  });
}
/* someone tapped a challenge link: a name if it's their first time, then straight into the game */
function joinFromLink(code, from){
  let tries = 0;
  const go = () => {
    if (!CAP.room){ if (++tries < 40) return setTimeout(go, 250); return noRoom(); }
    const run = () => liveGame(code, false, false, { from });
    if (S.nick) run(); else profileSheet(run, from ? `${from} challenged you` : 'You got challenged');
  };
  go();
}
/* the friend game this phone is in, kept so a reload, a sleeping phone or a closed tab can go straight back to it */
const LIVE_KEY = 'chessbully.preview6.live';
const liveRec = {
  get(){ try { const r = JSON.parse(localStorage.getItem(LIVE_KEY) || 'null'); if (!r || !/^[A-Z0-9]{4,24}$/i.test(r.code || '') || !/^p[a-z0-9]{12}$/.test(r.pid || '')) return null;
    return Date.now() - (r.t || 0) < (r.phase === 'play' ? 12 * 3600e3 : 30 * 60e3) ? r : null; } catch(e){ return null; } },
  set(r){ try { if (r){ r.t = Date.now(); localStorage.setItem(LIVE_KEY, JSON.stringify(r)); } else localStorage.removeItem(LIVE_KEY); } catch(e){} },
  patch(code, o){ const r = liveRec.get(); if (r && r.code === code) liveRec.set(Object.assign(r, o)); }
};
const newPid = () => 'p' + sbSecret().slice(0, 12);
const oppNick = (r) => { if (!r || !r.colors) return 'your friend'; const side = r.colors.w === r.pid ? 'b' : 'w'; return cleanNick(String((r.colors.nicks || {})[side] || '')) || 'your friend'; };
function resumeLive(r){
  if (!r) return route('versus');
  let tries = 0;
  const go = () => { if (!CAP.room){ if (++tries < 40) return setTimeout(go, 250); return noRoom(); } liveGame(r.code, r.host, r.quick, { resume: r, link: r.link, from: r.from }); };
  go();
}
async function liveGame(code, host, quick, info){
  info = info || {};
  const TI = info.tour, back = info.resume && info.resume.code === code ? info.resume : null;
  const old = back || (() => { const r = liveRec.get(); return r && r.code === code ? r : null; })();
  const pid = old ? old.pid : newPid();
  if (!TI) liveRec.set(Object.assign(old || {}, { code, pid, host: !!host, quick: !!quick, link: !!info.link, from: info.from || '', phase: old && old.phase === 'play' ? 'play' : 'wait' }));
  const waitTxt = back && back.phase === 'play' ? `Getting you back in your game with ${oppNick(back)}` : info.wait || (host ? (info.link ? 'Waiting for your friend to tap the link' : 'Waiting for your opponent') : info.from ? `Joining ${cleanNick(info.from) || 'your friend'}'s game` : 'Joining');
  const showLink = host && info.link && !(back && back.phase === 'play'), showPics = showLink || (info.rematch && !(back && back.phase === 'play'));
  main.innerHTML = backHead(TI ? 'Tournament' : quick ? 'Quick match' : 'Challenge a friend', 'versus') + `<div class="card chwait" style="text-align:center">${TI ? `<p class="tround">${esc(TI.round)}</p><div class="chpics"><span class="chpic">${meAv()}</span><b class="chvs">VS</b><span class="chpic who">?</span></div>` : ''}${showPics ? `<div class="chpics"><span class="chpic">${meAv()}</span><b class="chvs">VS</b><span class="chpic who">?</span></div>` : ''}${quick || TI || info.link || info.from || info.rematch || back ? '' : `<p class="small mute">Game code</p><p style="font:44px Bungee,sans-serif;letter-spacing:8px;margin:4px 0">${esc(code)}</p>`}<p class="load" style="justify-content:center"><span class="spin"></span> ${esc(waitTxt)}...</p>${TI ? '<p class="small">Your game starts as soon as they open it.</p>' : ''}<p class="small" id="chNote" style="font-weight:700"></p>
    ${showLink ? `<p class="small mute">The game starts when they tap it. You can leave this screen and come back.</p><button class="btn pink full" id="chAgain" style="margin-top:10px">Send the link again</button><p class="small mute" style="margin-top:10px">Or they can type code <b>${esc(code)}</b> in Challenge a friend.</p>` : ''}</div>`;
  if (TI) $('#backBtn').onclick = () => { TI.back(true); route('tour'); }; else $('#backBtn').onclick = () => { liveRec.set(null); route('versus'); };
  if ($('#chAgain')) $('#chAgain').onclick = () => shareChallenge(code);
  let rm;
  try { rm = await CAP.room.join('cb-' + code.toLowerCase(), pid); } catch(e){ toast('Could not open that game. Try again.'); if (TI){ TI.back(true); return route('tour'); } return route('versus'); }
  if (TI && (!TOUR || TOUR.gk !== code)){ rm.leave().catch(()=>{}); return; }
  if (!$('.chwait')){ rm.leave().catch(()=>{}); return; }
  const keep = !TI && !!rm.me;
  if (!TI && !keep) liveRec.set(null);
  let started = false, colors = null, heard = false, resend = null, beat = null, theirLen = -1, lastHeard = Date.now(), awaySince = 0, finished = false;
  const unsub = [];
  const myPeer = () => rm.me || (rm.peers().find(p => p.sameTab) || {}).peer;
  const leave = () => { if (started && !finished && keep && liveRec.get()) setTimeout(() => toast(`Your game is still on. Tap Versus to get back to it.`), 300); clearInterval(resend); clearInterval(beat); unsub.forEach(u => { try{ u(); }catch(e){} }); rm.leave().catch(()=>{}); };
  cur.cleanup = leave;
  let lastSt = { moves: (back && Array.isArray(back.moves)) ? back.moves : [] };
  const net = {
    send: (st) => { lastSt = st; if (keep && !finished) liveRec.patch(code, { moves: st.moves }); return rm.emit('state', Object.assign({ colors }, st)).catch(()=>{}); },
    seen: (moves) => { if (moves.length > (lastSt.moves || []).length){ lastSt = { moves }; if (keep && !finished) liveRec.patch(code, { moves }); } },
    ping: (extra) => rm.emit('state', Object.assign({ colors, moves: lastSt.moves }, extra)).catch(()=>{}),
    taunt: (t) => rm.emit('emote', { t: String(t).slice(0,30) }).catch(()=>{}),
    finish: () => { finished = true; if (keep) liveRec.set(null); [1500, 4000].forEach(ms => setTimeout(() => rm.emit('state', Object.assign({ colors }, lastSt)).catch(()=>{}), ms)); },
    away: () => awaySince ? Date.now() - awaySince : 0
  };
  const begin = (cols, moves) => {
    if (started) return; started = true; colors = cols;
    const mySide = cols.w === myPeer() ? 'w' : 'b';
    if (keep) liveRec.patch(code, { phase: 'play', colors: cols, moves: moves || [] });
    const nk = (side) => cleanNick(String((cols.nicks || {})[side] || '')) || (side === 'w' ? 'White' : 'Black');
    const avs = { w: String((cols.avs || {}).w || ''), b: String((cols.avs || {}).b || '') };
    const lvs = cols.lv && typeof cols.lv === 'object' ? { w: lvOf(cols.lv.w), b: lvOf(cols.lv.b) } : null, oppLv = lvs ? lvs[mySide === 'w' ? 'b' : 'w'] : 0;
    if (TI) humanGame({ names:[nk('w'), nk('b')], avs, mySide, net, oppLv, title: TI.round, onLeave: (was) => { if (!was) TI.forfeit(); TI.back(); leave(); }, backTo: 'tour',
      leaveAsk: 'Leave this game? You will be out of the tournament.', onEnd: (w) => TI.result(w, mySide),
      endNote: (w) => w === 'd' ? 'A draw. You play again with fresh colors.' : w === mySide ? 'You move on in the bracket.' : 'You are out of the tournament. Stay and watch who wins.',
      done: () => { TI.back(); leave(); route('tour'); } });
    else humanGame({ names:[nk('w'), nk('b')], avs, mySide, net, oppLv, moves, title: quick ? 'Quick match' : 'Live game', onLeave: leave, leaveAsk: 'Leave this game? It counts as a loss.', leaveResigns: true,
      onEnd: () => net.finish(),
      done: () => { leave(); route('versus'); },
      rematch: () => { const c2 = newCode(); rm.emit('state', { rematch: c2 }).catch(()=>{}).then(() => { leave(); liveGame(c2, true, false, { rematch: true, white: mySide === 'b', wait: `Waiting for ${nk(mySide === 'w' ? 'b' : 'w')} to say yes` }); }); },
      again: () => { leave(); challenge(); },
      review: (mv, side) => { leave(); reviewHuman(mv, side, () => route('versus')); } });
    cur.cleanup = leave;
    const opp = mySide === 'w' ? 'b' : 'w', pic = (side) => side === mySide ? meAv() : (avArt(avs[side]) || letterAv(nk(side)));
    if (moves && moves.length) setTimeout(() => { if (!finished) toast(`Back in your game with ${nk(opp)}`); }, 900);
    else faceoff({ n: nk('w'), pic: pic('w'), lv: lvs && lvs.w }, { n: nk('b'), pic: pic('b'), lv: lvs && lvs.b }, host && !quick ? `${nk(opp)} is in. ${mySide === 'w' ? 'You move first.' : nk('w') + ' moves first.'}` : mySide === 'w' ? 'You move first' : nk('w') + ' moves first');
    if (!host || (moves && moves.length)) net.send({ moves: lastSt.moves });
    // keep the two phones in step: if they haven't got my last move, send it again; notice when they've gone quiet
    beat = setInterval(() => {
      if (finished) return clearInterval(beat);
      const oppPeer = colors.w === myPeer() ? colors.b : colors.w, here = rm.peers().some(p => p.peer === oppPeer);
      if (here) lastHeard = Date.now();
      if (!here && Date.now() - lastHeard > 8000){ if (!awaySince){ awaySince = lastHeard; net.onGone && net.onGone(); } else net.onAway && net.onAway(); }
      if (theirLen < (lastSt.moves || []).length || lastSt.resign) net.send(lastSt);
    }, 3000);
  };
  // back from a reload or a closed tab: go straight to the board
  if (back && back.phase === 'play' && back.colors && (back.colors.w === pid || back.colors.b === pid)) begin(back.colors, lastSt.moves);
  unsub.push(rm.on('state', (msg) => {
    if (msg.sameTab) return;
    const d = (msg.data && typeof msg.data === 'object') ? msg.data : {};
    if (d.rematch) return askRematch(msg);
    if (d.nope && host && !started){ const n = $('#chNote'); if (n) n.textContent = 'They said not now. Maybe next time.'; const ld = $('.chwait .load'); if (ld) ld.remove(); return; }
    const me = myPeer();
    if (!started && !host && d.colors && (d.colors.w === me || d.colors.b === me) && (d.colors.w === msg.peer || d.colors.b === msg.peer)) begin(d.colors, []);
    if (!started && d.colors && d.colors.w && d.colors.b && d.colors.w !== me && d.colors.b !== me){ const n = $('#chNote'); if (n) n.textContent = 'This game already started with someone else. Ask for a new link.'; }
    if (started && colors && (msg.peer === colors.w || msg.peer === colors.b)){
      heard = true; lastHeard = Date.now(); if (Array.isArray(d.moves)) theirLen = d.moves.length;
      if (awaySince){ awaySince = 0; net.onBack && net.onBack(); }
      net.onState && net.onState(d);
    }
  }));
  const askRematch = (msg) => {
    if (msg.sameTab || !started || !colors || (msg.peer !== colors.w && msg.peer !== colors.b)) return;
    const c2 = String((msg.data || {}).rematch || ''); if (!/^[A-Z]{4}$/.test(c2)) return;
    const who = cleanNick(String((colors.nicks || {})[colors.w === msg.peer ? 'w' : 'b'] || '')) || 'Your opponent';
    sheet(`<h2>${esc(who)} wants a rematch</h2><div class="row" style="margin-top:14px;gap:8px"><button class="btn ghost grow" data-a="n">Not now</button><button class="btn pink grow" data-a="y">Run it back</button></div>`,
      (el, close) => { el.querySelector('[data-a=n]').onclick = () => { close(); CAP.room.join('cb-' + c2.toLowerCase()).then(r => { r.emit('state', { nope: true }).catch(()=>{}); setTimeout(() => r.leave().catch(()=>{}), 2500); }).catch(()=>{}); };
        el.querySelector('[data-a=y]').onclick = () => { $$('.ov').forEach(o => o.remove()); leave(); liveGame(c2, false, false, { rematch: true, from: who }); }; });
  };
  unsub.push(rm.on('emote', (msg) => { if (!msg.sameTab && started && net.onTaunt && colors && (msg.peer === colors.w || msg.peer === colors.b)) net.onTaunt(String((msg.data||{}).t || '').slice(0,30)); }));
  // the guest waits a while and the host isn't there: say so plainly
  if (!host && !TI){ const nt = setTimeout(() => { const n = $('#chNote'); if (!started && n && !n.textContent) n.textContent = `${cleanNick(info.from) || 'Your friend'} isn't on the game screen right now. The game starts as soon as they open Chess Bully.`; }, 12000); unsub.push(() => clearTimeout(nt)); }
  if (rm.onUp) unsub.push(rm.onUp(() => { if (started){ net.onNet && net.onNet(true); net.send(lastSt); } else rm.presence({ nick: S.nick, ready: true, av: avArt(S.avatar) ? S.avatar : '', lv: myLv() }).catch(()=>{}); }));
  unsub.push(rm.onPeers((ch) => {
    const me = myPeer();
    if (host && !started && me){
      const opp = ch.peers.find(p => !p.sameTab && p.peer !== me && p.kind === 'viewer' && p.presence && p.presence.ready);
      if (opp){
        const hostWhite = typeof info.white === 'boolean' ? info.white : Math.random() < .5;
        const cols = { w: hostWhite ? me : opp.peer, b: hostWhite ? opp.peer : me, nicks: {} };
        cols.nicks[hostWhite ? 'w' : 'b'] = S.nick; cols.nicks[hostWhite ? 'b' : 'w'] = cleanNick(String(opp.presence.nick || '')) || 'Friend';
        cols.avs = {}; cols.avs[hostWhite ? 'w' : 'b'] = avArt(S.avatar) ? S.avatar : ''; cols.avs[hostWhite ? 'b' : 'w'] = avArt(opp.presence.av) ? opp.presence.av : '';
        cols.lv = {}; cols.lv[hostWhite ? 'w' : 'b'] = myLv(); cols.lv[hostWhite ? 'b' : 'w'] = lvOf(opp.presence.lv);
        begin(cols, []);
        net.send({ moves: [] });
        resend = setInterval(() => { if (heard) clearInterval(resend); else net.send(lastSt); }, 2000);
      }
    }
    if (started && colors){
      const oppPeer = colors.w === me ? colors.b : colors.w;
      if (ch.joined.some(p => !p.sameTab && p.peer !== oppPeer && p.peer !== me)) net.ping({});
      if (ch.joined.some(p => p.peer === oppPeer)){ lastHeard = Date.now(); if (awaySince){ awaySince = 0; net.onBack && net.onBack(); } net.send(lastSt); }
    }
  }, () => { if (started) net.onNet && net.onNet(false); else toast('Lost the connection. Trying again.'); }));
  rm.presence({ nick: S.nick, ready: true, av: avArt(S.avatar) ? S.avatar : '', lv: myLv() }).catch(()=>{});
}
let QM_SID = null;
async function quickMatch(){
  if (!CAP.room) return noRoom();
  needNick(() => {
    main.innerHTML = backHead('Quick match', 'versus') + `<div class="card chwait" style="text-align:center"><div class="chpics"><span class="chpic">${meAv()}</span><b class="chvs">VS</b><span class="chpic who">?</span></div><p class="load" style="justify-content:center"><span class="spin"></span> Looking for someone to play...</p><p class="small" id="qmN" style="font-weight:700">Checking who's online</p><div id="qmAlt"></div></div>`;
    bindBack('versus');
    const r = CAP.room; let done = false;
    // nobody after 15 seconds: keep looking, but offer a coach or a friend so nobody waits forever
    const altT = setTimeout(() => { if (done || !$('#qmAlt')) return;
      $('#qmAlt').innerHTML = `<p style="margin:12px 0 8px;font-weight:700">Nobody's free right now. I'll keep looking while you wait, or:</p><div class="row"><button class="btn ghost grow" id="qmFriend">Challenge a friend</button><button class="btn pink grow" id="qmCoach">Play a rival</button></div>`;
      $('#qmFriend').onclick = () => { SND.tap && SND.tap(); cur.cleanup && cur.cleanup(); liveMenu(); };
      $('#qmCoach').onclick = () => { SND.tap && SND.tap(); cur.cleanup && cur.cleanup(); route('home'); }; }, 15000);
    const sid = Math.random().toString(36).slice(2, 10); QM_SID = sid;
    r.presence({ seek: { nick: S.nick, t: Date.now(), sid, lv: myLv() } }).catch(()=>{});
    const codeFor = (x, y) => { const [lo, hi] = x < y ? [x, y] : [y, x]; return { lo, code: ('q' + lo.slice(0,9) + hi.slice(0,9)).toLowerCase().replace(/[^a-z0-9]/g, '') }; };
    const go = (meP, otherPeer, otherSid) => {
      done = true; clearTimeout(altT); off();
      const { lo, code } = codeFor(meP, otherPeer);
      r.presence({ seek: { nick: S.nick, t: Date.now(), sid, lv: myLv(), with: otherPeer, withSid: otherSid } }).catch(()=>{});
      setTimeout(() => { if (QM_SID === sid) r.presence({ seek: null }).catch(()=>{}); }, 8000);
      liveGame(code.toUpperCase(), lo === meP, true);
    };
    const off = r.onPeers((ch) => {
      if (done) return;
      const meP = (ch.peers.find(p => p.sameTab) || {}).peer; if (!meP) return;
      const seekOf = (p) => p.presence && p.presence.seek && typeof p.presence.seek === 'object' ? p.presence.seek : null;
      const asked = ch.peers.find(p => !p.sameTab && seekOf(p) && seekOf(p).with === meP && seekOf(p).withSid === sid);
      if (asked) return go(meP, asked.peer, seekOf(asked).sid);
      // line everyone up by level, so each pair is the two closest levels looking right now
      const seekers = ch.peers.filter(p => p.kind === 'viewer' && seekOf(p) && !seekOf(p).with).sort((a,b) => lvOf(seekOf(a).lv) - lvOf(seekOf(b).lv) || (a.peer < b.peer ? -1 : 1));
      const n = $('#qmN'); if (n) n.textContent = `${Math.max(0, seekers.length - 1)} other ${seekers.length === 2 ? 'player' : 'players'} looking right now`;
      const idx = seekers.findIndex(p => p.peer === meP);
      if (idx < 0) return;
      const other = seekers[idx % 2 === 0 ? idx + 1 : idx - 1]; if (!other) return;
      go(meP, other.peer, seekOf(other).sid);
    });
    cur.cleanup = () => { clearTimeout(altT); off(); r.presence({ seek: null }).catch(()=>{}); };
  });
}

/* ---------------- tournament: an online bracket, everyone on their own phone ---------------- */
/* The host's phone (or, if the host drops, the first player still here) keeps the bracket and sends it to everyone.
   Each game is a normal live game between two phones. Winners move on by themselves. */
let TOUR = null, TOUR_NOSHOW = 90000;
const TOUR_LINES = ['Chess Bully tournament. Tap to get in the bracket.', 'Bracket is open. Tap to play in my Chess Bully tournament.', 'Winner gets the crown. Tap to join my Chess Bully bracket.'];
const tourLinkOf = (code) => SHARE_BASE + '?t=' + code + (S.nick ? '&from=' + encodeURIComponent(S.nick) : '');
const myAvId = () => avArt(S.avatar) ? S.avatar : '';
function tourShare(code){
  const url = tourLinkOf(code), text = pick(TOUR_LINES);
  if (navigator.share) return navigator.share({ title: 'Chess Bully', text, url }).then(() => true, (e) => e && e.name === 'AbortError' ? false : copyChallenge(url, text));
  return copyChallenge(url, text);
}
const tourMin = (size) => size / 2 + 1;
const tourRoundName = (T, ri) => { const left = T.size / Math.pow(2, ri); return left === 2 ? 'Final' : left === 4 ? 'Semifinal' : 'Quarterfinal'; };
function tourneySetup(){
  if (TOUR) return route('tour');
  if (!CAP.room) return noRoom();
  needNick(() => {
    let size = 4;
    const draw = () => {
      main.innerHTML = backHead('Tournament', 'versus') + `<div class="card chcard tsetup"><div class="tcup">${A.icon('trophy')}</div>
        <h2>Run a bracket</h2><p class="mute">Send one link. Friends tap it, type a name and pick a picture. Everyone plays on their own phone, and winners move on until one gets the crown.</p>
        <p class="setlbl">How many players?</p><div class="seg" id="nSeg">${[4, 8].map(k => `<button data-n="${k}" aria-pressed="${k === size}">${k} players</button>`).join('')}</div>
        <button class="btn pink full chgo" id="tGo" style="margin-top:14px">${A.icon('versus')} Send the invite link</button><button class="btn ghost full" id="tCopy" style="margin-top:8px">Copy the link instead</button></div>`;
      bindBack('versus');
      $$('#nSeg button').forEach(b => b.onclick = () => { size = +b.dataset.n; draw(); });
      $('#tGo').onclick = () => { const code = newCode(); tourShare(code).then(ok => { if (ok) tourOpen(code, true, size); }); };
      $('#tCopy').onclick = () => { const code = newCode(); copyChallenge(tourLinkOf(code), pick(TOUR_LINES)).then(() => tourOpen(code, true, size)); };
    };
    draw();
  });
}
/* someone tapped a tournament link */
function joinTourFromLink(code, from){
  let tries = 0;
  const go = () => {
    if (!CAP.room){ if (++tries < 40) return setTimeout(go, 250); return noRoom(); }
    const run = () => tourOpen(code, false, 0, from);
    if (S.nick) run(); else profileSheet(run, from ? `${from} invited you to a tournament` : 'You got invited to a tournament');
  };
  go();
}
function tourLeave(){
  const Tr = TOUR; if (!Tr) return; TOUR = null;
  clearInterval(Tr.tickT); clearInterval(Tr.sendT);
  Tr.unsub.forEach(u => { try { u(); } catch(e){} });
  Tr.rm.leave().catch(() => {});
}
async function tourOpen(code, isHost, size, from){
  if (TOUR && TOUR.code === code) return route('tour');
  tourLeave();
  main.innerHTML = backHead('Tournament', 'versus') + `<div class="card chwait" style="text-align:center"><p class="load" style="justify-content:center"><span class="spin"></span> ${isHost ? 'Opening your bracket' : `Joining ${esc(cleanNick(from) || 'your friend')}'s bracket`}...</p></div>`;
  bindBack('versus');
  let rm;
  try { rm = await CAP.room.join('cbt-' + code.toLowerCase()); } catch(e){ toast('Could not open that bracket. Try again.'); return route('versus'); }
  const key = 'cb.tour.' + code; let tid = '';
  try { tid = localStorage.getItem(key) || ''; } catch(e){}
  if (!/^t[a-z0-9]{8}$/.test(tid)){ tid = 't' + (Math.random().toString(36).slice(2) + '00000000').slice(0, 8); try { localStorage.setItem(key, tid); } catch(e){} }
  const Tr = TOUR = { code, rm, tid, T: null, unsub: [], miss: {}, enterAt: {}, ended: {}, hold: {}, pend: null, gk: '', viewOn: false, crowned: false };
  if (isHost) Tr.T = { v: 1, code, size, host: tid, players: [{ tid, nick: S.nick, av: myAvId(), lv: myLv() }], rounds: null, results: [], g: {}, nos: {}, wait: {}, champ: null };
  const pres = () => rm.presence({ tour: { tid, nick: S.nick, av: myAvId(), g: Tr.gk, lv: myLv() } }).catch(() => {});
  Tr.pres = pres;
  const here = () => { const m = {}; for (const p of rm.peers()){ const t = p.presence && p.presence.tour; if (t && typeof t.tid === 'string' && /^t[a-z0-9]{8}$/.test(t.tid)) m[t.tid] = t; } m[tid] = { tid, nick: S.nick, av: myAvId(), g: Tr.gk, lv: myLv() }; return m; };
  const boss = () => { const T = Tr.T; if (!T) return false; const pr = here(); const a = [T.host, ...T.players.map(p => p.tid)].find(t => pr[t]); return a === tid; };
  Tr.boss = boss;
  const send = () => { if (Tr.T && boss()) rm.emit('tour', { T: Tr.T }).catch(() => {}); };
  const changed = () => { Tr.T.v++; send(); tourReact(); };
  Tr.changed = changed;
  /* the bracket keeper: seats, byes, results, no-shows, next round, crown */
  const step = () => {
    const T = Tr.T; if (!T || !boss() || T.champ) return;
    const pr = here(), now = Date.now(); let dirty = false;
    if (!T.rounds){
      for (const t of Object.keys(pr)){
        const p = T.players.find(x => x.tid === t), nick = cleanNick(String(pr[t].nick || '')) || 'Player', av = avArt(pr[t].av) ? pr[t].av : '', lv = lvOf(pr[t].lv);
        if (p){ if (p.nick !== nick || p.av !== av || p.lv !== lv){ p.nick = nick; p.av = av; p.lv = lv; dirty = true; } }
        else if (T.players.length < T.size){ T.players.push({ tid: t, nick, av, lv }); dirty = true; }
      }
      for (const p of T.players.slice()) if (p.tid !== T.host){
        if (pr[p.tid]) delete Tr.miss[p.tid];
        else if (!Tr.miss[p.tid]) Tr.miss[p.tid] = now;
        else if (now - Tr.miss[p.tid] > 8000){ T.players = T.players.filter(x => x !== p); delete Tr.miss[p.tid]; dirty = true; }
      }
      if (dirty) changed();
      return;
    }
    const ri = T.rounds.length - 1, rnd = T.rounds[ri], res = T.results[ri];
    const wait = {};
    for (let mi = 0; mi < rnd.length / 2; mi++){
      if (res[mi] !== undefined && res[mi] !== null) continue;
      const a = rnd[mi * 2], b = rnd[mi * 2 + 1], k = ri + '-' + mi;
      if (!a || !b){ res[mi] = a || b; dirty = true; continue; }
      const gk = tourGameCode(T, ri, mi);
      for (const x of [a, b]){
        const ok = pr[x] && pr[x].g === gk;
        if (ok) delete Tr.miss[x + k]; else if (!Tr.miss[x + k]) Tr.miss[x + k] = now;
      }
      const ma = Tr.miss[a + k], mb = Tr.miss[b + k];
      if (ma && now - ma >= TOUR_NOSHOW && !mb){ res[mi] = b; T.nos[k] = a; dirty = true; }
      else if (mb && now - mb >= TOUR_NOSHOW && !ma){ res[mi] = a; T.nos[k] = b; dirty = true; }
      else if (ma && mb && now - Math.max(ma, mb) >= TOUR_NOSHOW * 2){ res[mi] = Math.random() < .5 ? a : b; T.nos[k] = res[mi] === a ? b : a; dirty = true; }
      else { if (ma) wait[a] = ma + TOUR_NOSHOW; if (mb) wait[b] = mb + TOUR_NOSHOW; }
    }
    if (JSON.stringify(wait) !== JSON.stringify(T.wait || {})){ T.wait = wait; dirty = true; }
    const done = rnd.length / 2;
    if (Array.from({ length: done }, (_, i) => res[i]).every(x => x)){
      const win = Array.from({ length: done }, (_, i) => res[i]);
      if (win.length === 1) T.champ = win[0];
      else { T.rounds.push(win); T.results.push([]); }
      T.wait = {}; dirty = true;
    }
    if (dirty) changed();
  };
  Tr.step = step;
  /* a result from one of the two players */
  Tr.apply = (r) => {
    const T = Tr.T; if (!T || !T.rounds || T.champ || !r) return;
    const m = /^(\d)-(\d)$/.exec(String(r.k || '')); if (!m) return;
    const ri = +m[1], mi = +m[2]; if (ri !== T.rounds.length - 1) return;
    const rnd = T.rounds[ri], a = rnd[mi * 2], b = rnd[mi * 2 + 1];
    if (!a || !b || T.results[ri][mi] || r.gk !== tourGameCode(T, ri, mi)) return;
    if (r.w === 'd'){ T.g[r.k] = (T.g[r.k] || 0) + 1; delete Tr.miss[a + r.k]; delete Tr.miss[b + r.k]; changed(); return; }
    if (r.w !== a && r.w !== b) return;
    T.results[ri][mi] = r.w; changed(); step();
  };
  Tr.unsub.push(rm.on('tour', (msg) => {
    if (msg.sameTab) return;
    const T = msg.data && msg.data.T;
    if (!T || T.code !== code || !Array.isArray(T.players) || !(T.size === 4 || T.size === 8) || typeof T.v !== 'number') return;
    if (Tr.T && T.v <= Tr.T.v) return;
    Tr.T = T; tourReact();
  }));
  Tr.unsub.push(rm.on('res', (msg) => { if (!msg.sameTab && boss()) Tr.apply(msg.data || {}); }));
  Tr.unsub.push(rm.onPeers(() => { if (boss()){ step(); send(); } }, () => {}));
  Tr.tickT = setInterval(() => {
    if (TOUR !== Tr) return;
    if (Tr.pend){ const p = Tr.pend; if (!tourOpenMatch(Tr) || tourOpenMatch(Tr).gk !== p.gk) Tr.pend = null; else if (boss()) Tr.apply(p); else rm.emit('res', p).catch(() => {}); }
    step(); tourTick();
  }, 1000);
  Tr.sendT = setInterval(() => { if (TOUR === Tr){ send(); pres(); } }, 2500);
  pres();
  route('tour');
  setTimeout(() => { if (TOUR === Tr){ step(); send(); } }, 300);
}
const tourGameCode = (T, ri, mi) => (T.code + ri + mi + 'g' + (T.g[ri + '-' + mi] || 0)).toUpperCase();
const tourP = (T, t) => T.players.find(p => p.tid === t) || { tid: t, nick: 'Player', av: '' };
const tourPic = (T, t) => t === (TOUR && TOUR.tid) ? meAv() : (avArt(tourP(T, t).av) || A.player('#3fb6ff'));
/* my game this round, if there is one */
function tourOpenMatch(Tr){
  const T = Tr.T; if (!T || !T.rounds || T.champ) return null;
  const ri = T.rounds.length - 1, rnd = T.rounds[ri];
  for (let mi = 0; mi < rnd.length / 2; mi++){
    const a = rnd[mi * 2], b = rnd[mi * 2 + 1];
    if ((a === Tr.tid || b === Tr.tid) && a && b && !T.results[ri][mi]) return { ri, mi, a, b, opp: a === Tr.tid ? b : a, gk: tourGameCode(T, ri, mi), k: ri + '-' + mi };
  }
  return null;
}
/* something changed in the bracket */
function tourReact(){
  const Tr = TOUR; if (!Tr || !Tr.T) return;
  const T = Tr.T;
  // my game was settled without me finishing it (they never showed, they left, or I was gone too long)
  const om = tourOpenMatch(Tr);
  if (Tr.gk && (!om || om.gk !== Tr.gk) && !Tr.ended[Tr.gk]){
    const k = Tr.gkKey, [ri, mi] = k.split('-').map(Number), w = T.results[ri] && T.results[ri][mi], nos = T.nos[k], opp = Tr.gkOpp;
    Tr.ended[Tr.gk] = true; Tr.gk = ''; Tr.pres();
    $$('.ov').forEach(o => o.remove()); $$('.faceoff').forEach(o => o.remove());
    const msg = w === Tr.tid ? (nos ? `${tourP(T, opp).nick} never showed up, so you move on.` : `${tourP(T, opp).nick} left the game, so you move on.`) : w ? (nos === Tr.tid ? `You were gone too long, so ${tourP(T, w).nick} moves on.` : `${tourP(T, w).nick} moves on.`) : 'That game is starting over.';
    route('tour'); toast(msg);
    return;
  }
  if (T.champ && !Tr.crowned){ Tr.crowned = true; if (T.champ === Tr.tid){ S.tourneys++; addRespect(50, 'tournament win'); save(); } }
  if (Tr.viewOn) tourView();
}
/* every second: countdowns, and walking into my game when it's ready */
function tourTick(){
  const Tr = TOUR; if (!Tr) return;
  $$('[data-cd]').forEach(el => { const s = Math.max(0, Math.ceil((+el.dataset.cd - Date.now()) / 1000)); el.textContent = el.dataset.pre + (el.dataset.fmt === 'mm' ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s); });
  const m = tourOpenMatch(Tr);
  if (m && Tr.viewOn && !Tr.gk && Tr.enterAt[m.gk] && Date.now() >= Tr.enterAt[m.gk]) tourEnter();
}
function tourEnter(){
  const Tr = TOUR; if (!Tr) return; const m = tourOpenMatch(Tr); if (!m || Tr.gk === m.gk) return;
  const T = Tr.T, oppN = tourP(T, m.opp).nick;
  Tr.gk = m.gk; Tr.gkKey = m.k; Tr.gkOpp = m.opp; Tr.pres();
  if (cur.cleanup){ try { cur.cleanup(); } catch(e){} cur.cleanup = null; }
  Tr.viewOn = false;
  const report = (w) => { if (Tr.ended[m.gk]) return; Tr.ended[m.gk] = true; Tr.pend = { k: m.k, gk: m.gk, w }; if (Tr.boss()) Tr.apply(Tr.pend); else Tr.rm.emit('res', Tr.pend).catch(() => {}); };
  liveGame(m.gk, m.a === Tr.tid, false, { wait: `Waiting for ${oppN}`, tour: {
    round: tourRoundName(T, m.ri), opp: oppN,
    result: (winner, mySide) => report(winner === 'd' ? 'd' : winner === mySide ? Tr.tid : m.opp),
    forfeit: () => report(m.opp),
    back: (early) => { if (early){ Tr.ended[m.gk] || (Tr.hold[m.gk] = true); delete Tr.enterAt[m.gk]; } Tr.gk = ''; Tr.pres(); }
  } });
}
VIEWS.tour = () => tourView();
function tourView(){
  const Tr = TOUR; if (!Tr) return route('versus');
  const T = Tr.T;
  Tr.viewOn = true; cur.cleanup = () => { Tr.viewOn = false; };
  const leaveBtn = `<button class="linkbtn" id="tLeave">Leave this tournament</button>`;
  if (!T){
    main.innerHTML = backHead('Tournament', 'versus') + `<div class="card chwait" style="text-align:center"><p class="load" style="justify-content:center"><span class="spin"></span> Getting the bracket...</p><p class="small">Keep this open. It shows up as soon as the host's phone answers.</p></div>${leaveBtn}`;
    return tourBind();
  }
  const host = tourP(T, T.host), mine = T.host === Tr.tid, inIt = T.players.some(p => p.tid === Tr.tid);
  if (!T.rounds){
    const n = T.players.length, need = tourMin(T.size) - n;
    const seats = Array.from({ length: T.size }, (_, i) => { const p = T.players[i];
      return p ? `<div class="tseat"><span class="tpic">${tourPic(T, p.tid)}</span><b>${p.tid === Tr.tid ? 'You' : esc(p.nick)}</b></div>` : `<div class="tseat open"><span class="tpic">?</span><b>Open</b></div>`; }).join('');
    main.innerHTML = backHead('Tournament', 'versus') + `<div class="card tlobby"><h2>${mine ? 'Your bracket' : `${esc(host.nick)}'s bracket`}</h2><p class="tcount"><b>${n} of ${T.size}</b> players in</p>
      <div class="tseats${T.size === 8 ? ' eight' : ''}">${seats}</div>
      ${!inIt ? `<p class="tnote">This bracket is full. You can watch it here.</p>` : mine ? (need > 0 ? `<button class="btn pink full" disabled>Need ${need} more to start</button>` : `<button class="btn pink full" id="tStart">Start the bracket</button>${n < T.size ? `<p class="small" style="margin-top:6px">Empty seats become free passes to the next round.</p>` : ''}`) : `<p class="tnote">You're in. ${esc(host.nick)} starts it when everyone's here.</p>`}
      <button class="btn ghost full" id="tInvite" style="margin-top:8px">${A.icon('versus')} ${mine ? 'Send the invite link' : 'Invite someone else'}</button></div>${leaveBtn}`;
    tourBind();
    if ($('#tStart')) $('#tStart').onclick = () => {
      const P = T.players.map(p => p.tid); for (let i = P.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; }
      // fair first round: free passes go to random players, then everyone else plays the closest level
      const m = T.size / 2, r0 = [], byes = T.size - P.length, free = P.slice(0, byes), lv = (t) => lvOf((T.players.find(p => p.tid === t) || {}).lv);
      const rest = P.slice(byes).sort((a, b) => lv(a) - lv(b)), games = [];
      for (let i = 0; i < rest.length; i += 2) games.push([rest[i], rest[i + 1] || null]);
      free.forEach(t => games.push([t, null]));
      for (let i = games.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [games[i], games[j]] = [games[j], games[i]]; }
      games.slice(0, m).forEach(([a, b]) => r0.push(a, b));
      T.rounds = [r0]; T.results = [[]]; Tr.changed(); Tr.step();
    };
    return;
  }
  if (T.champ){
    const c = tourP(T, T.champ), me = T.champ === Tr.tid;
    main.innerHTML = backHead('Tournament', 'versus') + `<div class="card tcrown"><div class="winpic"><i class="wincrown">${WIN_CROWN}</i>${tourPic(T, T.champ)}</div><h1>${me ? 'You' : esc(c.nick)}</h1><p class="tchamp">${me ? 'are the champion. +50 points.' : 'is the champion'}</p></div>
      ${tourBracket(T, Tr)}<button class="btn pink full" id="tNew" style="margin-top:12px">Run another bracket</button><button class="btn ghost full" id="tDone" style="margin-top:8px">Done</button>`;
    bindBack('versus');
    $('#tNew').onclick = () => { tourLeave(); tourneySetup(); };
    $('#tDone').onclick = () => { tourLeave(); route('versus'); };
    if (!Tr.confetti){ Tr.confetti = true; confetti(); SND.win(); }
    return;
  }
  const m = tourOpenMatch(Tr), ri = T.rounds.length - 1, rname = tourRoundName(T, ri);
  let top;
  if (m){
    if (!Tr.enterAt[m.gk] && !Tr.hold[m.gk]) Tr.enterAt[m.gk] = Date.now() + 3500;
    const waitO = T.wait && T.wait[m.opp];
    top = `<div class="card tnext"><p class="tround">${rname}${T.g[m.k] ? ' · replay after a draw' : ''}</p><div class="chpics"><span class="chpic">${meAv()}</span><b class="chvs">VS</b><span class="chpic">${tourPic(T, m.opp)}</span></div>
      <h2>You vs ${esc(tourP(T, m.opp).nick)}</h2><button class="btn pink full" id="tPlay">${Tr.enterAt[m.gk] ? `<span data-cd="${Tr.enterAt[m.gk]}" data-pre="Play now · starting in ">Play now</span>` : 'Play now'}</button>
      ${waitO ? `<p class="small" style="margin-top:6px"><span data-cd="${waitO}" data-fmt="mm" data-pre="If they don't show, you move on in "></span></p>` : ''}</div>`;
  } else {
    const idx = T.rounds[ri].indexOf(Tr.tid), alive = idx >= 0 && T.results[ri][idx >> 1] === Tr.tid;
    const left = Array.from({ length: T.rounds[ri].length / 2 }, (_, i) => T.results[ri][i]).filter(x => !x).length;
    top = !inIt ? `<div class="card tnext"><p class="tround">${rname}</p><h2>Watching the bracket</h2></div>`
      : alive ? `<div class="card tnext"><p class="tround">${rname}</p><h2>You're through</h2><p>Waiting for ${left === 1 ? 'the other game' : `${left} other games`} to finish. Your next game starts by itself.</p></div>`
      : `<div class="card tnext out"><p class="tround">Knocked out</p><h2>You're out</h2><p>Stay and see who gets the crown.</p></div>`;
  }
  main.innerHTML = backHead('Tournament', 'versus') + top + tourBracket(T, Tr) + leaveBtn;
  tourBind();
  if ($('#tPlay')) $('#tPlay').onclick = tourEnter;
  tourTick();
}
function tourBind(){
  bindBack('versus');
  const Tr = TOUR;
  if ($('#tInvite')) $('#tInvite').onclick = () => tourShare(Tr.code);
  if ($('#tLeave')) $('#tLeave').onclick = async () => { if (await confirmSheet('Leave this tournament?', 'Leave', 'Stay')){ tourLeave(); route('versus'); } };
}
function tourBracket(T, Tr){
  const cols = [], R = Math.log2(T.size);
  for (let ri = 0; ri < R; ri++){
    const rnd = T.rounds[ri], res = T.results[ri] || [];
    const boxes = Array.from({ length: T.size / Math.pow(2, ri + 1) }, (_, mi) => {
      const k = ri + '-' + mi;
      if (!rnd) return `<div class="tmt tbd"><div class="tp"><span class="tpic">?</span><b>Winner</b></div><div class="tp"><span class="tpic">?</span><b>Winner</b></div></div>`;
      const a = rnd[mi * 2], b = rnd[mi * 2 + 1], w = res[mi];
      const live = a && b && !w && ri === T.rounds.length - 1;
      const row = (t) => {
        if (!t) return `<div class="tp bye"><span class="tpic">–</span><b>Free pass</b></div>`;
        const cls = w ? (w === t ? 'won' : 'lost') : '', wt = T.wait && T.wait[t] && live;
        return `<div class="tp ${cls}${t === Tr.tid ? ' me' : ''}"><span class="tpic">${tourPic(T, t)}</span><b>${t === Tr.tid ? 'You' : esc(tourP(T, t).nick)}</b>${w === t ? `<i class="tw">${A.icon('trophy')}</i>` : ''}${T.nos[k] === t ? '<em>No-show</em>' : ''}${wt ? `<em data-cd="${T.wait[t]}" data-fmt="mm" data-pre="Gone "></em>` : ''}</div>`;
      };
      return `<div class="tmt${live ? ' live' : ''}">${live ? '<span class="tlive">Live</span>' : ''}${row(a)}${row(b)}</div>`;
    }).join('');
    cols.push(`<div class="trd"><p class="trn">${tourRoundName(T, ri)}</p>${boxes}</div>`);
  }
  return `<div class="tbracket r${R}">${cols.join('')}</div>`;
}

/* ---------------- scoreboard ---------------- */
let boardTab = 'week';
// Mon, Dec 14 style date from a day key
function niceDay(k){ const [y, m, d] = String(k).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
VIEWS.board = () => {
  rollWeek(); sbBoardLoad();
  const wk = weekKey(), week = boardTab === 'week';
  const mine = (r) => r.id && (r.id === CAP.uid || (SB.me && r.id === SB.me.id));
  // only real players are ranked: everyone on the shared board, plus you. Coaches are not players, so they stay off it.
  const rows = [];
  for (const p of BOARD_ROWS) if (p && typeof p.nick === 'string' && !mine(p)){
    const pts = week ? (p.week === wk ? +p.weekRespect || 0 : 0) : +p.total || 0;
    if (pts > 0) rows.push({ name: cleanNick(p.nick) || 'Player', av: p.av, pts, streak: +p.streak || 0 });
  }
  rows.push({ name: S.nick || 'You', pts: week ? S.weekRespect : S.respect, me: true, streak: S.streak });
  rows.sort((x, y) => y.pts - x.pts || (x.me ? -1 : y.me ? 1 : 0));
  const myRank = rows.findIndex(r => r.me), alone = rows.length === 1;
  const ahead = myRank > 0 ? rows[myRank - 1] : null;
  const face = (r, sz) => `<div class="avw${sz ? ' ' + sz : ''}">${r.me ? meAv() : (avArt(r.av) || A.player('#3fb6ff'))}</div>`;
  const nm = (r) => r.me ? (S.nick ? `${esc(S.nick)} <span class="youtag">You</span>` : 'You') : esc(r.name);
  const tabs = `<div class="seg" id="bSeg">${[['week','This week'],['all','All time'],['me','My stats']].map(([k,l]) => `<button data-b="${k}" aria-pressed="${boardTab===k}">${l}</button>`).join('')}</div>`;
  const joinCard = S.nick ? '' : `<button class="card joincard" id="bJoin"><div class="avw">${meAv()}</div><span class="grow"><b>Add your name and picture</b><br><span class="small">Then other players can see you here.</span></span><span class="go">›</span></button>`;
  if (boardTab === 'me'){
    const L = ledger(), games = S.games; const last = games.slice(-12);
    const accs = last.map(g => g.acc).filter(a => typeof a === 'number');
    const W = 300, H = 60;
    const pts = accs.map((a, i) => `${(i/(Math.max(1, accs.length-1)))*W},${H - a/100*H}`).join(' ');
    const themes = Object.entries(S.themes).sort((a,b) => b[1]-a[1]);
    const brk = (part, start, total) => { const lines = PTS_KINDS.map(([k, l]) => [l, part[k] || 0]).filter(x => x[1]);
      const earlier = total - lines.reduce((t, x) => t + x[1], 0);
      if (earlier) lines.push([lines.length ? 'Earlier, before this list started' : 'Earlier', earlier]);
      return lines.map(([l, n]) => `<div class="quest"><span class="grow">${l}</span><b>${n.toLocaleString()}</b></div>`).join('') + `<div class="quest ptot"><span class="grow">Total</span><b>${(+total).toLocaleString()}</b></div>` + (lines.length < 2 && earlier ? '<p class="small" style="margin-top:8px">From now on, each point you earn is listed here by kind: lessons, games, puzzles and your streak bonus.</p>' : ''); };
    main.innerHTML = `<h1 style="margin:8px 0 4px">Scoreboard</h1>${tabs}${joinCard}
      <div class="row statrow"><div class="stat"><b>${(+S.weekRespect).toLocaleString()}</b><span>This week</span></div><div class="stat"><b>${(+S.respect).toLocaleString()}</b><span>All time</span></div><div class="stat"><b>${S.streak}</b><span>Day streak</span></div></div>
      <div class="card"><h3>Where your points came from</h3><p class="small mute">All time. This is the same number as the fist at the top.</p>${brk(L.all, L.allStart, S.respect)}</div>
      <div class="card"><h3>This week</h3><p class="small mute">Since ${niceDay(wk)}. Every week starts Monday at midnight.</p>${brk(L.wk, L.wkKey === wk ? L.wkStart : 0, S.weekRespect)}</div>
      <div class="row statrow"><div class="stat"><b>${S.wins}</b><span>Rival wins</span></div><div class="stat"><b>${S.bestStreak}</b><span>Best streak</span></div><div class="stat"><b>${S.fixed}</b><span>Blunders fixed</span></div></div>
      <div class="card"><h3>Accuracy, last ${accs.length} games</h3>${accs.length > 1 ? `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="var(--pink)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><p class="small mute">Latest ${accs[accs.length-1]}%</p>` : '<p class="small mute">Play two games against rivals to see your trend.</p>'}</div>
      <div class="card"><h3 class="cardh">${A.icon('trophy')}Trophy shelf</h3><div class="trophies" style="margin-top:12px">${D.COACHES.map(c => `<div class="${coachRec(c.id).w ? 'yes' : 'no'}" style="--lc:${LEAGUE[c.league].color}">${av(c.id, coachRec(c.id).w ? 'mad' : 'idle')}${esc(c.name)}<span class="tn">${coachRec(c.id).w ? '\u2713 Beaten' : 'Rival ' + c.rung}</span></div>`).join('')}</div></div>
      <div class="card"><h3>What your rivals remember</h3>${themes.length ? themes.map(([t,n]) => `<div class="quest"><span class="grow">${esc(E.THEME_NAMES[t] || t)}</span><b>${n}</b></div>`).join('') : '<p class="small mute">Nothing yet. Enjoy it while it lasts.</p>'}</div><div class="navpad"></div>`;
  } else {
    const n = rows.length, sub = week ? `Week of ${niceDay(wk)} · starts over Monday` : 'Every point you have ever earned';
    const banner = alone ? `<div class="banner"><b>Only you so far.</b> Ranks start when another player joins.</div>`
      : ahead ? `<div class="banner"><b>${(ahead.pts - rows[myRank].pts + 1).toLocaleString()} points</b> to pass ${esc(ahead.name)}${week ? ' this week' : ''}.</div>`
      : `<div class="banner"><b>You're #1 of ${n} players${week ? ' this week' : ''}.</b> For now.</div>`;
    main.innerHTML = `<h1 style="margin:8px 0 4px">Scoreboard</h1>${tabs}<p class="small bsub">${sub}</p>${joinCard}
      ${alone ? '' : `<div class="podium">${[1,0,2].map(i => rows[i] ? `<div>${face(rows[i])}<span class="pn">${rows[i].me ? 'You' : esc(rows[i].name)}</span><i style="height:${[90,64,48][i]}px">${i+1}</i></div>` : '').join('')}</div>`}
      ${banner}
      <p class="lbhead"><span>${alone ? 'Player' : `Players (${n})`}</span><span>${week ? 'Points this week' : 'All-time points'}</span></p><ol class="lb">${rows.map((r, i) => `<li class="${r.me ? 'me' : ''}"><span class="rk">${alone ? '' : i+1}</span>${face(r, 'sm')}<span class="grow"><b>${nm(r)}</b>${r.me && week ? `<br><span class="small">${(+S.respect).toLocaleString()} all time${r.streak ? ` · ${r.streak}-day streak` : ''}</span>` : r.streak ? `<br><span class="small">${r.streak}-day streak</span>` : ''}</span><span class="pts">${(+r.pts).toLocaleString()}</span></li>`).join('')}</ol>
      <p class="small bsub">${SB.c || CAP.db ? 'Everyone who plays Chess Bully shows up here once they earn points.' : 'Other players show up here when you are online.'} Rivals are not on this list.</p><div class="navpad"></div>`;
  }
  $$('#bSeg button').forEach(b => b.onclick = () => { boardTab = b.dataset.b; VIEWS.board(); });
  if ($('#bJoin')) $('#bJoin').onclick = () => profileSheet(() => VIEWS.board());
};

/* ---------------- settings, reminder, onboarding ---------------- */
const BAD = ['fuck','shit','bitch','cunt','nigg','fag','dick','pussy','whore','slut','rape','nazi','cock','penis','vagina'];
function cleanNick(v){ v = String(v || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 16); const low = v.toLowerCase().replace(/[^a-z]/g, ''); return BAD.some(b => low.includes(b)) ? '' : v; }
const VIEW_NOTE = { '3d': 'You sit at the table in each place.', flat: 'Seen from above, the easiest way to read the board.' };
// each board style as a picture: the 3D table, or a corner of the flat board with two pieces on it
function bsGridHtml(){
  const flat = !board3d();
  return (flat ? BSTYLES : styles3d()).map(([k, l, d]) => `<button data-bs="${k}" aria-pressed="${(S.settings.board || 'pro') === k}">${flat ? `<span class="bsimg bsflat${FLATS[k].tex ? ' tx' : ''}" style="${flatVars(k)}"><i></i><i class="d"></i><i></i><i class="d"></i><i class="d"></i><i></i><i class="d"></i><i></i><span class="fl bsp" style="left:25%;top:50%">${flatPiece('n', 'w')}</span><span class="fl bsp" style="left:50%;top:0">${flatPiece('k', 'b')}</span></span>` : `<img class="bsimg" src="boards/${k}.jpg" alt="">`}${STORE_ITEMS.board[k] ? storeTag : ''}<b>${l}</b><small>${d}</small></button>`).join('');
}
/* a big look at a board before you pick it: the real board drawn large, then Use this board or Back */
function boardLook(k, name, say, store, use, pcs){
  const flat = !board3d(), f = FLATS[k];
  const big = flat && f ? `<div class="bigflat fl${f.tex ? ' tx' : ''}" style="${flatVars(k)}">${Array.from({ length: 64 }, (_, i) => `<i${(Math.floor(i / 8) + i) % 2 ? ' class="d"' : ''}></i>`).join('')}${'rnbqkbnr'.split('').map((t, i) => `<span class="fl bsp" style="left:${i * 12.5}%;top:0">${flatPiece(t, 'b')}</span><span class="fl bsp" style="left:${i * 12.5}%;top:12.5%">${flatPiece('p', 'b')}</span><span class="fl bsp" style="left:${i * 12.5}%;top:75%">${flatPiece('p', 'w')}</span><span class="fl bsp" style="left:${i * 12.5}%;top:87.5%">${flatPiece(t, 'w')}</span>`).join('')}</div>`
    : `<img class="biglook" src="boards/${k}-big.jpg?v=1" alt="">`;
  const on = S.settings.board === k && (!pcs || S.settings.pieces === pcs);
  sheet(`<h2>${esc(name)}${store ? storeTag : ''}</h2>${big}<p class="small mute" style="margin:8px 0 14px">${esc(say)}</p><div class="row"><button class="btn ghost grow" data-a="back">Back</button><button class="btn pink grow" data-a="use">${on ? 'Using this one' : pcs ? 'Use this set' : 'Use this board'}</button></div>`,
    (el, close) => { el.querySelector('[data-a=back]').onclick = close; el.querySelector('[data-a=use]').onclick = () => { use(); close(); }; });
}
function settingsSheet(){
  const sw = (k, l, d) => `<button class="switch" role="switch" aria-checked="${!!S.settings[k]}" data-s="${k}"><span><b>${l}</b>${d ? `<br><span class="small mute">${d}</span>` : ''}</span><i></i></button>`;
  const has3d = !!(self.CB_3D && CB_3D.ok());
  const helpMore = S.settings.radar !== false || S.settings.pause !== false;
  sheet(`<h2>Settings</h2>
    <button class="setrow pfrow" id="pfRow"><span class="avw sm">${meAv()}</span><b class="grow">${S.nick ? esc(S.nick) : 'Add your name and picture'}</b><span>Edit ›</span></button>
    ${sw('sound','Sounds','')}
    ${has3d ? `<p class="setlbl">Board</p><div class="seg" id="viewSeg"><button data-v="3d" aria-pressed="${!S.settings.flat}">3D</button><button data-v="flat" aria-pressed="${!!S.settings.flat}">Flat</button></div><p class="small mute" style="margin-top:6px" id="viewNote">${VIEW_NOTE[S.settings.flat ? 'flat' : '3d']}</p>` : ''}
    ${sw('blurBg', 'Blur the background in games', 'Softens the place behind the board so the pieces stand out.')}
    <div id="pcsWrap"${board3d() ? ' hidden' : ''}><p class="setlbl">Pieces</p><div class="pcgrid" id="pcsSeg">${PSETS.map(([k,l]) => `<button data-pc="${k}" aria-pressed="${(S.settings.pieces || 'classic') === k}"><span class="pcsw">${pieceImg(k, 'n', 'w') + pieceImg(k, 'n', 'b')}</span>${l}${STORE_ITEMS.pieces[k] ? storeTag : ''}</button>`).join('')}</div>${sw('letters', 'Letters on pieces', 'K king, Q queen, R rook, B bishop, N knight, P pawn')}</div>
    <p class="setlbl">Coach help</p><div class="seg" id="helpSeg">${[['more','More'],['less','Less'],['off','Off']].map(([k,l]) => `<button data-h="${k}" aria-pressed="${helpMode() === k}">${l}</button>`).join('')}</div>
    <p class="small mute expl" id="helpNote">${HELP_NOTE[helpMode()]}</p>
    <p class="setlbl">Store sets</p><p class="small mute" style="margin:-2px 0 6px">Board, pieces and clock together. Tap one to see it big.</p><div class="bstyles" id="setGrid">${Object.entries(STORE_SETS).map(([k, st]) => `<button data-set="${k}" aria-pressed="${setOn(k)}"><img class="bsimg" src="boards/${k}-set.jpg?v=2" alt="">${storeTag}<b>${esc(st.name)}</b><small>${esc(st.say)}</small></button>`).join('')}</div>
    <p class="setlbl">Board style</p><p class="small mute" style="margin:-2px 0 6px">Tap one to see it big.</p><div class="bstyles" id="bsGrid">${bsGridHtml()}</div>
    <button class="setrow" id="planRow"><b>Your level</b><span>${planName()} ›</span></button>
    <button class="setrow" id="rem"><b>Daily reminder</b><span>${niceTime(S.settings.remind || '19:00')} ›</span></button>
    <button class="btn pink full" id="ok" style="margin-top:14px">Done</button>
    <button class="linkbtn" id="rst">Start over</button>
    <button class="linkbtn credlink" id="credBtn">Credits</button>
    <div class="credits" id="credBox" hidden><p>Chess engine: Stockfish, GPL version 3. <a href="STOCKFISH-LICENSE.txt" target="_blank" rel="noopener">License</a> · <a href="https://github.com/official-stockfish/Stockfish" target="_blank" rel="noopener">Source code</a></p><p>Move rules: chess.js, © 2025 Jeff Hlywa, BSD license. <a href="CHESSJS-LICENSE.txt" target="_blank" rel="noopener">License</a></p><p>Cartoon pieces: RhosGFX, free to use (CC0).</p><p>Wood, brass, marble and Bully Set pieces: made for Chess Bully.</p><p>Grand Marble Set: from "A Beautiful Game" by Moeen Sayed and Mujtaba Sayed, released by the MaterialX Project (ASWF), glTF version by Ed Mackey. CC BY 4.0. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">License</a>. Drawn flat for Chess Bully.</p><p>Classic Marble Set (board and pieces), and the real wood and marble on every board: Poly Haven, free to use (CC0).</p></div>`, (el, close) => {
      $('#credBtn', el).onclick = () => { const bx = $('#credBox', el); bx.hidden = !bx.hidden; };
      $$('[data-s]', el).forEach(b => b.onclick = () => { const k = b.dataset.s; S.settings[k] = !S.settings[k]; if (k === 'sound') S.settings.ambient = S.settings.sound; b.setAttribute('aria-checked', S.settings[k]); applySettings(); save(); });
      $$('#helpSeg button', el).forEach(b => b.onclick = () => { setHelp(b.dataset.h); save(); $('#helpNote', el).textContent = HELP_NOTE[b.dataset.h]; $$('#helpSeg button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); });
      $$('#pcsSeg button', el).forEach(b => b.onclick = () => { SND.tap && SND.tap(); S.settings.pieces = b.dataset.pc; save(); $$('#pcsSeg button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#bsGrid', el).innerHTML = bsGridHtml(); paintSets(); });
      $$('#viewSeg button', el).forEach(b => b.onclick = () => { SND.tap && SND.tap(); S.settings.flat = b.dataset.v === 'flat'; applySettings(); save(); $('#pcsWrap', el).hidden = board3d(); $('#viewNote', el).textContent = VIEW_NOTE[b.dataset.v]; $$('#viewSeg button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#bsGrid', el).innerHTML = bsGridHtml(); });
      const paintSets = () => $$('[data-set]', el).forEach(b => b.setAttribute('aria-pressed', setOn(b.dataset.set)));
      const useBoard = (k) => { S.settings.board = k; applySettings(); save(); $$('#bsGrid button', el).forEach(x => x.setAttribute('aria-pressed', x.dataset.bs === k)); paintSets(); };
      $('#bsGrid', el).onclick = (e) => { const b = e.target.closest('[data-bs]'); if (!b) return; SND.tap && SND.tap(); const k = b.dataset.bs, row = (board3d() ? styles3d() : BSTYLES).find(r => r[0] === k) || [k, k, ''];
        boardLook(k, row[1], row[2], !!STORE_ITEMS.board[k], () => useBoard(k)); };
      $$('[data-set]', el).forEach(b => b.onclick = () => { const st = STORE_SETS[b.dataset.set]; SND.tap && SND.tap(); boardLook(st.board, st.name, st.say, true, () => { S.settings.board = st.board; S.settings.pieces = st.pieces; applySettings(); save();
        $('#bsGrid', el).innerHTML = bsGridHtml(); $$('#pcsSeg button', el).forEach(x => x.setAttribute('aria-pressed', x.dataset.pc === st.pieces)); paintSets(); toast(`${st.name} is on: board, pieces and clock`); }, st.pieces); });
      $('#rem', el).onclick = () => { close(); remindSheet(); };
      $('#planRow', el).onclick = () => { close(); planSheet(); };
      $('#pfRow', el).onclick = () => { close(); profileSheet(); };
      $('#rst', el).onclick = async () => { close(); if (await confirmSheet('Erase all your progress on this device?', 'Erase', 'Keep it')){ S = fresh(); save(); applySettings(); paintTop(); route('home'); if (!use3d()) onboarding(); } };
      $('#ok', el).onclick = () => { save(); close(); route(cur.tab); };
    });
}
// our own hour / minute / AM-PM picker: fits any phone, any minute of the day
function timePicker(v){
  const [h24, m] = String(v || '19:00').split(':').map(n => parseInt(n, 10) || 0);
  const h12 = h24 % 12 || 12, pm = h24 >= 12;
  const opt = (val, label, on) => `<option value="${val}"${on ? ' selected' : ''}>${label}</option>`;
  return `<div class="tpick"><select id="tpH" aria-label="Hour">${Array.from({length:12}, (_, i) => opt(i + 1, i + 1, i + 1 === h12)).join('')}</select><span class="tpc">:</span><select id="tpM" aria-label="Minute">${Array.from({length:60}, (_, i) => opt(i, String(i).padStart(2, '0'), i === m)).join('')}</select><select id="tpA" aria-label="AM or PM">${opt('am', 'AM', !pm)}${opt('pm', 'PM', pm)}</select></div>`;
}
function readTimePicker(el){
  const h = parseInt($('#tpH', el).value, 10) % 12, m = parseInt($('#tpM', el).value, 10), pm = $('#tpA', el).value === 'pm';
  return String(h + (pm ? 12 : 0)).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
function niceTime(t){ const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; }
function remindSheet(){
  sheet(`<h2>Daily reminder</h2><p class="mute">The Bully checks on you every day at this time.</p>
    <p class="small mute" style="margin:10px 0 6px">Pick a time</p>${timePicker(S.settings.remind)}
    <button class="btn pink full" id="ics" style="margin-top:12px">${CAP.downloads ? 'Add it to my calendar' : 'Save the time'}</button>
    <p class="small mute" style="margin-top:10px">${CAP.downloads ? 'This saves a calendar file. Open it to add a repeating daily alert.' : ''} Phone notifications come with the iPhone app.</p>`, (el, close) => {
      $('#ics', el).onclick = async () => {
        const t = readTimePicker(el); S.settings.remind = t; save();
        if (!CAP.downloads){ toast(`Saved. The Bully checks on you at ${niceTime(t)}.`); close(); return; }
        const [hh, mm] = t.split(':'); const d = dayKey().replace(/-/g, '');
        const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chess Bully//EN','BEGIN:VEVENT',`UID:chessbully-${Date.now()}@chessbully`,`DTSTAMP:${d}T000000Z`,`DTSTART:${d}T${hh}${mm}00`,'DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:Chess Bully: keep your streak alive','DESCRIPTION:The Bully is waiting on the bench.','BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:Chess Bully time','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
        try { await CAP.downloads.save({ filename: 'chess-bully-reminder.ics', data: ics }); toast('Reminder file saved'); close(); }
        catch(e){ toast('The file was not saved'); }
      };
    });
}
function onboarding(){
  let level = '';
  sheet(`<div class="row">${av('bully','talk','lg')}<div class="bubble">New face on my bench. What do they call you, and how good are you? Be honest. I'll find out anyway.</div></div>
    <label class="small mute" for="nk" style="display:block;margin-top:14px">Street name</label><input id="nk" maxlength="16" placeholder="Like Knightmare or Pawnstar" autocomplete="off">
    <p class="small mute" style="margin-top:12px">Your chess right now</p>
    <div id="lv">${LEVELS.map(([k,t,s]) => `<button class="switch" data-l="${k}" aria-checked="false"><span><b>${t}</b><br><span class="small mute">${s}</span></span><i></i></button>`).join('')}</div>
    <button class="btn pink full" id="go" style="margin-top:14px" disabled>Let's play</button>`, (el, close, ov) => {
      ov.dataset.sticky = 1;
      const chk = () => { $('#go', el).disabled = !(level && cleanNick($('#nk', el).value)); };
      $('#nk', el).oninput = chk;
      $$('#lv [data-l]', el).forEach(b => b.onclick = () => { level = b.dataset.l; $$('#lv [data-l]', el).forEach(x => x.setAttribute('aria-checked', x === b)); chk(); });
      $('#go', el).onclick = () => {
        S.nick = cleanNick($('#nk', el).value); S.level = level;
        startLadder(level);
        if (level === 'club' || level === 'pro' || level === 'master') setHelp('less');
        save(); close(); markActive(); boardSync();
        if (level === 'new'){ route('coaches'); tutorLesson(D.COACHES[0].id); } else route('home');
      };
    });
}

/* ---------------- start ---------------- */
applySettings(); paintTop(); rollWeek();
{ const lg = $('header.top .logo'); if (lg) lg.innerHTML = logoSVG(true); }
const LINK = (() => { try { const q = new URLSearchParams(location.search), c = String(q.get('c') || '').toUpperCase(), t = String(q.get('t') || '').toUpperCase(); if (!/^[A-Z]{4}$/.test(c) && !/^[A-Z]{4}$/.test(t)) return null;
  const from = cleanNick(String(q.get('from') || '')); try { history.replaceState(null, '', location.pathname + (SLOT ? '?slot=' + SLOT : '')); } catch(e){} return /^[A-Z]{4}$/.test(t) ? { t, from } : { c, from }; } catch(e){ return null; } })();
if (LINK && LINK.t){ markActive(); route('versus'); joinTourFromLink(LINK.t, LINK.from); }
else if (LINK){ markActive(); route('versus'); joinFromLink(LINK.c, LINK.from); }
else if (liveRec.get()){ markActive(); route('versus'); resumeLive(liveRec.get()); }
else if (!S.nick && !S.level) { route('home'); if (!use3d()) onboarding(); } else { markActive(); route('home'); }
capsInit();
setTimeout(() => engine(), 1500);
self.__CB = { drill, reviewView, bigMoments, reviewHuman, warmupFirst, dueBlunders, toast, addRespect, coachGame, whyMove, explainOn, factsView, cardsView, CARDS, schoolDone, tutorView, tutorLesson, tutorSet, planFrom, myLv, rateGame, fairPlay, fairEase, schoolNext, schoolLesson, joinFromLink, challengeLink, get S(){ return S; }, set S(v){ S = v; }, addRespect, ledger, setBoardRows: (r) => { BOARD_ROWS = r; SB.loadedAt = Date.now() + 1e9; }, weekKey, get CA(){ return COURSE_ACT; }, courseView, dailyView, dailyPick, dailyMove: (f, t) => DAILY_MOVE && DAILY_MOVE(f, t), endGame: (r) => END_GAME && END_GAME(r, 'test'), get BG(){ return BG; }, route, coachGame, lessonRung, lessonMove: (f, t) => LESSON_MOVE && LESSON_MOVE(f, t), squareTap: (sq) => SQ_TAP && SQ_TAP(sq), squareHunt, teachTip, get SLIDE_BOARD(){ return SLIDE_BOARD; }, factsView, rulebookView, VIEWS, Board, trapView, mate1View, tacticView, lessonView, openingView, endgameView, rehabView, humanGame, tourneySetup, joinTourFromLink, get TOUR(){ return TOUR; }, setNoShow: (ms) => { TOUR_NOSHOW = ms; }, CAP, coachRec, rungBeaten, passed, winsLine, COACH, get CUR_LG(){ return CUR_LG; } };
}

/* test copy only: ?autoend=w&rival=gertie plays a game and ends it, to check the result screen */
{ const m = /[?&]autoend=([wld])&rival=(\w+)/.exec(location.search); if (m) setTimeout(() => { self.__CB.coachGame(m[2], 'w'); setTimeout(() => self.__CB.endGame(m[1]), 4000); }, 2500); }

/* test copy only: ?game=bully opens a game with that rival, ?lesson=pops opens their first lesson */
{ const g = /[?&]game=(\w+)/.exec(location.search), l = /[?&]lesson=(\w+)/.exec(location.search); if (g || l) setTimeout(() => { if (g) self.__CB.coachGame(g[1], 'w'); else { self.__CB.route('coaches'); self.__CB.tutorLesson(l[1]); } }, 1500); }
