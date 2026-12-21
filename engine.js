/* Chess Bully: engine wrapper (Stockfish in a worker, with a small built-in fallback)
   and the coaching analysis that turns engine output into plain-English, fact-based lines. */
(function(){
const MATE = 10000;
function toCp(type, v){ return type === 'mate' ? (v > 0 ? MATE - v*10 : -MATE - v*10) : v; }

/* ---------- UCI engine in a Web Worker ---------- */
class UciEngine {
  constructor(){ this.kind = 'none'; this.busy = null; this.queue = Promise.resolve(); this.listeners = []; }
  async start(onProgress){
    const tries = [['sfworker.js','Stockfish']];
    for (const [file, label] of tries){
      try {
        onProgress && onProgress(label);
        await this._boot(file);
        this.kind = 'asm';
        return this.kind;
      } catch(e){ try{ this.w && this.w.terminate(); }catch(_){} this.w = null; }
    }
    throw new Error('no engine');
  }
  _boot(file){
    return new Promise((res, rej) => {
      let w;
      try { w = new Worker(file); } catch(e){ rej(e); return; }
      this.w = w;
      const timer = setTimeout(() => rej(new Error('timeout')), 90000);
      w.onerror = (e) => { clearTimeout(timer); rej(e); };
      w.onmessage = (e) => {
        const line = String(e.data || '');
        if (line === 'uciok') w.postMessage('isready');
        if (line === 'readyok' && !this.ok){ this.ok = true; clearTimeout(timer); w.onmessage = (ev) => this._line(String(ev.data||'')); res(); }
      };
      w.postMessage('uci');
    });
  }
  _line(line){ for (const f of this.listeners.slice()) f(line); }
  send(c){ this.w && this.w.postMessage(c); }
  /* analyse(fen, {depth, multipv, movetime}) -> {lines:[{uci, cp, mate, pv:[uci]}]} sorted best first (side to move's view). */
  analyse(fen, opt={}){
    const job = this.queue.then(() => this._run(fen, opt));
    this.queue = job.catch(() => {});
    return job;
  }
  stop(){ if (this.busy) this.send('stop'); }
  _run(fen, {depth=12, multipv=1, movetime=2000}){
    return new Promise((res) => {
      const lines = [];
      let lastDepth = 0;
      const off = (f) => { this.listeners = this.listeners.filter(x => x !== f); };
      const h = (line) => {
        if (line.startsWith('info') && line.includes(' pv ')){
          const m = line.match(/ depth (\d+).* multipv (\d+).* score (cp|mate) (-?\d+).* pv (.+)$/) ||
                    line.match(/ depth (\d+).* score (cp|mate) (-?\d+).* pv (.+)$/);
          if (!m) return;
          let d, k, t, v, pv;
          if (m.length === 6){ [, d, k, t, v, pv] = m; } else { [, d, t, v, pv] = m; k = 1; }
          d = +d; k = +k; v = +v;
          if (line.includes(' upperbound') || line.includes(' lowerbound')) return;
          const mv = pv.trim().split(/\s+/);
          lines[k-1] = { uci: mv[0], cp: toCp(t, v), mate: t === 'mate' ? v : null, pv: mv, depth: d };
          lastDepth = Math.max(lastDepth, d);
        } else if (line.startsWith('bestmove')){
          off(h); this.busy = null;
          const best = line.split(/\s+/)[1];
          const out = lines.filter(Boolean);
          if (!out.length && best && best !== '(none)') out.push({ uci: best, cp: 0, mate: null, pv: [best], depth: 0 });
          out.sort((a,b) => b.cp - a.cp);
          res({ lines: out, depth: lastDepth });
        }
      };
      this.listeners.push(h);
      this.busy = h;
      this.send('setoption name MultiPV value ' + multipv);
      this.send('position fen ' + fen);
      this.send(`go depth ${depth} movetime ${movetime}`);
    });
  }
}

/* ---------- tiny fallback engine (only if Stockfish cannot start) ---------- */
const VAL = { p:100, n:310, b:330, r:500, q:900, k:0 };
function evalBoard(ch){
  let s = 0;
  const b = ch.board();
  for (let r=0;r<8;r++) for (let f=0;f<8;f++){
    const x = b[r][f]; if (!x) continue;
    let v = VAL[x.type];
    const cent = 3.5 - Math.abs(3.5 - f) + 3.5 - Math.abs(3.5 - r);
    if (x.type === 'n' || x.type === 'b') v += cent * 4;
    if (x.type === 'p') v += (x.color === 'w' ? (6 - r) : (r - 1)) * 6 + (f>1&&f<6 ? 4 : 0);
    s += x.color === 'w' ? v : -v;
  }
  return ch.turn() === 'w' ? s : -s;
}
function negamax(ch, d, a, b){
  if (ch.isCheckmate()) return -MATE + (10 - d);
  if (ch.isDraw()) return 0;
  if (d === 0) return evalBoard(ch);
  const ms = ch.moves({ verbose:true });
  ms.sort((x,y) => (y.captured ? VAL[y.captured] : 0) - (x.captured ? VAL[x.captured] : 0));
  let best = -Infinity;
  for (const m of ms){ ch.move(m); const v = -negamax(ch, d-1, -b, -a); ch.undo(); if (v > best) best = v; if (v > a) a = v; if (a >= b) break; }
  return best;
}
class MiniEngine {
  constructor(){ this.kind = 'mini'; }
  async start(){ return 'mini'; }
  stop(){}
  analyse(fen, { multipv=1 }={}){
    return new Promise(res => setTimeout(() => {
      const ch = new Chess(fen);
      const out = [];
      for (const m of ch.moves({ verbose:true })){ ch.move(m); const v = -negamax(ch, 1, -Infinity, Infinity); ch.undo(); out.push({ uci: m.from+m.to+(m.promotion||''), cp: v, mate:null, pv:[m.from+m.to+(m.promotion||'')], depth:2 }); }
      out.sort((a,b) => b.cp - a.cp);
      res({ lines: out.slice(0, Math.max(multipv, 1)), depth: 2 });
    }, 30));
  }
}

/* ---------- coaching analysis ---------- */
const NAMES = { p:'pawn', n:'knight', b:'bishop', r:'rook', q:'queen', k:'king' };
function wp(cp){ const c = Math.max(-1000, Math.min(1000, cp)); return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1); }
function moveAcc(loss){ return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669)); }
function uciToObj(u){ return { from: u.slice(0,2), to: u.slice(2,4), promotion: u[4] }; }
function sanOf(fen, uci){ try { const c = new Chess(fen); return c.move(uciToObj(uci)).san; } catch(e){ return uci; } }
function material(ch, color){
  let s = 0; for (const row of ch.board()) for (const x of row) if (x && x.color === color) s += VAL[x.type]/100; return Math.round(s);
}
/* Pieces of `color` that can be taken for free or by a cheaper piece. */
function hanging(ch, color){
  const out = [];
  const opp = color === 'w' ? 'b' : 'w';
  const b = ch.board();
  for (const row of b) for (const x of row){
    if (!x || x.color !== color || x.type === 'k') continue;
    const att = ch.attackers(x.square, opp);
    if (!att.length) continue;
    const def = ch.attackers(x.square, color);
    const cheapest = Math.min(...att.map(s => VAL[ch.get(s).type] || 0));
    if (!def.length || cheapest < VAL[x.type]) out.push({ square: x.square, type: x.type });
  }
  return out;
}
function pvSan(fen, pv, n){
  const c = new Chess(fen); const out = [];
  for (const u of pv.slice(0, n)){ try { out.push(c.move(uciToObj(u)).san); } catch(e){ break; } }
  return out;
}
/* Material change for `color` along the engine line (first n plies), from fen. */
function pvGain(fen, pv, color, n=6){
  const c = new Chess(fen);
  const opp = color === 'w' ? 'b' : 'w';
  const before = material(c, color) - material(c, opp);
  let k = 0;
  for (const u of pv.slice(0, n)){ try { c.move(uciToObj(u)); k++; } catch(e){ break; } }
  // stop on a capture-recapture boundary: if last ply was a capture, the reply may recapture; that is ok, engine line handles it
  return (material(c, color) - material(c, opp)) - before;
}

/*
  Classify a player move.
  before: analysis of the position before the move (player to move), lines[0] best.
  after:  analysis after the move (opponent to move).
*/
function judge(fenBefore, moveUci, before, after){
  const color = new Chess(fenBefore).turn();
  const best = before.lines[0];
  const second = before.lines[1];
  const bestCp = best ? best.cp : 0;
  const afterCp = after.lines[0] ? -after.lines[0].cp : 0;
  const loss = Math.max(0, wp(bestCp) - wp(afterCp));
  let cls;
  const isBest = best && best.uci === moveUci;
  if (isBest || loss < 2) cls = 'best';
  else if (loss < 6) cls = 'good';
  else if (loss < 12) cls = 'inacc';
  else if (loss < 22) cls = 'mistake';
  else cls = 'blunder';
  if (cls === 'best' && second && isBest && wp(bestCp) - wp(second.cp) >= 18 && wp(bestCp) > 40) cls = 'great';
  return { cls, loss, bestUci: best && best.uci, bestCp, afterCp, color };
}

/* Plain-English reason, built only from engine facts. */
function explain(fenBefore, moveUci, before, after, j){
  const facts = [];
  const ch = new Chess(fenBefore);
  const mv = ch.move(uciToObj(moveUci));
  const fenAfter = ch.fen();
  const reply = after.lines[0];
  const best = before.lines[0];
  if (j.cls === 'best' || j.cls === 'great' || j.cls === 'good'){
    if (mv.san.includes('#')) facts.push('Checkmate.');
    else if (best && best.mate && best.mate > 0 && j.cls !== 'good') facts.push(`That's forced mate in ${best.mate}.`);
    else if (mv.captured){
      const g = pvGain(fenBefore, [moveUci, ...(reply ? reply.pv : [])], j.color);
      if (g >= 2) facts.push(`You win the ${NAMES[mv.captured]}.`);
    }
    return facts.join(' ');
  }
  // what goes wrong
  if (reply){
    const opp = j.color === 'w' ? 'b' : 'w';
    if (reply.mate && reply.mate > 0){
      facts.push(reply.mate === 1 ? `Now they have mate in one with ${sanOf(fenAfter, reply.uci)}.` : `That walks into a forced mate in ${reply.mate}.`);
    } else {
      const rc = new Chess(fenAfter);
      const r = rc.move(uciToObj(reply.uci));
      if (r && /#$/.test(r.san)) facts.push(`Now they have mate in one with ${r.san}.`);
      else if (r && r.captured){
        if (r.to === mv.to) facts.push(`Your ${NAMES[mv.piece]} on ${mv.to} just gets taken by their ${NAMES[r.piece]}.`);
        else facts.push(`They can take your ${NAMES[r.captured]} on ${r.to} with ${r.san}.`);
      } else {
        const loss = -pvGain(fenAfter, reply.pv, opp) ;
        const g = pvGain(fenAfter, reply.pv, opp);
        if (g >= 2) facts.push(`Their best line, ${pvSan(fenAfter, reply.pv, 3).join(' ')}, wins material.`);
        void loss;
      }
    }
  }
  if (best){
    const bsan = sanOf(fenBefore, best.uci);
    if (best.mate && best.mate > 0) facts.push(best.mate === 1 ? `You had mate in one: ${bsan}.` : `You had a forced mate in ${best.mate}, starting with ${bsan}.`);
    else {
      const bc = new Chess(fenBefore); const bm = bc.move(uciToObj(best.uci));
      const g = pvGain(fenBefore, best.pv, j.color);
      if (bm.captured && g >= 1) facts.push(`Better was ${bsan}, which wins the ${NAMES[bm.captured]}.`);
      else if (g >= 2) facts.push(`Better was ${bsan}, and that wins material.`);
      else facts.push(`Better was ${bsan}.`);
    }
  }
  return facts.join(' ');
}
function theme(fenBefore, moveUci, after, before){
  const ch = new Chess(fenBefore); const mv = ch.move(uciToObj(moveUci)); const fenAfter = ch.fen();
  const reply = after.lines[0]; const best = before.lines[0];
  if (best && best.mate && best.mate > 0) return 'missed-mate';
  if (reply && reply.mate && reply.mate > 0) return 'walked-into-mate';
  if (reply){ const r = new Chess(fenAfter).move(uciToObj(reply.uci)); if (r && r.captured) return 'hung-piece'; }
  if (best){ const b = new Chess(fenBefore).move(uciToObj(best.uci)); if (b && b.captured) return 'missed-capture'; }
  return 'other';
}
const THEME_NAMES = { 'hung-piece':'Hung a piece', 'missed-capture':'Missed a free piece', 'missed-mate':'Missed checkmate', 'walked-into-mate':'Walked into mate', 'other':'Positional slip' };

/* Coach move choice from multipv lines (coach's perspective). */
// A mistake a real person at this level would make, instead of a random move: a natural-looking move
// (a capture, a check, a developing move, a pawn in the middle, a queen trip) that misses something.
// How much it can give away depends on the level: beginners may drop a queen, club players only a pawn.
const E_last = { slip: false };
function humanSlip(ch, legal, lines, cfg, rnd){
  const V = { p:1, n:3, b:3, r:5, q:9, k:0 }, me = ch.turn();
  const maxLoss = cfg.p >= .3 ? 9 : cfg.p >= .15 ? 5 : cfg.p >= .07 ? 3 : 1;
  const best = lines[0] && lines[0].uci, opts = [];
  for (const m of legal){
    if (m.from + m.to + (m.promotion || '') === best) continue;
    let appeal = .6 + rnd() * 1.2;
    if (m.captured) appeal += 1 + V[m.captured] * .35;
    if (m.san.includes('+')) appeal += 1.4;
    if ((m.piece === 'n' || m.piece === 'b') && (m.from[1] === '1' || m.from[1] === '8')) appeal += .9;
    if (m.piece === 'p' && 'cdef'.includes(m.from[0])) appeal += .5;
    if (m.piece === 'q') appeal += .5;
    if (m.piece === 'k' && !m.flags.includes('k') && !m.flags.includes('q')) appeal -= 1.2;
    ch.move(m);
    const mate = ch.isCheckmate(), hang = hanging(ch, me);
    const loss = hang.reduce((a, h) => Math.max(a, V[h.type] || 0), 0) - (m.captured ? V[m.captured] : 0);
    ch.undo();
    if (mate) continue;
    if (loss > maxLoss) continue;
    // a small loss is the most human slip: it looks fine and isn't
    if (loss > 0) appeal += .8;
    opts.push([m, Math.max(.05, appeal)]);
  }
  if (!opts.length) return null;
  let r = rnd() * opts.reduce((a, o) => a + o[1], 0);
  for (const [m, w] of opts){ r -= w; if (r <= 0) return m; }
  return opts[0][0];
}
function pickMove(fen, lines, cfg, rnd=Math.random){
  const ch = new Chess(fen);
  const legal = ch.moves({ verbose:true });
  if (!lines.length) { const m = legal[Math.floor(rnd()*legal.length)]; return m.from+m.to+(m.promotion||''); }
  // never miss a mate in one or a free queen at any level above the first
  if (lines[0].mate === 1 && cfg.p < 0.15) return lines[0].uci;
  E_last.slip = false;
  if (rnd() < cfg.p){
    const m = humanSlip(ch, legal, lines, cfg, rnd);
    if (m){ E_last.slip = true; return m.from+m.to+(m.promotion||''); }
  }
  const top = lines.slice(0, cfg.K);
  const bestCp = top[0].cp;
  const w = top.map(l => Math.exp((Math.max(-2000, l.cp) - bestCp) / Math.max(1, cfg.T)));
  const sum = w.reduce((a,b)=>a+b, 0);
  let r = rnd() * sum;
  for (let i=0;i<top.length;i++){ r -= w[i]; if (r <= 0) return top[i].uci; }
  return top[0].uci;
}

self.CB_ENGINE = { lastPick: E_last, humanSlip, UciEngine, MiniEngine, wp, moveAcc, judge, explain, theme, THEME_NAMES, pickMove, hanging, sanOf, uciToObj, pvSan, NAMES, MATE };
})();
