/* Chess Bully: the 3D table.
   Each coach's place is a real 360° photo (CC0 HDR panoramas from Poly Haven) that also lights the scene, so the wood,
   the shine on the pieces and the shadows match the place. Wood, stone and felt are generated here. Ambient sound is
   synthesized live. If WebGL or three.js is missing, boards fall back to the flat 2D board. */
(function(){
const FILES = 'abcdefgh';
const CDN = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'];
let T = null, loading = null, broken = false;
function loadThree(){
  if (self.THREE) return Promise.resolve(T = self.THREE);
  if (loading) return loading;
  loading = (async () => {
    for (const u of CDN){
      try { await new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); if (self.THREE) return (T = self.THREE); } catch(e){}
    }
    throw new Error('three.js did not load');
  })();
  return loading;
}
let glChecked = null;
function webglOK(){
  if (glChecked !== null) return glChecked;
  if (typeof WebGLRenderingContext === 'undefined') return (glChecked = false);
  try { const c = document.createElement('canvas'); glChecked = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch(e){ glChecked = false; }
  return glChecked;
}

/* ---------------- the places ---------------- */
// sun: the brightest direction in each photo, so the shadows fall the way the photo's light does
// sun: the photo's own sun (or brightest windows and lamps), cut out of the photo and given back as a real light,
// so the shadows fall the way the light in the photo does. sunI is that light's measured strength.
const PLACES = {
  // real 360 photos (Poly Haven, CC0), ordered from silent to busy
  library:     { name: "The Reading Room", short: "Library", label: "A quiet library", exposure: 1.0, sun: [0.119, 0.245, 0.962], sunC: 0xffd6a0, sunI: 0.51, table: 'walnut', prop: 'mug', fx: 'motes', sound: 'study' },
  aurora:      { name: "Still Water", short: "Mountain Lake", label: "A still lake in the hills", exposure: 1.0, sun: [0.163, 0.603, -0.781], sunC: 0xd4dbff, sunI: 0.6, table: 'walnut', prop: 'lantern', fx: 'sparkle', sound: 'lake' },
  night:       { name: "Firefly Field", short: "Under the Stars", label: "A field under the stars", exposure: 1.0, sun: [0.971, 0.14, -0.193], sunC: 0xe9ffdc, sunI: 0.23, table: 'walnut', prop: 'lantern', fx: 'fireflies', sound: 'night' },
  vault:       { name: "The Safe Room", short: "Bank Vault", label: "Inside a bank vault", exposure: 1.0, sun: [-0.164, 0.754, -0.636], sunC: 0xffeac6, sunI: 1.2, table: 'steel', prop: 'crystal', fx: 'motes', sound: 'vault' },
  mountain:    { name: "First Light", short: "Hilltop at Dawn", label: "A hilltop at dawn", exposure: 1.0, sun: [0.582, 0.14, -0.801], sunC: 0xff9876, sunI: 0.64, table: 'stone', prop: 'mug', fx: 'pollen', sound: 'mountain' },
  beach:       { name: "Sunrise Shore", short: "Beach at Sunrise", label: "The beach at sunrise", exposure: 1.0, sun: [-0, 0.14, -0.99], sunC: 0xff7a4d, sunI: 2.61, table: 'oak', prop: 'bottle', fx: 'sparkle', sound: 'beach' },
  park:        { name: "The Hustle Bench", short: "Park Bench", label: "The park bench", exposure: 1.0, sun: [0.932, 0.326, 0.161], sunC: 0xfffed1, sunI: 4.0, table: 'stone', prop: 'can', fx: 'pollen', sound: 'park' },
  centralpark: { name: "The Old Oak", short: "City Park", label: "Under an old tree in the park", exposure: 1.0, sun: [0.274, 0.744, -0.61], sunC: 0xf2e0ff, sunI: 3.02, table: 'stone', prop: 'coffee', fx: 'pollen', sound: 'centralpark' },
  vegas:       { name: "The Long Road", short: "Open Desert", label: "Open desert at sunrise", exposure: 1.0, sun: [0.636, 0.14, -0.759], sunC: 0xff8052, sunI: 2.58, table: 'stone', prop: 'can', fx: 'dust', sound: 'desert' },
  canal:       { name: "Canal Corner", short: "Venice Canal", label: "A canal in Venice", exposure: 1.0, sun: [0.896, 0.14, -0.421], sunC: 0xff624d, sunI: 2.52, table: 'marble', prop: 'coffee', fx: 'steam', sound: 'canal' },
  promenade:   { name: "Sundowner Deck", short: "Deck at Sunset", label: "A deck at sunset", exposure: 1.0, sun: [-0.976, 0.14, 0.165], sunC: 0xfff9ea, sunI: 2.64, table: 'walnut', prop: 'crystal', fx: 'sparkle', sound: 'promenade' },
  cafe:        { name: "The Corner Booth", short: "Coffee Shop", label: "A cozy coffee shop", exposure: 1.0, sun: [0.802, 0.582, 0.134], sunC: 0xf4f7ff, sunI: 0.54, table: 'oak', prop: 'coffee', fx: 'steam', sound: 'cafe' },
  poolhall:    { name: "Eight Ball", short: "Pool Hall", label: "An old pool hall", exposure: 1.0, sun: [0.175, 0.14, -0.975], sunC: 0xf0fffe, sunI: 0.98, table: 'walnut', prop: 'bottle', fx: 'motes', sound: 'poolhall' },
  stage:       { name: "Center Stage", short: "Theater Stage", label: "On a theater stage", exposure: 1.0, sun: [-0.014, 0.956, 0.292], sunC: 0xffc893, sunI: 0.74, table: 'walnut', prop: 'crystal', fx: 'motes', sound: 'stage' },
  gym:         { name: "The Basement Ring", short: "Boxing Gym", label: "A basement boxing gym", exposure: 1.0, sun: [0.142, 0.742, -0.655], sunC: 0xddfaff, sunI: 1.2, table: 'steel', prop: 'bottle', fx: 'dust', sound: 'gym' },
  station:     { name: "Last Train Out", short: "Train Station", label: "A big train station", exposure: 1.0, sun: [0.503, 0.311, 0.806], sunC: 0xfff4c9, sunI: 0.86, table: 'steel', prop: 'coffee', fx: 'motes', sound: 'station' },
  market:      { name: "Market Hall", short: "Covered Market", label: "A covered market hall", exposure: 1.0, sun: [-0.001, 0.987, -0.16], sunC: 0xffc6b5, sunI: 0.78, table: 'oak', prop: 'coffee', fx: 'motes', sound: 'market' },
  tokyo:       { name: "After Hours", short: "Skyline Lounge", label: "A lounge high over the city at night", exposure: 1.0, sun: [0.081, 0.449, 0.89], sunC: 0xc9eeff, sunI: 0.3, table: 'walnut', prop: 'crystal', fx: 'motes', sound: 'tokyo' },
};
// how bright each place's light is, measured from its photo against the plain studio (up-facing light, sides counted a little).
// The board and its frame reflect the studio at this strength: the same brightness the place gave them, with none of its colour
const BOARD_ENV = { library: 1.71, aurora: 2.2, night: 0.39, vault: 2.2, mountain: 1.71, beach: 1.46, park: 1.48, centralpark: 2.2, vegas: 2.13, canal: 1.97, promenade: 0.577, cafe: 1.55, poolhall: 1.8, stage: 1.42, gym: 1.57, station: 2.12, market: 2.2, tokyo: 1.04 };
const PLACE_ORDER = ['library', 'aurora', 'night', 'vault', 'mountain', 'beach', 'park', 'centralpark', 'vegas', 'canal', 'promenade', 'cafe', 'poolhall', 'stage', 'gym', 'station', 'market', 'tokyo'];
const COACH_PLACE = { bully: 'park', gertie: 'cafe', prodigy: 'station', pops: 'centralpark', closer: 'tokyo', ex: 'canal', sarge: 'gym', vault: 'vault', madame: 'promenade',
  jimmy: 'park', pete: 'park', sal: 'night', ike: 'beach', dave: 'tokyo', kai: 'tokyo', scratch: 'night', carl: 'centralpark', pip: 'centralpark', tony: 'canal', frost: 'aurora', vic: 'vegas', count: 'aurora', robo: 'vegas',
  carla: 'centralpark', mo: 'tokyo', fran: 'aurora', benny: 'centralpark', brick: 'night', sora: 'mountain', delphine: 'promenade', winters: 'library', blitz: 'beach', kingmaker: 'stage' };

/* ---------------- noise and generated textures ---------------- */
function hash(x, y, s){ let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, s){ const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, s, oct=4){ let t = 0, a = .5, f = 1; for (let i = 0; i < oct; i++){ t += a * vnoise(x * f, y * f, s + i * 17); f *= 2; a *= .5; } return t; }
function cv(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function hexRGB(h){ return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; }
// paints color and a matching roughness map; fn(u, v) gives [t (0..1 dark->light), rough]
function paint(size, a, b, fn){
  const [c, x] = cv(size, size), [r, rx] = cv(size, size);
  const id = x.createImageData(size, size), rd = rx.createImageData(size, size), A = hexRGB(a), B = hexRGB(b);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++){
    const [t, ro] = fn(i / size, j / size), k = (j * size + i) * 4;
    for (let ch = 0; ch < 3; ch++) id.data[k + ch] = A[ch] + (B[ch] - A[ch]) * t;
    id.data[k + 3] = 255; const g = Math.max(0, Math.min(255, ro * 255)); rd.data[k] = rd.data[k + 1] = rd.data[k + 2] = g; rd.data[k + 3] = 255;
  }
  x.putImageData(id, 0, 0); rx.putImageData(rd, 0, 0); return [c, r];
}
const woodFn = (seed, rings=34, wav=2.2) => (u, v) => {
  const n = fbm(u * 3, v * 22, seed, 4);
  const ring = Math.sin((u + n * .08) * rings * Math.PI * 2 + fbm(u * 2, v * 3, seed + 5, 3) * wav * 6) * .5 + .5;
  const pores = fbm(u * 90, v * 520, seed + 9, 2);
  const t = .62 + (ring - .5) * .34 + (n - .5) * .3 - (pores > .72 ? .14 : 0);
  return [Math.max(0, Math.min(1, t)), .42 + (1 - ring) * .12 + (pores > .72 ? .1 : 0)];
};
const stoneFn = (seed) => (u, v) => { const n = fbm(u * 14, v * 14, seed, 5), sp = hash(Math.floor(u * 900), Math.floor(v * 900), seed); return [Math.max(0, Math.min(1, .55 + (n - .5) * .7 + (sp > .985 ? .3 : sp < .02 ? -.35 : 0))), .86 + (n - .5) * .1]; };
const marbleFn = (seed) => (u, v) => { const n = fbm(u * 3, v * 3, seed, 6); const vein = Math.abs(Math.sin((u * 2.2 + v * 1.4 + n * 2.6) * Math.PI * 2)); const t = 1 - Math.pow(1 - vein, 9) * .55 - (n - .5) * .08; return [Math.max(0, Math.min(1, t)), .18 + (1 - vein) * .05]; };
const steelFn = (seed) => (u, v) => { const n = vnoise(u * 2, v * 900, seed) * .5 + fbm(u * 6, v * 6, seed + 3, 3) * .5; return [.5 + (n - .5) * .5, .34 + (n - .5) * .2]; };
const laminateFn = (seed) => (u, v) => { const n = fbm(u * 40, v * 40, seed, 3); return [.5 + (n - .5) * .12, .5 + (n - .5) * .08]; };
const feltFn = (seed) => (u, v) => { const n = fbm(u * 120, v * 120, seed, 3); return [.5 + (n - .5) * .5, 1]; };
let TEXC = {};
/* ---------------- board styles: squares, frame and pieces ----------------
   Each style can also use picture files: set art to a folder name under boards/ holding
   light.jpg, dark.jpg and frame.jpg (512 x 512, tiling) and pieces-w.jpg / pieces-b.jpg (512 x 512). */
const BOARD_STYLES = {
  pro:    { label: 'Professional', sub: 'Maple and walnut wood, boxwood and ebony pieces', art: 'pro',
            lt: [0xffffff, 0xffffff, 'lam', .42, 0, .55], dk: [0xffffff, 0xffffff, 'lam', .42, 0, .55], fr: [0xffffff, 0xffffff, 'lam', .38, 0, .7] },
  carrara:{ label: 'Carrara', sub: 'White and green marble, brass frame', art: 'carrara',
            lt: [0xffffff, 0xffffff, 'marble', .2, 0, .9], dk: [0xffffff, 0xffffff, 'marble', .2, 0, .9], fr: [0xffffff, 0xffffff, 'steel', .28, 1, 0],
            pw: [0xe9e4d8, 0xfbf8f0, 'lam', .3, 0, .9], pb: [0x0d0d10, 0x2a2a2e, 'lam', .26, 0, 1] },
  onyx:   { label: 'Onyx', sub: 'Cream and black marble, gold veins', art: 'onyx',
            lt: [0xffffff, 0xffffff, 'marble', .2, 0, .9], dk: [0xffffff, 0xffffff, 'marble', .2, 0, .9], fr: [0xffffff, 0xffffff, 'marble', .22, 0, .9],
            pw: [0xece4d2, 0xfbf6ea, 'lam', .3, 0, .9], pb: [0x0b0b0d, 0x2c2c30, 'lam', .24, 0, 1] },
  classicm: { label: 'Classic Marble', sub: 'Real black and white marble, real marble pieces', model: 'classicm' },
  kid:    { label: 'Kid friendly', sub: 'Bright green and yellow, shiny toy pieces', art: 'kid',
            lt: [0xfff0b0, 0xfff7d6, 'lam', .55, 0, .6], dk: [0x3f9d3a, 0x63c25a, 'lam', .55, 0, .6], fr: [0xc4262e, 0xe8444b, 'lam', .35, 0, 1],
            pw: [0xfff6ea, 0xffffff, 'lam', .28, 0, 1], pb: [0x16245e, 0x26398c, 'lam', .28, 0, 1] },
  cocky:  { label: 'Cocky', sub: 'Black and white marble, gold trim, gold pieces', art: 'cocky',
            lt: [0xffffff, 0xffffff, 'marble', .2, 0, .9], dk: [0xffffff, 0xffffff, 'marble', .2, 0, .9], fr: [0xb8892e, 0xffd774, 'steel', .3, 1, 0],
            pw: [0xc99a35, 0xffe08a, 'steel', .22, 1, 0], pb: [0x0b0b0d, 0x2c2c30, 'steel', .2, .9, .6] },
  grand:  { label: 'Grand Marble', sub: 'Gray and green marble board, marble pieces', art: 'grand',
            lt: [0x9a8f80, 0xd2c8b8, 'marble', .3, 0, .7], dk: [0x18201f, 0x3a4a47, 'marble', .3, 0, .7], fr: [0x1c2625, 0x3c4c49, 'marble', .3, 0, .6],
            pw: [0xb8b0a4, 0xeee8de, 'marble', .3, 0, .6], pb: [0x161d1c, 0x3a4a46, 'marble', .28, 0, .6] },
  bully:  { label: 'Bully Set', sub: 'Cream and crimson lacquer, gloss black frame, ivory and black pieces', art: 'bully',
            lt: [0xe9dcc2, 0xfbf3e2, 'marble', .3, 0, .8], dk: [0x4e0810, 0x7a1020, 'lam', .3, 0, 1], fr: [0x0c0a0e, 0x26202c, 'lam', .28, 0, 1],
            pw: [0xefe4cc, 0xfffaf0, 'lam', .25, 0, 1], pb: [0x0a080b, 0x2a2430, 'lam', .22, 0, 1] },
  master: { label: 'Master tournament', sub: 'Green and cream match board, matte club pieces', art: null,
            lt: [0xe9e3c8, 0xf4efda, 'lam', .85, 0, 0], dk: [0x2f6b3f, 0x3f7f50, 'lam', .85, 0, 0], fr: [0x121212, 0x262626, 'lam', .7, 0, .2],
            pw: [0xe8e3d6, 0xf7f4ec, 'lam', .6, 0, .15], pb: [0x111111, 0x232323, 'lam', .6, 0, .15] },
};
let STYLE = 'pro', STYLE0 = null;
const STYLE_FN = { lam: laminateFn(13), marble: marbleFn(7), steel: steelFn(9) };
function styleMat(m, spec, key, rep){
  const [a, b, kind, rough, metal, coat] = spec, t = texPair('st-' + key + kind + a, 256, a, b, STYLE_FN[kind], rep || 1);
  m.map = t.map; m.roughnessMap = t.rough; m.color.setHex(0xffffff); m.roughness = Math.min(1, rough * 2); m.metalness = metal; m.clearcoat = coat; m.clearcoatRoughness = rough < .4 ? .08 : .3; m.needsUpdate = true;
}
function applyStyle(id){
  if (!M) return;
  const st = BOARD_STYLES[id] || BOARD_STYLES.pro, keys = ['lt', 'dk', 'frame', 'w', 'b'];
  if (!STYLE0) STYLE0 = Object.fromEntries(keys.map(k => [k, { map: M[k].map, roughnessMap: M[k].roughnessMap, roughness: M[k].roughness, metalness: M[k].metalness, clearcoat: M[k].clearcoat, clearcoatRoughness: M[k].clearcoatRoughness }]));
  for (const k of keys){ Object.assign(M[k], STYLE0[k]); M[k].color.setHex(0xffffff); M[k].needsUpdate = true; }
  if (st.lt){ styleMat(M.lt, st.lt, 'lt'); styleMat(M.dk, st.dk, 'dk'); styleMat(M.frame, st.fr, 'fr'); if (st.pw) styleMat(M.w, st.pw, 'pw'); if (st.pb) styleMat(M.b, st.pb, 'pb'); }
  if (st.art){
    // real material pictures: the squares come from a 4 x 4 set of different cuts, the frame is one picture of the whole frame
    const L = new T.TextureLoader(), put = (k, f) => { const c = ART[st.art + f]; const use = (t) => { if (STYLE !== id) return; M[k].map = t; M[k].needsUpdate = true; };
      if (c) return use(c); L.load('boards/' + st.art + '/' + f + '?v=' + ART_V, t => { t.encoding = T.sRGBEncoding; t.anisotropy = 8; ART[st.art + f] = t; use(t); }, undefined, () => {}); };
    put('lt', 'light.jpg'); put('dk', 'dark.jpg'); put('frame', 'frame.jpg');
  }
  // a set with real carved pieces and its own board (a 3D model): swap the board and the pieces once it has loaded
  if (st.model) loadModel(st.model);
  showModelBoard();
  const gen = st.model && MODEL[st.model] && MODEL[st.model].ready ? 'm-' + st.model : 'std';
  if (gen !== PGEN){ PGEN = gen; refreshPieces(); }
}
const ART = {}, ART_V = 2;
/* ---------------- sets made from a real 3D model (Poly Haven 'Chess Set', CC0) ----------------
   sets/<name>/set.bin holds one shape per piece type and the board, already in board units. */
const MODEL = {};
let PGEN = 'std';
function curModel(){ const st = BOARD_STYLES[STYLE]; const m = st && st.model && MODEL[st.model]; return m && m.ready ? m : null; }
function loadModel(name){
  if (MODEL[name]) return MODEL[name].p;
  const m = MODEL[name] = {};
  const base = 'sets/' + name + '/', V = '?v=1';
  m.p = (async () => {
    const meta = await (await fetch(base + 'set.json' + V)).json(), buf = await (await fetch(base + 'set.bin' + V)).arrayBuffer();
    const geo = {};
    for (const [k, e] of Object.entries(meta.parts)){
      const q = new Uint16Array(buf, e.pos, e.v * 3), n8 = new Int8Array(buf, e.nrm, e.v * 4), u16 = new Uint16Array(buf, e.uv, e.v * 2), I = e.big ? new Uint32Array(buf, e.idx, e.i) : new Uint16Array(buf, e.idx, e.i);
      const P = new Float32Array(e.v * 3), N = new Float32Array(e.v * 3), U = new Float32Array(e.v * 2);
      for (let i = 0; i < e.v; i++){ for (let j = 0; j < 3; j++){ P[i * 3 + j] = e.lo[j] + q[i * 3 + j] * e.sc[j]; N[i * 3 + j] = n8[i * 4 + j] / 127; } U[i * 2] = u16[i * 2] / 65535; U[i * 2 + 1] = u16[i * 2 + 1] / 65535; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1));
      g.computeBoundingSphere(); geo[k] = g;
    }
    const L = new T.TextureLoader(), tex = (f, srgb) => new Promise((ok) => L.load(base + f + V, (t) => { if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 8; ok(t); }, undefined, () => ok(null)));
    const [bd, bn, br, wd, wn, wr, kd, kn, kr] = await Promise.all([tex('board.jpg', 1), tex('board_n.jpg'), tex('board_r.jpg'), tex('pieces_w.jpg', 1), tex('pieces_w_n.jpg'), tex('pieces_w_r.jpg'), tex('pieces_b.jpg', 1), tex('pieces_b_n.jpg'), tex('pieces_b_r.jpg')]);
    const mat = (map, nm, rm, o) => new T.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, map, normalMap: nm, roughnessMap: rm, roughness: 1, metalness: 0, clearcoat: .45, clearcoatRoughness: .12, envMapIntensity: 1 }, o));
    m.mat = { w: mat(wd, wn, wr, { normalScale: new T.Vector2(.8, .8) }), b: mat(kd, kn, kr, { normalScale: new T.Vector2(.8, .8) }), board: mat(bd, bn, br, { clearcoat: .6, clearcoatRoughness: .08 }) };
    // the board keeps soft shadows like the other boards
    const softSh = T.ShaderChunk.lights_fragment_begin.replace('? getShadow( directionalShadowMap', '? 0.45 + 0.55 * getShadow( directionalShadowMap');
    m.mat.board.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', softSh).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.directSpecular *= 0.25;'); };
    m.geo = geo; m.hull = {}; m.ready = true;
    if (BOARD_STYLES[STYLE] && BOARD_STYLES[STYLE].model === name) applyStyle(STYLE);
  })().catch(() => { m.failed = true; });
  return m.p;
}
// the model's own board stands in for the drawn squares and frame
function showModelBoard(){
  if (!W) return; const md = curModel();
  if (!W.std) return;
  for (const o of W.std) o.visible = !md;
  W.mb = W.mb || new Map();
  if (md && !W.mb.has(md)){ const b = new T.Mesh(md.geo.board, md.mat.board); b.receiveShadow = true; b.castShadow = true; W.board.add(b); W.mb.set(md, b); }
  for (const [k, b] of W.mb) b.visible = k === md;
}
// pieces already standing were made for the old set: make them again
function refreshPieces(){
  if (!W || !W.active) return; const a = W.active;
  if (a.render3d && a.meshes){ for (const g of Object.values(a.meshes)) W.pieces.remove(g); a.meshes = {}; if (a.caps){ for (const g of Object.values(a.caps)) g.parent && g.parent.remove(g); a.caps = {}; } try { a.render3d(false); } catch(e){} }
}
function makeModelPiece(md, type, color){
  const grp = new T.Group(), mm = mats();
  const me = new T.Mesh(md.geo[type], md.mat[color]); me.castShadow = true; me.receiveShadow = true; grp.add(me);
  // the same crisp dark edge the other sets have, so a white piece never melts into a white square
  if (!md.hull[type]) md.hull[type] = hullGeo(md.geo[type], .016);
  const o = new T.Mesh(md.hull[type], mm.line[color]); o.userData.nopick = true; o.userData.outline = true; grp.add(o);
  grp.userData = { type, color, gen: PGEN };
  return grp;
}
function setStyle(id){ STYLE = BOARD_STYLES[id] ? id : 'pro'; applyStyle(STYLE); }
function texPair(key, size, a, b, fn, rep=1){
  if (TEXC[key]) return TEXC[key];
  const [c, r] = paint(size, a, b, fn);
  const map = new T.CanvasTexture(c), rough = new T.CanvasTexture(r);
  for (const t of [map, rough]){ t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; }
  map.encoding = T.sRGBEncoding;
  return (TEXC[key] = { map, rough });
}
function glyphCanvas(side){
  const S = 1024, [c, x] = cv(S, S); x.clearRect(0, 0, S, S);
  const m = S * .6 / 9.2, sq = (S - 2 * m) / 8;
  x.strokeStyle = 'rgba(232,194,122,.6)'; x.lineWidth = 3; x.strokeRect(m - 9, m - 9, S - 2 * m + 18, S - 2 * m + 18);
  // files a-h and ranks 1-8: big, bright and outlined so a beginner can read them from the chair
  x.font = `700 ${Math.round(m * .5)}px Georgia, 'Times New Roman', serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineJoin = 'round'; x.lineWidth = Math.round(m * .05); x.strokeStyle = 'rgba(30,16,6,.55)'; x.fillStyle = '#e8c27a';
  const g = (t, px, py, rot) => { x.save(); x.translate(px, py); x.rotate(rot); x.strokeText(t, 0, 0); x.fillText(t, 0, 0); x.restore(); };
  for (let i = 0; i < 8; i++){
    if (side === 'w') g(FILES[i], m + sq * (i + .5), S - m / 2, 0); else g(FILES[i], m + sq * (i + .5), m / 2, Math.PI);
  }
  // the row numbers hug the squares, so the board can run nearly edge to edge on a phone and they still show
  x.font = `700 ${Math.round(m * .46)}px Georgia, 'Times New Roman', serif`; x.lineWidth = Math.round(m * .05);
  for (let i = 0; i < 8; i++){
    if (side === 'w') g(String(i + 1), m * .7, S - m - sq * (i + .5), 0); else g(String(i + 1), S - m * .7, S - m - sq * (i + .5), Math.PI);
  }
  return c;
}
const LABELS = {};
function labelMat(sq, hot){
  const k = sq + (hot ? '!' : ''); if (LABELS[k]) return LABELS[k];
  const S = 128, [c, x] = cv(S, S); x.clearRect(0, 0, S, S);
  x.font = `800 ${hot ? 62 : 46}px -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineJoin = 'round'; x.lineWidth = hot ? 12 : 9; x.strokeStyle = hot ? 'rgba(60,30,0,.9)' : 'rgba(10,8,12,.75)'; x.fillStyle = hot ? '#ffd23f' : 'rgba(255,248,236,.92)';
  x.strokeText(sq, S / 2, S / 2 + 3); x.fillText(sq, S / 2, S / 2 + 3);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
  return (LABELS[k] = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
}
function softDot(inner='rgba(255,255,255,1)', outer='rgba(255,255,255,0)'){ const [c, x] = cv(64, 64); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, inner); g.addColorStop(.35, inner.replace(/[\d.]+\)$/, '.55)')); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); return t; }

/* ---------------- materials ---------------- */
let M = null;
const GHOST = new Map();
let TICK = null;
function ghostPiece(g, on){
  g.userData.ghost = on;
  g.traverse((m) => { if (!m.isMesh) return; if (m.userData.outline){ m.visible = !on; return; }
    if (on){ if (!m.userData.mat0) m.userData.mat0 = m.material; const k = m.userData.mat0; let gm = GHOST.get(k);
      if (!gm){ gm = k.clone(); gm.transparent = true; gm.opacity = .45; gm.depthWrite = false; gm.userData.ghost = 1; GHOST.set(k, gm); } m.material = gm; m.castShadow = false; }
    else if (m.userData.mat0){ m.material = m.userData.mat0; } });
}
function mats(){
  if (M) return M;
  // pieces are plain ivory and ebony, no wood grain: grain on a small piece reads as smears on a phone
  const solid = (hex) => { const [c, x] = cv(4, 4); x.fillStyle = '#' + hex.toString(16).padStart(6, '0'); x.fillRect(0, 0, 4, 4); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return { map: t, rough: null }; };
  const box = solid(0xecdcb8), ebo = solid(0x1d120c);
  const maple = texPair('maple', 512, 0xc79a62, 0xf1dcb2, woodFn(31, 30));
  const walnut = texPair('walnutSq', 512, 0x3b2112, 0x87593a, woodFn(47, 30));
  const frame = texPair('frame', 512, 0x24130a, 0x5e3a22, woodFn(53, 40));
  const felt = texPair('felt', 128, 0x0c2a17, 0x1f5a35, feltFn(5), 2);
  M = {
    w: new T.MeshPhysicalMaterial({ color: 0xffffff, map: box.map, roughness: .42, clearcoat: .8, clearcoatRoughness: .1, envMapIntensity: .9 }),
    b: new T.MeshPhysicalMaterial({ color: 0xffffff, map: ebo.map, roughness: .45, clearcoat: .55, clearcoatRoughness: .28, envMapIntensity: .8 }),
    felt: new T.MeshStandardMaterial({ color: 0xffffff, map: felt.map, roughness: 1 }),
    lt: new T.MeshPhysicalMaterial({ color: 0xffffff, map: maple.map, roughnessMap: maple.rough, roughness: .8, clearcoat: .35, clearcoatRoughness: .3 }),
    dk: new T.MeshPhysicalMaterial({ color: 0xffffff, map: walnut.map, roughnessMap: walnut.rough, roughness: .8, clearcoat: .35, clearcoatRoughness: .3 }),
    frame: new T.MeshPhysicalMaterial({ color: 0xffffff, map: frame.map, roughnessMap: frame.rough, roughness: .8, clearcoat: .5, clearcoatRoughness: .2 }),
    gold: new T.MeshStandardMaterial({ color: 0xe8c27a, roughness: .28, metalness: 1 }),
    star: new T.MeshStandardMaterial({ color: 0xffcf3f, emissive: 0xffa400, emissiveIntensity: .7, roughness: .35, metalness: .2, depthTest: false }),
    brass: new T.MeshStandardMaterial({ color: 0xc9a04e, roughness: .35, metalness: 1 }),
    glyph: {},
    dot: new T.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: .38, depthWrite: false }),
    ring: new T.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide }),
  };
  // the board keeps its soft reflections but never mirrors the sun: a low sun behind the coach used to wash out whole files
  // and a piece's shadow on the squares is a light shade, never a dark streak
  const softSh = T.ShaderChunk.lights_fragment_begin.replace('? getShadow( directionalShadowMap', '? 0.45 + 0.55 * getShadow( directionalShadowMap');
  for (const k of ['lt', 'dk', 'frame']) M[k].onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', softSh).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.directSpecular *= 0.1;'); };
  for (const s of ['w', 'b']){ const t = new T.CanvasTexture(glyphCanvas(s)); t.encoding = T.sRGBEncoding; t.anisotropy = 8; M.glyph[s] = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); }
  // pieces: a dark outline round light pieces, and a soft bright edge on dark pieces so they stand out on dark squares
  M.line = { w: new T.MeshBasicMaterial({ visible: false }), b: new T.MeshBasicMaterial({ visible: false }) };
  M.groove = { w: new T.MeshStandardMaterial({ color: 0x24140a, roughness: .6 }), b: new T.MeshStandardMaterial({ color: 0x8a6448, roughness: .45 }) };
  M.w.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', 'float cbLum = max(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.14); vec3 cbAlb = diffuseColor.rgb / max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.001);\n\tgl_FragColor.rgb = mix(gl_FragColor.rgb, cbAlb * cbLum, 0.85);\n\tfloat cbF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.2);\n\tgl_FragColor.rgb *= mix(1.0, 0.55, cbF);\n#include <tonemapping_fragment>'); };
  M.w.customProgramCacheKey = () => 'cb-piece-w2';
  M.b.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', 'float cbLum = min(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.3); vec3 cbAlb = diffuseColor.rgb / max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.001);\n\tgl_FragColor.rgb = mix(gl_FragColor.rgb, cbAlb * cbLum, 0.6);\n\tfloat cbR = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);\n\tgl_FragColor.rgb += vec3(0.42, 0.3, 0.2) * cbR;\n#include <tonemapping_fragment>'); };
  M.b.customProgramCacheKey = () => 'cb-piece-b2';
  M.mark = {};
  for (const [k, col, op] of [['last',0xf6d743,.36],['sel',0x5fe08a,.5],['chk',0xff2b2b,.55],['hint',0xb98cff,.55],['goal',0xffd23f,.55],['good',0x3fd06a,.5],['bad',0xff3b3b,.5],['to',0x5fe08a,.3]])
    M.mark[k] = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false });
  // goal, good and bad squares get a bright frame, not a fill, so you can still see whether the square is light or dark
  M.edge = {};
  for (const [k, col] of [['goal',0xffd23f],['good',0x3fd06a],['bad',0xff3b3b]]) M.edge[k] = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .95, depthWrite: false });
  M.tint = {};
  for (const [k, col] of [['goal',0xffd23f],['good',0x3fd06a],['bad',0xff3b3b]]) M.tint[k] = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .14, depthWrite: false });
  // a square a piece can get to in a lesson demo: a gold dot with a dark rim, easy to see on light and dark squares
  M.reach = new T.MeshBasicMaterial({ color: 0xffc21a, transparent: true, opacity: .97, depthWrite: false });
  M.reachRim = new T.MeshBasicMaterial({ color: 0x1d1b26, transparent: true, opacity: .8, depthWrite: false });
  M.gdot = new T.MeshBasicMaterial({ color: 0x2fbf62, transparent: true, opacity: .85, depthWrite: false });
  M.danger = new T.MeshBasicMaterial({ color: 0xff2b2b, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide });
  if (self.CB3D_STYLE) STYLE = BOARD_STYLES[self.CB3D_STYLE] ? self.CB3D_STYLE : 'pro';
  M.arrow = {};
  // arrows are drawn over the pieces (no depth test) with a dark edge, so a piece standing on the path never hides them
  M.arrowSq = {};
  for (const [k, col] of [['best',0x08b02b],['hint',0xe56a0a],['bad',0xff1217],['you',0xe56a0a]]){
    M.arrow[k] = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide, toneMapped: false });
    M.arrowSq[k] = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .5, depthWrite: false, toneMapped: false });
  }
  M.arrowEdge = new T.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  applyStyle(STYLE);
  return M;
}
// the coach's whole head, hat and hair included, as the corners of its box: all of them must stay clear of the note
function headBox(hp){
  const b = new T.Box3().setFromObject(hp), pts = [];
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new T.Vector3(x, y + (y === b.max.y ? .03 : 0), z));
  return pts;
}
// a square outline: the edge lights up and the middle shows the square's own color
function frameGeo(){
  const o = .47, i = .33, s = new T.Shape(); s.moveTo(-o, -o); s.lineTo(o, -o); s.lineTo(o, o); s.lineTo(-o, o); s.closePath();
  const h = new T.Path(); h.moveTo(-i, -i); h.lineTo(-i, i); h.lineTo(i, i); h.lineTo(i, -i); h.closePath(); s.holes.push(h);
  return new T.ShapeGeometry(s);
}
function tableMat(kind){
  const key = 'table-' + kind;
  if (M[key]) return M[key];
  let m;
  if (kind === 'stone'){ { const t = texPair('walnutT7', 512, 0x060201, 0x2a1609, woodFn(67, 9, .5), 2); m = new T.MeshPhongMaterial({ map: t.map, specular: 0x040302, shininess: 30 }); } }
  else if (kind === 'marble'){ const t = texPair('marbleT2', 512, 0x1c1916, 0x5c5048, marbleFn(7), 1); m = new T.MeshPhysicalMaterial({ map: t.map, roughnessMap: t.rough, roughness: 1, clearcoat: .6, clearcoatRoughness: .1 }); }
  else if (kind === 'steel'){ const t = texPair('steel2', 512, 0x2a2724, 0x5a5550, steelFn(9), 1); m = new T.MeshStandardMaterial({ map: t.map, roughnessMap: t.rough, roughness: 1, metalness: .9 }); }
  else if (kind === 'laminate'){ { const t = texPair('walnutT7', 512, 0x060201, 0x2a1609, woodFn(67, 9, .5), 2); m = new T.MeshPhongMaterial({ map: t.map, specular: 0x040302, shininess: 30 }); } }
  else if (kind === 'oak'){ const t = texPair('oak3', 512, 0x140904, 0x3a2210, woodFn(61, 22), 2); m = new T.MeshPhongMaterial({ map: t.map, specular: 0x040302, shininess: 30 }); }
  else { { const t = texPair('walnutT7', 512, 0x060201, 0x2a1609, woodFn(67, 9, .5), 2); m = new T.MeshPhongMaterial({ map: t.map, specular: 0x040302, shininess: 30 }); } }
  return (M[key] = m);
}

/* ---------------- pieces: turned Staunton profiles, sharp and smooth like a tournament set ---------------- */
const Y = 1.2;
let PG = null;
// a smooth curve through the control points (Catmull-Rom), so the turned profiles have round coves and beads, not flat cones
function sm(pts, n=3){ const o = []; for (let i = 0; i < pts.length - 1; i++){ const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
  for (let k = 0; k < n; k++){ const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); } }
  o.push(pts[pts.length - 1]); return o; }
function arc(cx, cy, r, a0, a1, n=12){ const o = []; for (let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }
// a raised round bead (a collar) on the outside of the profile, going up
// squashes a profile above the foot, so a piece keeps its old height
const squeeze = (pts, f) => pts.map(([r, y]) => [r, y > .3 ? .3 + (y - .3) * f : y]);
const bead = (r, y, h, n=10) => arc(r, y, h, -Math.PI / 2, Math.PI / 2, n);
function lathe(pts, seg=48){ const g = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y * Y)), seg); g.computeVertexNormals(); g.userData.pts = pts; g.userData.seg = seg; return g; }
// the same base on every piece: a wide foot, two beads and a cove up into the stem
const BASE = [[0,.012],[.352,.012], ...bead(.352, .048, .036, 6), [.338,.086], ...bead(.33, .112, .026, 5), ...sm([[.318,.138],[.29,.152],[.255,.175],[.232,.205],[.222,.235]], 2)];
// puts several shapes into one, so a piece stays a few draw calls
function mergeGeos(list){
  const parts = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; parts.forEach(g => { n += g.attributes.position.count; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  for (const g of parts){ const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); if (!g.attributes.normal) g.computeVertexNormals(); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += c; }
  const m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(P, 3)); m.setAttribute('normal', new T.BufferAttribute(N, 3)); m.setAttribute('uv', new T.BufferAttribute(U, 2)); return m;
}
// a slightly bigger copy of a shape, pushed out along its smoothed normals: drawn from the inside in a dark colour it gives the piece a crisp outline
function hullGeo(geo, t){
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), p = g.attributes.position, n = g.attributes.normal, acc = new Map(), key = (i) => Math.round(p.getX(i) * 2000) + ',' + Math.round(p.getY(i) * 2000) + ',' + Math.round(p.getZ(i) * 2000);
  for (let i = 0; i < p.count; i++){ const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(k, a); }
  for (let i = 0; i < p.count; i++){ const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; p.setXYZ(i, p.getX(i) + a[0] / l * t, p.getY(i) + a[1] / l * t, p.getZ(i) + a[2] / l * t); }
  p.needsUpdate = true; return g;
}
// the queen's coronet: the top of the cup is cut into eight sharp points
function crownPoints(g, y0, k=8){
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++){ const y = p.getY(i); if (y <= y0 * Y) continue; const a = Math.atan2(p.getX(i), p.getZ(i)) * k / (2 * Math.PI) + .5, s = Math.abs(a - Math.round(a)) * 2; // 0 at a point, 1 in a valley
    p.setY(i, y0 * Y + (y - y0 * Y) * (1 - .82 * Math.pow(s, .8))); }
  p.needsUpdate = true; g.computeVertexNormals(); g.userData.crown = [y0, k]; return g;
}
// smooth shading on a carved shape: faces that meet at a soft angle share one normal, sharp creases stay sharp
function smoothNormals(geo, deg=50){
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, cos = Math.cos(deg * Math.PI / 180), fn = [], by = new Map(), key = (i) => Math.round(p.getX(i) * 4000) + ',' + Math.round(p.getY(i) * 4000) + ',' + Math.round(p.getZ(i) * 4000);
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i += 3){ a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const n = c.sub(b).cross(a.sub(b)).normalize().clone(); for (let j = 0; j < 3; j++){ fn[i + j] = n; const k = key(i + j); if (!by.has(k)) by.set(k, []); by.get(k).push(i + j); } }
  const N = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++){ const s = new T.Vector3(); for (const j of by.get(key(i))) if (fn[j].dot(fn[i]) > cos) s.add(fn[j]); s.normalize(); N[i * 3] = s.x; N[i * 3 + 1] = s.y; N[i * 3 + 2] = s.z; }
  g.setAttribute('normal', new T.BufferAttribute(N, 3)); return g;
}
function pieceGeos(){
  if (PG) return PG;
  const ball = (r) => new T.SphereGeometry(r, 16, 10);
  PG = {
    // pawn: a tapered stem, a sharp collar and a round head
    p: [lathe([...BASE, ...sm([[.222,.235],[.18,.28],[.145,.35],[.124,.42],[.118,.45]], 6), [.14,.462], ...bead(.19, .485, .024, 8), [.16,.512], [.115,.52], ...sm([[.105,.53],[.098,.545]], 3), ...arc(0, .672, .15, -1.24, Math.PI / 2, 12)])],
    // rook: a straight tower with a collar, a hollow top and four notched battlements
    r: [lathe([...BASE, ...sm([[.222,.235],[.25,.27],[.236,.33],[.222,.46],[.222,.56],[.232,.6]], 6), [.255,.612], ...bead(.27, .63, .018, 6), [.255,.648], ...sm([[.258,.66],[.29,.69],[.302,.72],[.302,.8]], 5), [.29,.808], [.2,.808], [.19,.78], [0,.78]]), null],
    // bishop: a slim stem, a double collar, a tall mitre and a small ball on top
    b: [lathe([...BASE, ...sm([[.222,.235],[.18,.28],[.142,.36],[.116,.48],[.11,.58]], 6), [.13,.596], ...bead(.198, .615, .02, 7), [.16,.636], ...bead(.17, .652, .015, 6), [.12,.668], [.1,.672],
      ...sm([[.1,.672],[.15,.71],[.192,.77],[.198,.83],[.18,.9],[.14,.96],[.09,1.005],[.05,1.03]], 6), [.036,1.04], [.026,1.05], ...bead(.046, 1.06, .012, 4), [0,1.074]]), ball(.058)],
    // queen: a tall stem, a double collar, a flared cup cut into a pointed coronet with a ball on each point and a dome inside
    q: [crownPoints(lathe([...BASE, ...sm([[.222,.235],[.19,.28],[.155,.36],[.13,.5],[.12,.64],[.122,.7]], 6), [.15,.712], ...bead(.222, .735, .024, 8), [.18,.762], ...bead(.18, .778, .016, 6), [.12,.796],
      ...sm([[.115,.8],[.13,.85],[.17,.92],[.225,.99],[.262,1.04],[.272,1.09]], 6), [.262,1.1], [.245,1.09], [.215,1.02], [.17,1.0], ...sm([[.17,1.0],[.13,1.04],[.07,1.07],[0,1.08]], 3)], 64), 1.0), null, ball(.078), null],
    // king: the tallest stem, a double collar, a crown band, a domed cap, a collar and a cross on top
    k: [lathe(squeeze([...BASE, ...sm([[.222,.235],[.2,.28],[.162,.37],[.136,.55],[.128,.74],[.13,.79]], 6), [.16,.802], ...bead(.236, .826, .026, 8), [.19,.856], ...bead(.186, .872, .016, 6), [.13,.89],
      ...sm([[.124,.895],[.14,.95],[.19,1.03],[.236,1.09],[.248,1.11]], 6), [.238,1.12], ...sm([[.21,1.125],[.17,1.15],[.105,1.17],[.06,1.18]], 5), [.05,1.185], ...bead(.068, 1.2, .016, 6), [0,1.216]], .939)), null],
    n: [lathe([...BASE, ...sm([[.222,.235],[.25,.262],[.255,.285]], 4), [.24,.295], [0,.295]])],
    felt: new T.CylinderGeometry(.345, .345, .012, 48),
  };
  // the queen: a small ball on each of the eight points of the coronet
  { const bs = []; for (let i = 0; i < 8; i++){ const a = (i + .5) / 8 * Math.PI * 2, b = ball(.042); b.translate(Math.sin(a) * .27, 1.098 * Y + .03, Math.cos(a) * .27); bs.push(b); } PG.q[1] = mergeGeos(bs); }
  PG.q[3] = ball(.03);
  // the rook's six battlements, with a notch between each, like a castle wall
  const ms = new T.Shape(), mi = .2, mo = .302, ma = .7;
  ms.absarc(0, 0, mo, -ma / 2, ma / 2, false); ms.absarc(0, 0, mi, ma / 2, -ma / 2, true); ms.closePath();
  const rgs = []; for (let i = 0; i < 6; i++){ const rg = new T.ExtrudeGeometry(ms, { depth: .14, bevelEnabled: true, bevelThickness: .01, bevelSize: .008, bevelSegments: 2, curveSegments: 8 }); rg.rotateX(-Math.PI / 2); rg.rotateY(i * Math.PI / 3 + Math.PI / 6); rg.translate(0, .808 * Y, 0); rgs.push(rg); }
  PG.r[1] = mergeGeos(rgs);
  // the king's cross, with arms that flare out at the ends
  const cs = new T.Shape(), V2 = (x, y) => new T.Vector2(x, y);
  cs.moveTo(-.03, 0); cs.lineTo(.03, 0); cs.lineTo(.026, .1); cs.lineTo(.1, .085); cs.lineTo(.1, .165); cs.lineTo(.026, .15); cs.lineTo(.042, .25); cs.lineTo(-.042, .25); cs.lineTo(-.026, .15); cs.lineTo(-.1, .165); cs.lineTo(-.1, .085); cs.lineTo(-.026, .1); cs.closePath();
  const cg = new T.ExtrudeGeometry(cs, { depth: .045, bevelEnabled: true, bevelThickness: .016, bevelSize: .012, bevelSegments: 2 }); cg.scale(1.5, 1.5, 1.3); cg.translate(0, 0, -.03); PG.k[1] = cg;
  // the knight: a thick arched neck, a slimmer head bent forward with a long face, round cheeks, two ears and an open mouth
  const taper = (g, x0, span, lo) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), t = Math.min(1, Math.max(0, (x0 - x) / span)), ear = y > 1.01 ? .7 : 1; p.setZ(i, p.getZ(i) * (lo + (1 - lo) * Math.sqrt(t)) * ear); } };
  const neck = new T.Shape();
  neck.moveTo(-.22, .29); neck.lineTo(.16, .29);
  neck.splineThru([V2(.19, .36), V2(.175, .45), V2(.13, .55), V2(.07, .66), V2(0, .78), V2(-.07, .9)]);
  neck.splineThru([V2(-.13, .92), V2(-.2, .82), V2(-.24, .66), V2(-.258, .5), V2(-.25, .38), V2(-.22, .29)]);
  const ng = new T.ExtrudeGeometry(neck, { depth: .2, bevelEnabled: true, bevelThickness: .07, bevelSize: .04, bevelSegments: 4, curveSegments: 14 });
  ng.translate(0, 0, -.1); { const p = ng.attributes.position; for (let i = 0; i < p.count; i++){ const k = Math.min(1, Math.max(0, (p.getY(i) - .5) / .35)); p.setZ(i, p.getZ(i) * (1 - .38 * k)); } } ng.scale(1, Y, 1);
  const sh = new T.Shape();
  sh.moveTo(.05, .62);
  sh.splineThru([V2(.15, .565), V2(.27, .55), V2(.375, .555)]); // under the jaw
  sh.lineTo(.41, .572); sh.lineTo(.35, .6); sh.lineTo(.43, .622); // the open mouth
  sh.splineThru([V2(.445, .665), V2(.425, .715), V2(.365, .8), V2(.285, .895), V2(.2, .975), V2(.17, 1.0)]); // the nose and the long face, up to the brow
  sh.lineTo(.16, 1.095); sh.lineTo(.11, 1.02); // front ear
  sh.lineTo(.07, 1.08); sh.lineTo(.015, 1.005); // back ear
  sh.splineThru([V2(-.06, .985), V2(-.1, .9), V2(-.06, .76), V2(.05, .62)]); // the back of the head and the jaw line
  const hg = new T.ExtrudeGeometry(sh, { depth: .13, bevelEnabled: true, bevelThickness: .06, bevelSize: .035, bevelSegments: 4, curveSegments: 12 });
  hg.translate(0, 0, -.065); taper(hg, .45, .5, .55); hg.scale(1, Y, 1);
  // round cheeks on both sides of the jaw
  const ck = []; for (const s of [-1, 1]){ const c = new T.SphereGeometry(.092, 16, 10); c.scale(1.1, 1.05, .28); c.translate(.095, .7 * Y, s * .112); ck.push(c); }
  const hgs = mergeGeos([smoothNormals(ng), smoothNormals(hg), ...ck]);
  // the mane: a ridge of carved locks down the back of the neck
  const mane = new T.Shape(); mane.moveTo(-.3, .42);
  const back = [[-.3, .42], [-.29, .58], [-.255, .73], [-.19, .86], [-.1, .955], [-.01, 1.02]], locks = [];
  for (let i = 0; i < back.length - 1; i++){ const [x0, y0] = back[i], [x1, y1] = back[i + 1], nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny); locks.push([(x0 + x1) / 2 + nx / l * .026, (y0 + y1) / 2 + ny / l * .026], [x1, y1]); }
  locks.forEach(([x, y]) => mane.lineTo(x, y)); mane.lineTo(.02, .97);
  mane.splineThru([V2(-.07, .93), V2(-.15, .85), V2(-.2, .74), V2(-.225, .6), V2(-.235, .42)]); mane.closePath();
  const mg = new T.ExtrudeGeometry(mane, { depth: .07, bevelEnabled: true, bevelThickness: .03, bevelSize: .018, bevelSegments: 3, curveSegments: 8 }); mg.translate(0, 0, -.035); mg.scale(1, Y, 1);
  PG.n.push(hgs, smoothNormals(mg), new T.SphereGeometry(.026, 10, 6));
  PG.hull = new Map();
  return PG;
}
// the outline copy of a shape, made once and shared
function hullOf(geo){ const H = pieceGeos().hull; if (!H.has(geo)){ const u = geo.userData; let src = geo; // a turned shape's outline needs fewer turns than the shape itself
    if (u.pts){ src = lathe(u.pts, Math.round(u.seg / 2)); if (u.crown) crownPoints(src, u.crown[0], u.crown[1]); } H.set(geo, hullGeo(src, .018)); } return H.get(geo); }
function makePiece(type, color){
  { const md = curModel(); if (md) return makeModelPiece(md, type, color); }
  const g = pieceGeos()[type], m = mats()[color], grp = new T.Group(), mm = mats();
  const add = (geo, x=0, y=0, z=0, mat=m) => { const me = new T.Mesh(geo, mat); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; grp.add(me); return me; };
  // a crisp dark edge round each main shape, so a light piece never melts into a light square
  const line = (me) => { const o = new T.Mesh(hullOf(me.geometry), mm.line[color]); o.position.copy(me.position); o.rotation.copy(me.rotation); o.scale.copy(me.scale); o.castShadow = false; o.receiveShadow = false; o.userData.nopick = true; o.userData.outline = true; grp.add(o); return me; };
  line(add(g[0])); const fe = add(pieceGeos().felt, 0, .006, 0, mm.felt); fe.castShadow = false;
  const groove = mm.groove[color];
  if (type === 'r'){ line(add(g[1])); }
  if (type === 'b'){ const tb = line(add(g[1], 0, 1.074 * Y + .052)); tb.userData.nopick = tb.userData.top = true; // the mitre's slit: a dark cut slanting across the front
    const cut = add(new T.BoxGeometry(.05, .22, .44), .05, .865 * Y, 0, groove); cut.rotation.z = .62; cut.castShadow = false; cut.userData.nopick = true; }
  if (type === 'q'){ for (const t of [line(add(g[1])), line(add(g[2], 0, 1.08 * Y + .05)), add(g[3], 0, 1.08 * Y + .145)]) t.userData.nopick = t.userData.top = true; }
  if (type === 'k'){ const tk = line(add(g[1], 0, 1.16 * Y - .012)); tk.userData.nopick = tk.userData.top = true; } // thin tops don't steal taps meant for the piece behind
  if (type === 'n'){ const KN = self.CB3D_KN != null ? self.CB3D_KN : 3.6; const h = add(g[1]); h.rotation.y = KN; line(h); const mn = add(g[2]); mn.rotation.y = KN; line(mn); // the head turned to show its profile: seen from the front a flat horse head reads as a plain post
    for (const s of [-1, 1]){ const lx = .21, lz = s * .106; const e = add(g[3], lx * Math.cos(KN) + lz * Math.sin(KN), .875 * Y, -lx * Math.sin(KN) + lz * Math.cos(KN), groove); e.scale.set(1.15, .9, .6); e.castShadow = false; e.userData.nopick = true;
      const nz = s * .042, nx = .468; const n = add(g[3], nx * Math.cos(KN) + nz * Math.sin(KN), .665 * Y, -nx * Math.sin(KN) + nz * Math.cos(KN), groove); n.scale.setScalar(.62); n.castShadow = false; n.userData.nopick = true; } }
  grp.userData = { type, color, gen: PGEN };
  return grp;
}
function setPieceFacing(g, color, side){ if (g.userData.type === 'n') g.rotation.y = color === 'w' ? 0 : Math.PI; }

/* ---------------- props on the table, one per place ---------------- */
function propFor(kind){
  const g = new T.Group(); const add = (geo, mat, x=0, y=0, z=0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; g.add(m); return m; };
  const L = (pts, seg=64) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg);
  const ceramic = new T.MeshPhysicalMaterial({ color: 0xf6f3ee, roughness: .25, clearcoat: 1, clearcoatRoughness: .05 });
  let steamAt = null, light = null;
  if (kind === 'teacup' || kind === 'coffee'){
    add(L([[0,0],[1.1,0],[1.25,.06],[1.3,.12],[.6,.1],[0,.12]]), ceramic);
    add(L([[0,.12],[.45,.12],[.5,.16],[.72,.4],[.82,.85],[.84,.95],[.78,.95],[.75,.86],[.66,.42],[.45,.22],[0,.22]]), ceramic);
    const liquid = new T.Mesh(new T.CircleGeometry(.76, 48), new T.MeshPhysicalMaterial({ color: kind === 'coffee' ? 0x5a3a24 : 0x9a5a22, roughness: .1, clearcoat: 1 })); liquid.rotation.x = -Math.PI / 2; liquid.position.y = .8; g.add(liquid);
    if (kind === 'coffee'){ const foam = new T.Mesh(new T.RingGeometry(.15, .42, 48), new T.MeshStandardMaterial({ color: 0xe8d2b0, roughness: .8 })); foam.rotation.x = -Math.PI / 2; foam.position.y = .805; g.add(foam); }
    const h = add(new T.TorusGeometry(.24, .055, 14, 32, Math.PI * 1.25), ceramic, .86, .55, 0); h.rotation.z = -Math.PI * .62;
    if (kind === 'teacup'){ const rim = add(new T.TorusGeometry(.835, .012, 6, 64), mats().gold, 0, .95, 0); rim.rotation.x = Math.PI / 2; }
    steamAt = new T.Vector3(0, .9, 0); g.scale.setScalar(.95);
  } else if (kind === 'can'){
    const [c, x] = cv(512, 256); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#b3122b'); gr.addColorStop(1, '#6a0816'); x.fillStyle = gr; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#fff'; x.font = 'bold 70px Georgia, serif'; x.textAlign = 'center'; x.fillText('BULLY', 128, 140); x.fillText('BULLY', 384, 140); x.font = 'italic 34px Georgia, serif'; x.fillText('cola', 128, 185); x.fillText('cola', 384, 185);
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 210); x.bezierCurveTo(170, 180, 340, 240, 512, 205); x.stroke();
    const lt = new T.CanvasTexture(c); lt.encoding = T.sRGBEncoding;
    const alu = new T.MeshStandardMaterial({ color: 0xd8dde2, roughness: .25, metalness: 1 });
    add(L([[0,0],[.5,0],[.62,.1],[.66,.25],[.66,.3],[0,.3]]), alu);
    const body = add(new T.CylinderGeometry(.66, .66, 1.6, 64, 1, true), new T.MeshPhysicalMaterial({ map: lt, metalness: .6, roughness: .3, clearcoat: 1, clearcoatRoughness: .08 }), 0, 1.1, 0);
    add(L([[.66,1.9],[.62,2.05],[.52,2.14],[.54,2.18],[0,2.18]]), alu);
    add(new T.BoxGeometry(.32, .03, .18), alu, .1, 2.2, 0);
    g.rotation.y = .8;
  } else if (kind === 'bottle'){
    const plastic = new T.MeshPhysicalMaterial({ color: 0xdff1ff, roughness: .06, transmission: .9, transparent: true, opacity: .55, clearcoat: 1 });
    add(L([[0,0],[.5,0],[.55,.06],[.56,1.8],[.5,2.0],[.3,2.4],[.24,2.55],[.24,2.62],[0,2.62]], 48), plastic);
    add(new T.CylinderGeometry(.53, .53, 1.6, 48), new T.MeshPhysicalMaterial({ color: 0xbfe3ff, roughness: 0, transmission: .95, transparent: true, opacity: .35 }), 0, .85, 0);
    add(new T.CylinderGeometry(.27, .27, .26, 32), new T.MeshStandardMaterial({ color: 0x1f77d0, roughness: .4 }), 0, 2.74, 0);
    const [c, x] = cv(512, 128); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#1f77d0'; x.font = 'bold 54px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('SPRING', 256, 82);
    const lb = new T.CanvasTexture(c); lb.encoding = T.sRGBEncoding; add(new T.CylinderGeometry(.565, .565, .55, 48, 1, true), new T.MeshStandardMaterial({ map: lb, roughness: .5 }), 0, 1.2, 0);
  } else if (kind === 'mug'){
    const enamel = new T.MeshPhysicalMaterial({ color: 0xf2f0ea, roughness: .3, clearcoat: .8 }), rim = new T.MeshStandardMaterial({ color: 0x1d2a3a, roughness: .4 });
    add(L([[0,0],[.68,0],[.72,.05],[.74,1.25],[.7,1.25],[.68,.08],[0,.08]]), enamel);
    add(new T.TorusGeometry(.72, .035, 10, 48), rim, 0, 1.25, 0).rotation.x = Math.PI / 2;
    const h = add(new T.TorusGeometry(.3, .05, 12, 32, Math.PI * 1.2), enamel, .78, .66, 0); h.rotation.z = -Math.PI * .6;
    const tea = new T.Mesh(new T.CircleGeometry(.68, 40), new T.MeshPhysicalMaterial({ color: 0x3a2414, roughness: .1, clearcoat: 1 })); tea.rotation.x = -Math.PI / 2; tea.position.y = 1.02; g.add(tea);
    steamAt = new T.Vector3(0, 1.1, 0);
  } else if (kind === 'crystal'){
    add(L([[0,0],[.7,0],[.72,.08],[.5,.2],[.38,.5],[.55,.62],[0,.62]]), mats().brass);
    add(new T.SphereGeometry(.95, 64, 48), new T.MeshPhysicalMaterial({ color: 0xeaf6ff, roughness: 0, transmission: 1, transparent: true, opacity: .4, clearcoat: 1, ior: 1.5 }), 0, 1.5, 0);
    const core = new T.Mesh(new T.SphereGeometry(.25, 24, 18), new T.MeshBasicMaterial({ color: 0x9fd9ff, transparent: true, opacity: .45 })); core.position.y = 1.5; g.add(core); g.userData.core = core;
    light = new T.PointLight(0x9fd9ff, .5, 8, 2); light.position.y = 1.5; g.add(light);
  } else if (kind === 'lantern'){
    const glass = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transmission: .9, transparent: true, opacity: .35 });
    add(L([[0,0],[.6,0],[.65,.06],[.65,1.4],[.58,1.48],[0,1.48]], 48), glass);
    add(new T.CylinderGeometry(.35, .38, .5, 32), new T.MeshStandardMaterial({ color: 0xf4ead6, roughness: .9 }), 0, .26, 0);
    const flame = new T.Mesh(new T.SphereGeometry(.07, 12, 10), new T.MeshBasicMaterial({ color: 0xffc46a })); flame.scale.set(1, 2, 1); flame.position.y = .66; g.add(flame); g.userData.flame = flame;
    light = new T.PointLight(0xffa848, .9, 14, 2); light.position.y = .8; light.castShadow = false; g.add(light);
  }
  g.userData.steamAt = steamAt; g.userData.light = light;
  g.scale.multiplyScalar(.62);
  return g;
}

/* ---------------- life in the air ---------------- */
function makeFx(kind){
  const grp = new T.Group(); grp.userData = { kind, parts: [] };
  const N = { pollen: 0, motes: 0, dust: 0, sparkle: 0, fireflies: 26, steam: 0 }[kind] || 0;
  if (N){
    const pos = new Float32Array(N * 3), seeds = [];
    for (let i = 0; i < N; i++){ const p = [(Math.random() - .5) * 26, Math.random() * 12 + .5, -Math.random() * 18 + 4]; pos.set(p, i * 3); seeds.push({ p, v: [(Math.random() - .5) * .2, (Math.random() - .3) * .12, (Math.random() - .5) * .2], ph: Math.random() * 6 }); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const col = { pollen: 0xfff2d0, motes: 0xfff8ea, dust: 0xe6eef8, sparkle: 0xffe0b0, fireflies: 0xd8ff8a }[kind];
    const size = { pollen: .16, motes: .07, dust: .08, sparkle: .12, fireflies: .26 }[kind];
    const mat = new T.PointsMaterial({ color: col, size, map: softDot(), transparent: true, opacity: kind === 'fireflies' ? 1 : .65, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true });
    const pts = new T.Points(geo, mat); grp.add(pts); grp.userData.pts = pts; grp.userData.seeds = seeds;
  }
  return grp;
}
function stepFx(fx, t, dt){
  const u = fx.userData; if (!u.pts) return;
  const a = u.pts.geometry.attributes.position, tt = t / 1000;
  u.seeds.forEach((s, i) => {
    if (u.kind === 'fireflies'){ s.p[0] += Math.sin(tt * .7 + s.ph) * dt * .5; s.p[1] += Math.cos(tt * .9 + s.ph * 2) * dt * .3; s.p[2] += Math.sin(tt * .5 + s.ph * 3) * dt * .5; }
    else { s.p[0] += (s.v[0] + Math.sin(tt * .3 + s.ph) * .08) * dt; s.p[1] += (s.v[1] + Math.cos(tt * .4 + s.ph) * .05) * dt; s.p[2] += s.v[2] * dt; }
    if (s.p[1] > 13 || s.p[1] < .2 || Math.abs(s.p[0]) > 14 || s.p[2] > 6 || s.p[2] < -16){ s.p = [(Math.random() - .5) * 26, Math.random() * 10 + 1, -Math.random() * 18 + 4]; }
    a.setXYZ(i, s.p[0], s.p[1], s.p[2]);
  });
  a.needsUpdate = true;
  if (u.kind === 'fireflies') u.pts.material.opacity = .55 + Math.sin(tt * 2.3) * .35;
  if (u.kind === 'sparkle') u.pts.material.opacity = .35 + Math.max(0, Math.sin(tt * 3.1)) * .4;
}
let STEAMTEX = null;
function steamPuffs(scene){ const arr = []; STEAMTEX = STEAMTEX || softDot('rgba(255,255,255,.9)');
  for (let i = 0; i < 14; i++){ const s = new T.Sprite(new T.SpriteMaterial({ map: STEAMTEX, transparent: true, opacity: 0, depthWrite: false, color: 0xffffff })); s.userData.life = Math.random(); scene.add(s); arr.push(s); } return arr; }

/* ---------------- ambient sound, made live ---------------- */
const Sound = {
  ctx: null, master: null, on: true, LEVEL: .09, FX: .45, chord: 0, cur: null, nodes: [], timers: [],
  unlock(){ if (this.ctx || !this.on) return; const AC = self.AudioContext || self.webkitAudioContext; if (!AC) return; try { this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0; const soft = this.ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1700; soft.Q.value = .5; this.master.connect(soft); soft.connect(this.ctx.destination); if (this.cur) this.start(this.cur, true); } catch(e){ this.ctx = null; } },
  noise(){ const c = this.ctx, n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < n; i++){ const w = Math.random() * 2 - 1; b0 = .997 * b0 + w * .029; b1 = .985 * b1 + w * .032; b2 = .95 * b2 + w * .048; d[i] = (b0 + b1 + b2 + w * .02) * .9; } const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s; },
  bed(type, freq, q, gain, lfoRate=0, lfoDepth=0){ const c = this.ctx, s = this.noise(), f = c.createBiquadFilter(), g = c.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain * this.FX; s.connect(f); f.connect(g); g.connect(this.master);
    if (lfoRate){ const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = lfoRate; lg.gain.value = lfoDepth * this.FX; l.connect(lg); lg.connect(g.gain); l.start(); this.nodes.push(l); } s.start(); this.nodes.push(s); },
  tone(freq, dur, vol, type='sine', glide=0, attack=.025, raw=false){ const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime; if (!raw) vol *= this.FX; o.type = type; o.frequency.setValueAtTime(freq, t); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * glide), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .05); },
  every(minS, maxS, fn){ const go = () => { const id = setTimeout(() => { if (this.cur && !document.hidden) fn(); go(); }, (minS + Math.random() * (maxS - minS)) * 2800); this.timers.push(id); }; go(); },
  bird(){ const base = 2600 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) setTimeout(() => this.ctx && this.tone(base * (1 + Math.random() * .2), .1 + Math.random() * .08, .028, 'sine', .8 + Math.random() * .4, .03), i * (110 + Math.random() * 100)); },
  /* a soft jazz-cafe layer: slow electric-piano chords and the odd quiet note, far in the background */
  jazz(){ const P = [[146.8,174.6,220,261.6,329.6],[98,123.5,174.6,220,329.6],[130.8,164.8,196,246.9,293.7],[110,138.6,196,233.1,329.6],[146.8,174.6,220,261.6,329.6],[98,146.8,174.6,246.9,329.6],[130.8,164.8,246.9,293.7,392],[130.8,164.8,196,246.9,293.7]];
    const play = () => { if (!this.ctx || !this.cur || document.hidden) return; const ch = P[this.chord++ % P.length];
      ch.forEach((f, i) => setTimeout(() => { if (!this.ctx) return; this.tone(f, 5.5, .022 - i * .002, 'sine', 0, .09, true); this.tone(f * 2, 2.2, .004, 'triangle', 0, .05, true); }, i * 28));
      if (Math.random() < .45) setTimeout(() => this.ctx && this.tone(ch[2 + Math.floor(Math.random() * 3)] * 2, 1.6, .012, 'sine', 0, .04, true), 1700 + Math.random() * 1500); };
    const go = () => { const id = setTimeout(() => { play(); go(); }, 4200 + Math.random() * 900); this.timers.push(id); }; this.timers.push(setTimeout(play, 1200)); go(); },
  stop(){ this.nodes.forEach(n => { try { n.stop(); } catch(e){} }); this.nodes = []; this.timers.forEach(clearTimeout); this.timers = []; },
  start(kind, force){
    if (!force && kind === this.cur) return; this.cur = kind; if (!this.ctx) return;
    this.stop(); const g = this.master.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(this.on ? this.LEVEL : 0, t + 2.5);
    if (!['study', 'lake', 'night', 'vault', 'arctic', 'library', 'stage', 'gym'].includes(kind)) this.jazz();
    if (kind === 'park'){ this.bed('lowpass', 500, .5, .5, .07, .25); this.bed('bandpass', 1800, .4, .06, .11, .04); this.every(1.2, 5, () => this.bird()); this.every(8, 20, () => this.tone(180 + Math.random() * 60, 1.6, .03, 'sine', .8, .4)); }
    else if (kind === 'sunroom'){ this.bed('lowpass', 300, .5, .2); this.every(1, 1, () => this.tone(3200, .03, .03, 'sine')); this.every(4, 12, () => this.bird()); }
    else if (kind === 'rec'){ this.bed('bandpass', 450, .8, .5, .3, .2); this.bed('bandpass', 900, 1.5, .18, .5, .12); this.every(2, 7, () => this.tone(90, .25, .08, 'sine', .5)); this.every(5, 14, () => this.tone(1800 + Math.random() * 800, .12, .03, 'triangle', 1.5)); }
    else if (kind === 'canal'){ this.bed('bandpass', 420, .7, .45, .2, .2); this.bed('lowpass', 260, .7, .35, .12, .22); this.every(3, 9, () => this.tone(2900 + Math.random() * 1500, .35, .04, 'sine', 1, .025)); this.every(5, 14, () => this.bird()); }
    else if (kind === 'drill'){ this.bed('lowpass', 140, 1, .5); const c = this.ctx, o = c.createOscillator(), og = c.createGain(); o.frequency.value = 120; og.gain.value = .015; o.connect(og); og.connect(this.master); o.start(); this.nodes.push(o); this.every(4, 11, () => this.tone(700 + Math.random() * 400, .9, .05, 'triangle', .6, .025)); }
    else if (kind === 'promenade'){ this.bed('lowpass', 700, .5, .7, .09, .5); this.bed('highpass', 2500, .3, .05, .09, .04); this.every(5, 13, () => { const f = 1500 + Math.random() * 500; this.tone(f, .45, .05, 'triangle', .55, .02); setTimeout(() => this.ctx && this.tone(f * .9, .35, .04, 'triangle', .5, .02), 380); }); }
    else if (kind === 'forest'){ this.bed('lowpass', 650, .5, .45, .25, .3); this.every(.8, 3, () => this.bird()); this.every(9, 22, () => { for (let i = 0; i < 9; i++) setTimeout(() => this.ctx && this.tone(950, .03, .06, 'sine', .8), i * 70); }); }
    else if (kind === 'beach'){ this.bed('lowpass', 600, .5, .8, .075, .6); this.bed('highpass', 2800, .3, .05, .075, .045); this.every(6, 15, () => { const f = 1600 + Math.random() * 400; this.tone(f, .4, .05, 'triangle', .55, .02); }); }
    else if (kind === 'city'){ this.bed('lowpass', 180, .7, .6, .05, .2); this.bed('bandpass', 700, .8, .12, .3, .06); this.every(4, 10, () => this.tone(150, 1.8, .04, 'triangle', .6, .5)); this.every(10, 25, () => { this.tone(420, .22, .03, 'triangle'); setTimeout(() => this.ctx && this.tone(520, .3, .03, 'triangle'), 260); }); }
    else if (kind === 'desert' || kind === 'mountain'){ this.bed('bandpass', 380, .7, .55, .08, .45); this.bed('highpass', 3200, .3, .03, .11, .025); this.every(12, 28, () => this.tone(2300, .9, .035, 'sine', .55, .05)); if (kind === 'mountain') this.every(7, 18, () => this.bird()); }
    else if (kind === 'centralpark'){ this.bed('lowpass', 170, .7, .4, .05, .15); this.bed('lowpass', 520, .5, .25, .07, .15); this.every(1.5, 6, () => this.bird()); this.every(20, 45, () => { this.tone(392, .35, .018, 'triangle', 1, .05); setTimeout(() => this.ctx && this.tone(330, .45, .018, 'triangle', 1, .05), 380); }); }
    else if (kind === 'paris'){ this.bed('bandpass', 620, .6, .32, .18, .14); this.bed('lowpass', 200, .7, .2, .05, .08); this.every(2, 6, () => this.tone(2900 + Math.random() * 900, .09, .022, 'sine', 1, .004 + .02)); this.every(16, 36, () => this.tone(150, 2.2, .02, 'triangle', 1.25, .6)); this.every(9, 22, () => this.bird()); }
    else if (kind === 'tokyo'){ this.bed('highpass', 1900, .3, .1, .2, .04); this.bed('lowpass', 190, .7, .4, .04, .12); this.every(.6, 2.2, () => this.tone(1700 + Math.random() * 900, .05, .015, 'sine', .7)); this.every(16, 34, () => { this.tone(1046, .28, .02, 'sine'); setTimeout(() => this.ctx && this.tone(784, .4, .02, 'sine'), 320); }); }
    else if (kind === 'arctic'){ this.bed('bandpass', 300, .6, .42, .05, .35); this.bed('highpass', 3000, .3, .02, .07, .015); this.every(20, 42, () => this.tone(72, 1.6, .03, 'sine', .7, .3)); }
    else if (kind === 'study'){ this.bed('lowpass', 120, .7, .12, .02, .03); this.every(.36, .36, () => this.tone(2400, .012, .004, 'triangle')); this.every(18, 40, () => this.bed && this.tone(900 + Math.random() * 300, .25, .004, 'sine', .7, .12)); }
    else if (kind === 'lake'){ this.bed('lowpass', 260, .6, .22, .06, .12); this.every(4, 9, () => this.tone(320 + Math.random() * 120, .6, .012, 'sine', .8, .2)); this.every(25, 55, () => { this.tone(740, 1.4, .02, 'sine', 1.25, .4); setTimeout(() => this.ctx && this.tone(980, 1.6, .016, 'sine', .8, .3), 1500); }); }
    else if (kind === 'vault'){ const c = this.ctx, o = c.createOscillator(), og = c.createGain(); o.frequency.value = 60; og.gain.value = .006; o.connect(og); og.connect(this.master); o.start(); this.nodes.push(o); this.bed('lowpass', 110, .7, .14, .02, .03); this.every(14, 30, () => { for (let i = 0; i < 4; i++) setTimeout(() => this.ctx && this.tone(2600, .015, .02, 'square', 1, .002), i * 170); }); }
    else if (kind === 'cafe'){ this.bed('bandpass', 520, .7, .32, .15, .12); this.bed('bandpass', 1100, .9, .08, .3, .05); this.every(2, 6, () => this.tone(3100 + Math.random() * 1200, .07, .02, 'sine', 1, .004)); this.every(18, 40, () => this.bed && this.tone(160, 2.5, .015, 'sine', 1, .8)); }
    else if (kind === 'poolhall'){ this.bed('bandpass', 480, .7, .3, .12, .12); this.every(4, 11, () => { this.tone(1900, .04, .05, 'triangle', 1, .002); if (Math.random() < .6) setTimeout(() => this.ctx && this.tone(1700, .04, .035, 'triangle', 1, .002), 120 + Math.random() * 200); }); this.every(10, 24, () => this.tone(300, .3, .015, 'sine', .6, .02)); }
    else if (kind === 'stage'){ this.bed('lowpass', 160, .7, .18, .03, .05); this.every(16, 38, () => this.tone(230, .5, .01, 'sawtooth', .8, .15)); this.every(30, 70, () => { for (let i = 0; i < 10; i++) setTimeout(() => this.ctx && this.tone(2200 + Math.random() * 1400, .02, .01, 'triangle'), i * 60 + Math.random() * 40); }); }
    else if (kind === 'gym'){ this.bed('lowpass', 200, .7, .3, .05, .1); this.every(1.2, 3.5, () => { this.tone(70, .18, .12, 'sine', .5, .005); if (Math.random() < .5) setTimeout(() => this.ctx && this.tone(80, .15, .09, 'sine', .5, .005), 220); }); this.every(9, 20, () => { for (let i = 0; i < 6; i++) setTimeout(() => this.ctx && this.tone(1200, .02, .02, 'triangle'), i * 260); }); this.every(30, 60, () => this.tone(1320, 1.6, .03, 'sine', 1, .002)); }
    else if (kind === 'station'){ this.bed('bandpass', 400, .5, .42, .08, .15); this.bed('lowpass', 90, .8, .3, .03, .25); this.every(22, 50, () => { [659, 523, 587, 392].forEach((f, i) => setTimeout(() => this.ctx && this.tone(f, .9, .03, 'sine', 1, .02), i * 420)); }); this.every(5, 12, () => this.tone(1500 + Math.random() * 400, .05, .015, 'triangle')); }
    else if (kind === 'market'){ this.bed('bandpass', 600, .6, .5, .2, .2); this.bed('bandpass', 1400, .9, .1, .35, .06); this.every(1.5, 4, () => this.tone(2800 + Math.random() * 1500, .06, .015, 'sine', 1, .003)); this.every(8, 18, () => this.tone(330 + Math.random() * 120, .5, .02, 'triangle', .85, .05)); this.every(3, 7, () => this.bird()); }
    else if (kind === 'library'){ this.bed('lowpass', 150, .7, .22, .03, .06); this.every(9, 22, () => { this.tone(330 + Math.random() * 40, .5, .006, 'sine', 1, .2); }); this.every(14, 30, () => this.tone(1900, .05, .006, 'triangle')); }
    else if (kind === 'night'){ this.bed('lowpass', 250, .5, .25, .05, .15); this.every(.35, .9, () => { const f = 4300 + Math.random() * 300; for (let i = 0; i < 3; i++) setTimeout(() => this.ctx && this.tone(f, .035, .03, 'sine'), i * 45); }); this.every(6, 15, () => this.tone(330, .5, .03, 'sine', .9, .1)); }
  },
  setOn(v){ this.on = v; if (!this.ctx) return; const g = this.master.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v && this.cur ? this.LEVEL : 0, t + .6); },
  fadeOut(){ if (!this.ctx || !this.cur) return; const g = this.master.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 1.2); const was = this.cur; this.cur = null; setTimeout(() => { if (!this.cur) this.stop(); }, 1400); },
};
if (typeof document !== 'undefined'){ const u = () => Sound.unlock(); document.addEventListener('pointerdown', u, true); document.addEventListener('touchend', u, true); document.addEventListener('visibilitychange', () => { if (Sound.ctx) document.hidden ? Sound.ctx.suspend() : Sound.ctx.resume(); }); }

/* ---------------- the rival across the table ----------------
   Each coach sits in the chair opposite you: a sculpted figure in their colors, hat and glasses,
   resting their arms on the table. They breathe, look at the board, and pull faces when they talk. */
const LOOK = {
  carla:    { skin: '#c98d6b', shirt: '#ff9f1c', hair: 'cap', hc: '#ff7b00', short: 1, acc: [['vest', '#d8ff3f'], ['whistle', '#c0c0c0']] },
  mo:       { skin: '#7b4b32', shirt: '#2f5d9e', hair: 'cap', hc: '#1f3e6e', acc: [['mustache', '#2a1a12'], ['badge', '#ffd23f']] },
  fran:     { skin: '#f2c6a0', shirt: '#3a7d44', hair: 'long', hc: '#c8682c', acc: [] },
  benny:    { skin: '#e9b48e', shirt: '#ffffff', hair: 'chef', hc: '#ffffff', acc: [['mustache', '#6b4423']] },
  brick:    { skin: '#5c3a28', shirt: '#16141c', hair: 'bald', hc: '#2b1b12', short: 1, acc: [['shades'], ['chain', '#c0c0c0']], big: 1.12 },
  jimmy:    { skin: '#f1c9a5', shirt: '#2b7de9', hair: 'capback', hc: '#ff7a00', short: 1, acc: [], small: .9 },
  pete:     { skin: '#d8a782', shirt: '#6b705c', hair: 'beanie', hc: '#8d99ae', acc: [['beard', '#9c8f80']] },
  sal:      { skin: '#a8714e', shirt: '#2c3e75', hair: 'cap', hc: '#1f2a52', acc: [['badge', '#ffd23f']], sleepy: true },
  ike:      { skin: '#f3d0b0', shirt: '#ffffff', hair: 'paper', hc: '#ff5d8f', acc: [['bowtie', '#ff5d8f']] },
  bully:    { skin: '#d39b78', shirt: '#5a3a26', hair: 'buzz', hc: '#3a2e28', short: 1, acc: [], big: 1.04 },
  dave:     { skin: '#e9b48e', shirt: '#f4f1ea', hair: 'fringe', hc: '#5a4636', acc: [['mustache', '#3b2a1f'], ['bowtie', '#c0392b']] },
  kai:      { skin: '#c68a62', shirt: '#1d1b26', hair: 'beanie', hc: '#2ec4b6', short: 1, acc: [] },
  gertie:   { skin: '#efc5a2', shirt: '#8e6cc0', hair: 'bun', hc: '#cfcfd6', acc: [['glasses', '#c9a227'], ['pearls', '#ffffff'], ['earrings', '#f4f1ea']], small: .94 },
  scratch:  { skin: '#6e4630', shirt: '#2a1f3d', hair: 'side', hc: '#1d1b26', short: 1, acc: [['headphones', '#ff2e7a'], ['shades'], ['chain', '#ffd23f']] },
  prodigy:  { skin: '#e9b48e', shirt: '#2442a8', hair: 'side', hc: '#6b4226', short: 1, acc: [], small: .86 },
  carl:     { skin: '#e8b08a', shirt: '#d62828', hair: 'visor', hc: '#f8f8f8', short: 1, acc: [['whistle', '#c0c0c0']] },
  pip:      { skin: '#f0cdb2', shirt: '#6b4f2a', hair: 'fringe', hc: '#e6e6ef', acc: [['glasses', '#3d2b1f'], ['bowtie', '#c9a227'], ['mustache', '#e6e6ef']] },
  ex:       { skin: '#e8ab80', shirt: '#ff8a3d', hair: 'long', hc: '#7a2e2e', acc: [['shadesup'], ['earrings', '#ffd23f']] },
  tony:     { skin: '#d9a27a', shirt: '#fdfdfd', hair: 'slick', hc: '#1d1b26', acc: [['mustache', '#1d1b26'], ['chain', '#ffd23f']], big: 1.06 },
  sarge:    { skin: '#b9764f', shirt: '#556b2f', hair: 'army', hc: '#4b5d2a', acc: [['mustache', '#3b2a1f']], stern: true },
  frost:    { skin: '#f1d3c2', shirt: '#e8dcc8', hair: 'bun', hc: '#1d1418', acc: [['earrings', '#e8e8f0']] },
  vic:      { skin: '#8a5a3c', shirt: '#4a1d6e', hair: 'slick', hc: '#1d1b26', acc: [['shades'], ['chain', '#ffd23f']] },
  count:    { skin: '#e4dce8', shirt: '#1d1b26', hair: 'slick', hc: '#1d1b26', acc: [['cape', '#7a1f3d']] },
  robo:     { robot: true, skin: '#c8d0dc', shirt: '#3a4152', hc: '#8892a6', acc: [] },
  madame:   { skin: '#d9a07a', shirt: '#1d1b26', hair: 'long', hc: '#e6e6ef', acc: [['monocle', '#ffd23f'], ['chain', '#ffd23f']] },
  sora:     { skin: '#f0d2b4', shirt: '#f4f4f4', hair: 'bun', hc: '#1d1b26', acc: [['headband', '#d7263d']] },
  delphine: { skin: '#f5d6c6', shirt: '#6a0dad', hair: 'long', hc: '#e8d5a3', acc: [['earrings', '#ffffff'], ['pearls', '#ffffff']] },
  winters:  { skin: '#e6c3a8', shirt: '#5b4636', hair: 'fringe', hc: '#f0f0f0', acc: [['beard', '#f0f0f0'], ['glasses', '#3d2b1f']] },
  blitz:    { skin: '#b97a56', shirt: '#1d3557', hair: 'tricorn', hc: '#1d1b26', acc: [['eyepatch']] },
  pops:     { skin: '#e7b48f', shirt: '#9a7a52', hair: 'cap', hc: '#6b5a45', acc: [['beard', '#ececec'], ['mustache', '#ececec']] },
  closer:   { skin: '#d8a27a', shirt: '#1e2230', hair: 'slick', hc: '#16141c', acc: [] },
  vault:    { skin: '#c9a184', shirt: '#2b3340', hair: 'slick', hc: '#3a3a40', acc: [['glasses', '#16141c']] },
  kingmaker:{ skin: '#8d5a3b', shirt: '#16141c', hair: 'side', hc: '#1d1b26', acc: [['cape', '#3a0ca3'], ['beard', '#1d1b26'], ['goldcrown']], big: 1.06 },
};
const RIVAL_S = 12;          // meters to board units (a square is about 7.4 cm here)
const RIVAL_Z = self.CB3D_RZ || 13.4;          // how far back the chair is from the middle of the board
const RIVAL_Y = self.CB3D_RY != null ? self.CB3D_RY : .36;           // lifts them so their forearms rest on the table top
const GAME_PHI = .6;           // games: steep enough that every front pawn shows, with the coach across the table
const SEAT_Z = 9.2;            // games: the coach's chair, just past the table's edge
// the coach at a given size, chin just above the table top, so their face shows over the far edge
function seatRival(k, lift = .5){
  const r = W.rival; if (!r) return; r.scale.setScalar(r.userData.baseS * k);
  r.userData.seat = { y: 0, z: SEAT_Z }; applySide(W.side); r.updateMatrixWorld(true);
  const hp = r.userData.rival && r.userData.rival.head, chin = hp ? hp.localToWorld(new T.Vector3(0, -.1, 0)).y : 2.29 * k; // the chin, whatever the hair does
  r.userData.seat = { y: lift - chin, z: SEAT_Z }; r.userData.seatK = [k, lift]; applySide(W.side);
}
function rivalMats(L){
  const c = (h) => new T.Color(h);
  const skin = new T.MeshPhysicalMaterial({ color: c(L.skin), roughness: .55, clearcoat: .06, clearcoatRoughness: .6, envMapIntensity: .9 });
  const cloth = (h, r = .88) => new T.MeshStandardMaterial({ color: c(h), roughness: r, envMapIntensity: .8 });
  const hair = new T.MeshPhysicalMaterial({ color: c(L.hc), roughness: .42, clearcoat: .25, clearcoatRoughness: .4, envMapIntensity: .9 });
  const dark = new T.MeshStandardMaterial({ color: c(0x1a1014), roughness: .5 });
  return { skin, shirt: cloth(L.shirt), hair, cloth, dark, white: new T.MeshPhysicalMaterial({ color: c(0xf4f1ec), roughness: .25, clearcoat: .6 }),
    iris: new T.MeshPhysicalMaterial({ color: c(0x24160e), roughness: .15, clearcoat: 1 }), lip: new T.MeshStandardMaterial({ color: c(L.robot ? 0x1b1f2a : 0x5e2524), roughness: .6 }),
    metal: (h) => new T.MeshStandardMaterial({ color: c(h), roughness: .3, metalness: 1 }), glass: new T.MeshPhysicalMaterial({ color: c(0x0c0c10), roughness: .08, metalness: .3, clearcoat: 1 }) };
}
// a rounded limb from one point to another
function limb(a, b, r1, r2, mat, seg = 18){
  const A = new T.Vector3(...a), B = new T.Vector3(...b), L = A.distanceTo(B);
  const g = new T.Group();
  const cyl = new T.Mesh(new T.CylinderGeometry(r2, r1, L, seg, 1, true), mat);
  cyl.position.copy(A).add(B).multiplyScalar(.5);
  cyl.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  const j1 = new T.Mesh(new T.SphereGeometry(r1, seg, 12), mat); j1.position.copy(A);
  const j2 = new T.Mesh(new T.SphereGeometry(r2, seg, 12), mat); j2.position.copy(B);
  g.add(cyl, j1, j2); return g;
}
const ball = (r, mat, pos = [0, 0, 0], sc = [1, 1, 1], seg = 28) => { const m = new T.Mesh(new T.SphereGeometry(r, seg, Math.round(seg * .7)), mat); m.position.set(...pos); m.scale.set(...sc); return m; };
/* ---------------- his painted rivals, seated across the table ----------------
   Each is his own painting, cut from its colored square: a flat portrait standing just past the board's far edge,
   tilted to face you, with the table top hiding the lower chest so they read as sitting there. */
const PAINT = { // fx: where the face sits across the picture; chin: chin height from the top
  pops: { fx: .5, chin: .76 }, gertie: { fx: .55, chin: .7 }, prodigy: { fx: .57, chin: .6 },
  closer: { fx: .46, chin: .7 }, frost: { fx: .52, chin: .68 }, bully: { fx: .6, chin: .7 } };
const PAINT_PHI = self.CB3D_PPHI || .86, PAINT_Z = self.CB3D_PZ || 7.4, PAINT_CUT = .1, PAINT_ROOM = self.CB3D_PROOM || .25, TABLE_Y = -.32;
let PAINT_SH = null;
function makePainted(id){
  const P = PAINT[id], root = new T.Group(), body = new T.Group(); root.add(body);
  const tx = new T.TextureLoader().load(`rivals/${id}-cut.webp?v=1`); tx.encoding = T.sRGBEncoding; tx.anisotropy = 4;
  const g = new T.PlaneGeometry(1, 1); g.translate(-(P.fx - .5), .5, 0);   // bottom edge on the origin, face centered
  const mat = new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, color: 0xe2c4a4 });
  const pic = new T.Mesh(g, mat); pic.renderOrder = 5; body.add(pic);
  // a soft shadow on the table in front of them
  if (!PAINT_SH){ const [c, x] = cv(256, 128), gr = x.createRadialGradient(128, 128, 6, 128, 128, 126); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.save(); x.scale(1, .5); x.fillRect(0, 0, 256, 256); x.restore(); PAINT_SH = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }); }
  const sh = new T.Mesh(new T.PlaneGeometry(1.15, .34), PAINT_SH); sh.rotation.x = -Math.PI / 2; sh.renderOrder = 2; root.add(sh);
  // a point on the face, for the camera's sums and for the talk bubble's tail
  const head = new T.Object3D(); head.position.set(0, 1 - P.chin * .55, 0); body.add(head);
  root.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = false; o.userData.nopick = true; } });
  const parts = { root, body, head, pic, sh, painted: true, id, base: {}, tilt: 0, mood: 'idle' };
  root.userData.rival = parts; root.userData.painted = true; root.userData.baseS = 1;
  return root;
}
// size and place the portrait so the top of the head sits just under the screen's top band
function placePainted(root, c, yTop){
  const p = root.userData.rival, z = PAINT_Z;
  const at = (s) => { const tilt = Math.atan2(c.position.y - (TABLE_Y + s * .55), Math.hypot(c.position.x, c.position.z) + z) * .9;
    root.scale.setScalar(s); p.tilt = tilt; p.body.rotation.x = -tilt;
    const yb = TABLE_Y - PAINT_CUT * s * Math.cos(tilt);
    root.userData.seat = { y: yb, z }; applySide(W.side); root.updateMatrixWorld(true);
    p.sh.position.set(0, (TABLE_Y + .004 - yb) / s, .62 / s + .02); };
  const topY = (s) => { at(s); return p.body.localToWorld(new T.Vector3(0, 1, 0)).project(c).y; };
  let lo = 1.5, hi = 16; for (let i = 0; i < 22; i++){ const m = (lo + hi) / 2; if (topY(m) < yTop) lo = m; else hi = m; }
  at(lo); p.s = lo;
}
function stepPainted(p, t, dt){
  const tt = t / 1000, b = p.body, m = p.mood;
  const lean = p.lean ? Math.max(0, 1 - (t - p.lean) / 1100) : 0, reach = lean > 0 ? Math.sin(Math.PI * (1 - lean)) : 0;
  const fresh = p.since ? Math.max(0, 1 - (t - p.since) / 900) : 0;
  b.position.y = Math.sin(tt * 1.25) * .006 + (m === 'happy' ? Math.abs(Math.sin(tt * 11)) * .02 * fresh : 0) + (m === 'talk' ? Math.abs(Math.sin(tt * 8)) * .004 : 0);
  b.scale.set(1 + Math.sin(tt * 1.25) * .003, 1 + Math.sin(tt * 1.25) * .005, 1);
  b.rotation.x = -p.tilt - reach * .07 - (m === 'think' ? .03 : 0) + (m === 'happy' ? .02 : 0);
  b.rotation.z = Math.sin(tt * .45) * .008 + (m === 'smug' ? .035 : m === 'think' ? -.025 : 0) + (m === 'mad' ? Math.sin(tt * 38) * .02 * fresh : 0);
  b.position.x = Math.sin(tt * .3) * .006;
  if (p.until && t > p.until){ p.until = 0; p.mood = 'idle'; }
}
function makeRival(id){
  if (PAINT[id] && !self.CB3D_FIGURES) return makePainted(id);
  const L = LOOK[id]; if (!L) return null;
  const m = rivalMats(L), has = (k) => L.acc.some(a => a[0] === k), accC = (k) => (L.acc.find(a => a[0] === k) || [])[1];
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const k = (L.big || L.small || 1);
  // torso, leaning in over the board
  const prof = [[0, -.32], [.15, -.32], [.155, -.15], [.165, 0], [.18, .13], [.19, .22], [.17, .28], [.11, .315], [.06, .325], [0, .325]].map(([x, y]) => new T.Vector2(x, y));
  const torso = new T.Mesh(new T.LatheGeometry(prof, 40), m.shirt); torso.scale.set(1.06, 1, .66); body.add(torso);
  if (has('vest')){ const v = new T.Mesh(new T.LatheGeometry(prof.slice(1, 8).map(p => new T.Vector2(p.x * 1.03 + .002, p.y)), 40, Math.PI * .62, Math.PI * 1.76), m.cloth(accC('vest'), .7)); v.scale.copy(torso.scale); body.add(v); }
  if (has('cape')){ const cp = new T.Mesh(new T.CylinderGeometry(.2, .3, .7, 32, 1, true, Math.PI * .55, Math.PI * .9), m.cloth(accC('cape'), .6)); cp.material.side = T.DoubleSide; cp.position.set(0, -.04, -.03); cp.scale.set(1.2, 1, .75); body.add(cp);
    const col = new T.Mesh(new T.CylinderGeometry(.13, .19, .12, 32, 1, true, Math.PI * .5, Math.PI), cp.material); col.position.set(0, .33, -.02); col.scale.set(1, 1, .8); body.add(col); }
  const shL = [-.175, .255, .0], shR = [.175, .255, .0];
  // neck and head
  const collar = new T.Mesh(new T.TorusGeometry(.062, .013, 10, 32), m.cloth(new T.Color(L.shirt).multiplyScalar(.82).getStyle(), .85)); collar.rotation.x = Math.PI / 2 - .25; collar.position.set(0, .318, .012); collar.scale.set(1.05, 1, 1); body.add(collar);
  const neck = new T.Mesh(new T.CylinderGeometry(.05, .057, .14, 20), m.skin); neck.position.set(0, .37, .01); body.add(neck);
  const head = new T.Group(); head.position.set(0, .485, .025); head.scale.setScalar(1.16); body.add(head);
  const face = new T.Group(); head.add(face);
  const parts = { root, body, head, torso };
  if (L.robot){
    const box = new T.Mesh(new T.BoxGeometry(.2, .2, .19, 4, 4, 4), m.metal(0xc8d0dc)); box.material.roughness = .35; head.add(box);
    const visor = new T.Mesh(new T.BoxGeometry(.16, .07, .01), m.glass); visor.position.set(0, .02, .096); head.add(visor);
    const eyeM = new T.MeshBasicMaterial({ color: 0x5fe1ff }); parts.eyeM = eyeM;
    head.add(ball(.016, eyeM, [-.04, .02, .1]), ball(.016, eyeM, [.04, .02, .1]));
    const ant = new T.Mesh(new T.CylinderGeometry(.006, .006, .08, 8), m.metal(0x9aa3b4)); ant.position.set(0, .14, 0); head.add(ant, ball(.018, eyeM, [0, .185, 0]));
    head.add(new T.Mesh(new T.BoxGeometry(.02, .07, .07), m.metal(0x8892a6)).translateX(-.11), new T.Mesh(new T.BoxGeometry(.02, .07, .07), m.metal(0x8892a6)).translateX(.11));
    const mouth = new T.Group(); mouth.position.set(0, -.05, .096); head.add(mouth);
    for (let i = 0; i < 5; i++){ const b = new T.Mesh(new T.BoxGeometry(.012, .016, .004), m.lip); b.position.x = (i - 2) * .02; mouth.add(b); }
    parts.mouths = { neutral: mouth }; parts.robot = mouth;
  } else {
    head.add(ball(.1, m.skin, [0, .01, 0], [.86, 1.06, .97], 40));
    head.add(ball(.083, m.skin, [0, -.045, .014], [.82, .78, .9], 32));
    head.add(ball(.028, m.skin, [-.087, -.005, -.005], [.42, 1, .75], 16), ball(.028, m.skin, [.087, -.005, -.005], [.42, 1, .75], 16));
    // eyes, lids, brows
    const eye = (x) => { const g = new T.Group(); g.position.set(x, .014, .078);
      const wh = ball(.02, m.white, [0, 0, 0], [1, .82, .62], 20); const ir = ball(.0118, m.iris, [0, 0, .011], [1, 1, .5], 16);
      const lid = new T.Mesh(new T.SphereGeometry(.0215, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.skin); lid.scale.set(1, .9, .7); lid.rotation.x = -.35;
      g.add(wh, ir, lid); g.userData = { ir, lid }; face.add(g); return g; };
    parts.eyes = [eye(-.035), eye(.035)];
    const brow = (x, s) => { const b = ball(.024, m.hair, [x, .044, .088], [1.35, .26, .38], 16); b.material = L.hair === 'bald' || L.hair === 'fringe' ? m.cloth(new T.Color(L.hc).lerp(new T.Color(L.skin), .25).getStyle(), .8) : m.hair; b.userData.x = x; b.userData.s = s; face.add(b); return b; };
    parts.brows = [brow(-.037, -1), brow(.037, 1)];
    face.add(ball(.017, m.skin, [0, -.01, .096], [.75, 1.15, 1.05], 18));
    // mouths: one shape shows at a time
    const mz = .093, my = -.054;
    const arc = (r, a, up) => { const t = new T.Mesh(new T.TorusGeometry(r, .0045, 8, 24, a), m.lip); t.rotation.z = up ? Math.PI * 1.5 - a / 2 : Math.PI * .5 - a / 2; t.position.set(0, my + (up ? .7 : -.7) * r, mz); t.scale.z = .6; face.add(t); return t; };
    const flat = ball(.026, m.lip, [0, my, mz], [1, .26, .3], 16); face.add(flat);
    const open = new T.Group(); open.position.set(0, my - .004, mz - .002);
    open.add(ball(.017, m.dark, [0, 0, 0], [1.05, .75, .35], 18), ball(.012, m.white, [0, .009, .002], [1.1, .25, .3], 12)); face.add(open);
    const smirk = arc(.024, Math.PI * .5, true); smirk.position.x = .008; smirk.rotation.z += .45;
    parts.mouths = { neutral: flat, happy: arc(.026, Math.PI * .75, true), mad: arc(.024, Math.PI * .62, false), talk: open, smug: smirk };
    // hair and hats
    // hair is a shell tipped back, so the hairline sits on the forehead and the face stays clear
    const H = L.hair, cap = (r = 1.03, phi = .5, tilt = .4) => { const d = new T.Mesh(new T.SphereGeometry(.1 * r, 36, 16, 0, Math.PI * 2, 0, Math.PI * phi), m.hair); d.scale.set(.88, 1.06, .99); d.position.y = .012; d.rotation.x = -tilt; return d; };
    if (H === 'cap' || H === 'capback' || H === 'capside' || H === 'army' || H === 'propeller'){
      const hat = new T.Group(); head.add(hat);
      const d = cap(1.08, .5, 0); d.position.y = .068; d.scale.y = .92; hat.add(d);
      const crown = new T.Mesh(new T.CylinderGeometry(.095, .095, .04, 36, 1, true), m.hair); crown.position.y = .058; crown.scale.set(.88 * 1.08 / .95 * .95, 1, 1.07 * .99); hat.add(crown);
      if (H === 'army'){ const band = new T.Mesh(new T.CylinderGeometry(.093, .093, .05, 36, 1, true), m.hair); band.position.y = .05; band.scale.set(.9, 1, 1); hat.add(band); }
      const brim = new T.Mesh(new T.CylinderGeometry(.075, .072, .012, 32, 1, false, -Math.PI / 2, Math.PI), m.hair); brim.scale.set(1, 1, 1.12); brim.position.set(0, .05, .074); brim.rotation.x = .32;
      const br = new T.Group(); br.add(brim); hat.add(br);
      br.rotation.y = H === 'capback' ? Math.PI : H === 'capside' ? -Math.PI * .45 : 0;
      if (H === 'propeller'){ hat.children[0].material = m.cloth(L.hc, .5); brim.material = m.cloth('#ff4f6d', .5);
        const pr = new T.Group(); pr.position.y = .135; const st = new T.Mesh(new T.CylinderGeometry(.004, .004, .03, 8), m.dark); pr.add(st);
        const bl = new T.Mesh(new T.BoxGeometry(.11, .003, .022), m.cloth('#ff4f6d', .5)); bl.position.y = .016; pr.add(bl); parts.prop = bl; hat.add(pr); }
      if (H === 'capside') hat.add(ball(.012, m.cloth('#ff4f6d', .5), [0, .125, 0]));
    } else if (H === 'beanie'){
      const d = cap(1.1, .5, .22); d.scale.y = 1.2; d.position.y = .03; head.add(d);
      const fold = new T.Mesh(new T.TorusGeometry(.088, .016, 10, 36), m.hair); fold.rotation.x = Math.PI / 2; fold.position.y = .045; fold.rotation.x = Math.PI / 2 - .22; fold.scale.set(.98, 1.08, 1); head.add(fold);
    } else if (H === 'long'){
      head.add(cap(1.06));
      const back = ball(.105, m.hair, [0, -.06, -.04], [1, 1.7, .6], 32); head.add(back);
      head.add(ball(.05, m.hair, [-.085, -.06, .01], [.45, 1.8, .9], 18), ball(.05, m.hair, [.085, -.06, .01], [.45, 1.8, .9], 18));
      const fr = ball(.07, m.hair, [0, .085, .04], [1.2, .38, .55], 24); head.add(fr);
    } else if (H === 'slick' || H === 'side'){
      const d = cap(1.04); head.add(d); head.add(ball(.08, m.hair, [0, .075, .02], [1.05, .45, .9], 24));
      if (H === 'side') head.add(ball(.05, m.hair, [-.035, .085, .04], [1.2, .45, .8], 18));
    } else if (H === 'buzz'){
      const d = cap(1.012, .5, .3); head.add(d);
    } else if (H === 'bun'){
      head.add(cap(1.05)); head.add(ball(.045, m.hair, [0, .11, -.05], [1, .9, 1], 20));
    } else if (H === 'fringe'){
      const f = new T.Mesh(new T.TorusGeometry(.083, .022, 10, 32, Math.PI * 1.25), m.hair); f.rotation.set(Math.PI / 2, 0, Math.PI * -.125 + Math.PI); f.position.set(0, .0, -.008); f.scale.set(1, 1.15, 1); f.rotation.x = Math.PI / 2 - .25; head.add(f);
    } else if (H === 'chef'){
      const band = new T.Mesh(new T.CylinderGeometry(.092, .092, .06, 32), m.cloth('#ffffff', .9)); band.position.y = .085; band.scale.z = 1.05; head.add(band);
      for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; head.add(ball(.05, band.material, [Math.cos(a) * .055, .16, Math.sin(a) * .055])); } head.add(ball(.06, band.material, [0, .18, 0]));
    } else if (H === 'paper'){
      head.add(cap(1.02));
      const ph = new T.Mesh(new T.CylinderGeometry(.0, .12, .07, 3, 1), m.cloth('#ffffff', .8)); ph.scale.set(1, 1, .35); ph.rotation.y = Math.PI / 2; ph.position.y = .12; head.add(ph);
      const st = new T.Mesh(new T.BoxGeometry(.012, .016, .17), m.cloth(L.hc, .7)); st.position.y = .095; head.add(st);
    } else if (H === 'visor'){
      head.add(cap(1.02));
      const band = new T.Mesh(new T.CylinderGeometry(.095, .095, .03, 36, 1, true), m.cloth(L.hc, .6)); band.position.y = .065; band.scale.set(.9, 1, 1); head.add(band);
      const brim = new T.Mesh(new T.CylinderGeometry(.075, .075, .007, 32, 1, false, -Math.PI / 2, Math.PI), m.cloth('#c8102e', .5)); brim.position.set(0, .055, .07); brim.scale.set(1, 1.6, 1.1); brim.rotation.x = .3; head.add(brim);
    } else if (H === 'tricorn'){
      head.add(cap(1.02));
      const tri = new T.Mesh(new T.CylinderGeometry(.16, .17, .05, 3), m.hair); tri.position.y = .1; tri.rotation.y = Math.PI / 6 + Math.PI; head.add(tri);
      head.add(ball(.09, m.hair, [0, .12, 0], [1, .55, 1])); const trim = new T.Mesh(new T.TorusGeometry(.16, .006, 6, 3), m.metal(0xc9a04e)); trim.rotation.set(Math.PI / 2, 0, Math.PI / 6); trim.position.y = .125; head.add(trim);
    }
    // things on the face and head
    if (has('beard')){ const bd = ball(.083, m.cloth(accC('beard'), .9), [0, -.07, .02], [.86, .85, .9], 28); head.add(bd); }
    if (has('mustache')){ const mc = m.cloth(accC('mustache'), .85); face.add(ball(.022, mc, [-.017, -.035, .092], [1.1, .45, .5], 14), ball(.022, mc, [.017, -.035, .092], [1.1, .45, .5], 14)); }
    const rim = (r, mat, x) => { const t = new T.Mesh(new T.TorusGeometry(r, .003, 8, 28), mat); t.position.set(x, .014, .098); return t; };
    if (has('glasses')){ const gm = m.metal(accC('glasses')); gm.metalness = .3; face.add(rim(.024, gm, -.036), rim(.024, gm, .036));
      const bridge = new T.Mesh(new T.CylinderGeometry(.003, .003, .022, 6), gm); bridge.rotation.z = Math.PI / 2; bridge.position.set(0, .018, .1); face.add(bridge);
      for (const s of [-1, 1]){ const arm = new T.Mesh(new T.CylinderGeometry(.0025, .0025, .09, 6), gm); arm.rotation.x = Math.PI / 2; arm.position.set(s * .06, .016, .055); face.add(arm); } }
    if (has('shades') || has('shadesup')){ const sh = new T.Group(); for (const x of [-.036, .036]) sh.add(ball(.026, m.glass, [x, 0, 0], [1.1, .72, .25], 18));
      const br = new T.Mesh(new T.BoxGeometry(.12, .006, .006), m.glass); br.position.y = .01; sh.add(br);
      sh.position.set(0, has('shadesup') ? .085 : .016, has('shadesup') ? .07 : .1); if (has('shadesup')) sh.rotation.x = -.5; face.add(sh); if (!has('shadesup')) parts.shades = true; }
    if (has('monocle')){ face.add(rim(.024, m.metal(accC('monocle')), .036)); }
    if (has('eyepatch')){ face.add(ball(.026, m.dark, [.036, .016, .094], [1, .9, .3])); const st = new T.Mesh(new T.TorusGeometry(.1, .003, 6, 40), m.dark); st.rotation.set(0, Math.PI / 2, -.35); st.scale.set(1, 1, .86); head.add(st); parts.patch = true; }
    if (has('headband')){ const hb = new T.Mesh(new T.TorusGeometry(.09, .01, 8, 36), m.cloth(accC('headband'), .7)); hb.rotation.x = Math.PI / 2 - .12; hb.position.y = .06; hb.scale.set(.96, 1.08, 1); head.add(hb); }
    if (has('headphones')){ const hm = m.cloth(accC('headphones'), .4); const band = new T.Mesh(new T.TorusGeometry(.1, .008, 8, 32, Math.PI), hm); band.position.y = .0; head.add(band);
      head.add(ball(.032, hm, [-.095, -.005, 0], [.6, 1, 1]), ball(.032, hm, [.095, -.005, 0], [.6, 1, 1])); }
    if (has('earrings')){ const em = m.metal(accC('earrings')); for (const s of [-1, 1]){ const e = new T.Mesh(new T.TorusGeometry(.012, .002, 6, 18), em); e.position.set(s * .088, -.04, 0); e.rotation.y = Math.PI / 2; head.add(e); } }
    if (has('tiara')){ const tm = m.metal(accC('tiara')); const g = new T.Group(); g.position.y = .085; g.rotation.x = -.25; head.add(g);
      const band = new T.Mesh(new T.TorusGeometry(.085, .004, 6, 40, Math.PI), tm); band.rotation.x = Math.PI / 2; band.rotation.z = Math.PI; g.add(band);
      for (let i = 0; i < 5; i++){ const a = Math.PI * (.2 + i * .15), sp = new T.Mesh(new T.ConeGeometry(.008, i === 2 ? .045 : .028, 6), tm); sp.position.set(Math.cos(a) * .085, .015, Math.sin(a) * .085); g.add(sp); } }
    if (has('goldcrown')){ const gm = m.metal(0xe8c27a); const cr = new T.Mesh(new T.CylinderGeometry(.075, .07, .045, 32, 1, true), gm); cr.material.side = T.DoubleSide; cr.position.y = .11; head.add(cr);
      for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; const sp = new T.Mesh(new T.ConeGeometry(.012, .035, 6), gm); sp.position.set(Math.cos(a) * .072, .148, Math.sin(a) * .072); head.add(sp); head.add(ball(.006, gm, [Math.cos(a) * .072, .168, Math.sin(a) * .072])); } }
  }
  // things on the chest
  if (has('chain')){ const ch = new T.Mesh(new T.TorusGeometry(.085, .007, 8, 36), m.metal(accC('chain'))); ch.position.set(0, .26, .075); ch.rotation.x = Math.PI / 2 - 1.15; ch.scale.set(1.05, 1.25, 1); body.add(ch); }
  if (has('pearls')){ const pm = m.white; for (let i = 0; i < 15; i++){ const a = Math.PI * (.12 + i / 14 * .76); body.add(ball(.009, pm, [Math.cos(a) * .085, .29 - Math.sin(a) * .045, .045 + Math.sin(a) * .04], [1, 1, 1], 10)); } }
  if (has('bowtie')){ const bm = m.cloth(accC('bowtie'), .5); for (const s of [-1, 1]){ const c = new T.Mesh(new T.ConeGeometry(.022, .04, 4), bm); c.rotation.z = s * Math.PI / 2; c.position.set(s * .02, .31, .06); body.add(c); } body.add(ball(.009, bm, [0, .31, .065])); }
  if (has('badge')) body.add(ball(.022, m.metal(accC('badge')), [-.09, .17, .1], [1, 1, .25], 16));
  if (has('whistle')){ const wm = m.metal(accC('whistle')); const w = new T.Mesh(new T.CylinderGeometry(.01, .01, .035, 10), wm); w.rotation.z = Math.PI / 2; w.position.set(.02, .16, .11); body.add(w); const cord = new T.Mesh(new T.TorusGeometry(.08, .002, 4, 30), m.dark); cord.position.set(0, .24, .07); cord.rotation.x = Math.PI / 2 - 1.1; cord.scale.set(1, 1.3, 1); body.add(cord); }
  // arms resting on the table, hands near the board
  const arm = (s) => {
    const g = new T.Group();
    // elbows out on the table, forearms folded in front of them
    const sh = [s * .18, .24, 0], el = [s * .25, .035, .17], wr = [s * .07, .05, .33];
    const mid = [sh[0] + (el[0] - sh[0]) * .62, sh[1] + (el[1] - sh[1]) * .62, sh[2] + (el[2] - sh[2]) * .62];
    if (L.short){ g.add(limb(sh, mid, .05, .044, m.shirt), limb(mid, el, .038, .034, m.skin), limb(el, wr, .033, .027, m.skin)); }
    else { g.add(limb(sh, el, .046, .04, m.shirt), limb(el, wr, .038, .031, m.shirt)); const cuff = ball(.03, m.skin, wr, [1, 1, 1], 16); g.add(cuff); }
    const hand = new T.Group(); hand.position.set(...wr); hand.position.z += .03;
    hand.rotation.y = -s * .6; hand.add(ball(.04, m.skin, [0, 0, .022], [.9, .45, 1.1], 20), ball(.014, m.skin, [-s * .03, .008, .012], [1, .8, 1.7], 12));
    g.add(hand); g.userData = { hand, el, wr }; return g;
  };
  parts.arms = [arm(-1), arm(1)]; body.add(...parts.arms);
  // a chair back behind them
  const chair = new T.Mesh(new T.BoxGeometry(.46, .55, .05, 2, 2, 1), new T.MeshStandardMaterial({ color: 0x3b2618, roughness: .6 })); chair.position.set(0, -.05, -.2); root.add(chair);
  // the coach still catches the light but throws no shadow, so no dark band ever lands across the squares
  root.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; o.userData.nopick = true; } });
  root.scale.setScalar(RIVAL_S * k * (self.CB3D_RK || 1)); root.userData.baseS = RIVAL_S * k;
  parts.base = { k, sleepy: !!L.sleepy, stern: !!L.stern };
  root.userData.rival = parts; parts.id = id;
  setRivalMood(parts, 'idle');
  return root;
}
function setRivalMood(p, mood){
  if (p.painted){ if (mood !== p.mood) p.since = performance.now(); p.mood = mood; return; }
  p.mood = mood;
  const mm = mood === 'idle' ? (p.base.stern ? 'mad' : 'neutral') : mood;
  if (p.mouths) for (const [k, o] of Object.entries(p.mouths)) o.visible = k === (p.mouths[mm] ? mm : 'neutral');
  if (p.eyeM) p.eyeM.color.setHex(mood === 'mad' ? 0xff3b3b : mood === 'happy' ? 0x7fff9f : 0x5fe1ff);
  if (p.brows){
    const set = { idle: [0, 0], neutral: [0, 0], happy: [.012, -.12], mad: [-.008, .38], smug: [.004, .1], talk: [.006, 0], think: [-.004, .22] }[p.base.stern && mood === 'idle' ? 'mad' : mood] || [0, 0];
    p.brows.forEach((b, i) => { const s = b.userData.s; let y = set[0], r = set[1];
      if (mood === 'smug' && s > 0){ y += .01; r = -.15; }
      b.position.y = .044 + y; b.rotation.z = s * r; });
  }
  if (p.eyes){ const close = mood === 'smug' ? .55 : p.base.sleepy ? .75 : mood === 'mad' ? .4 : mood === 'think' ? .45 : mood === 'happy' ? .25 : .15;
    p.eyes.forEach(e => { e.userData.closed = close; }); }
}
// gentle life, called every frame: breathing, looking about, blinking, talking
function stepRival(p, t, dt){
  if (p.painted) return stepPainted(p, t, dt);
  const tt = t / 1000, b = p.body;
  b.position.y = Math.sin(tt * 1.4) * .004;
  const lean = p.lean ? Math.max(0, 1 - (t - p.lean) / 900) : 0, reach = Math.sin(Math.PI * (1 - lean)) * (lean > 0);
  b.rotation.x = .2 + Math.sin(tt * .7) * .012 + (p.mood === 'happy' ? -.06 : p.mood === 'mad' ? .05 : p.mood === 'think' ? .07 : 0) + reach * .14;
  const look = (p.mood === 'think' ? 1 : 0) + reach * .8;
  p.head.rotation.x = -.22 + Math.sin(tt * .5) * .03 + look * .14 + (p.mood === 'happy' ? -.12 : p.mood === 'mad' ? .08 : 0);
  p.head.rotation.y = Math.sin(tt * (p.mood === 'think' ? .9 : .31)) * (p.mood === 'think' ? .2 : .12) + (p.mood === 'smug' ? .18 : 0);
  p.head.rotation.z = Math.sin(tt * .43) * .03 + (p.mood === 'smug' ? .08 : 0);
  if (p.eyes){
    const blink = (tt % 4.3) < .12 ? 1 : 0;
    p.eyes.forEach(e => { const c = Math.max(e.userData.closed || 0, blink); e.userData.lid.rotation.x = -1.6 + c * 2.9; });
  }
  if (p.mood === 'talk' && p.mouths){ const open = Math.sin(tt * 14) > 0; p.mouths.talk.visible = open; p.mouths.neutral.visible = !open; }
  if (p.robot) p.robot.scale.y = p.mood === 'talk' ? 1 + Math.abs(Math.sin(tt * 12)) * .8 : 1;
  if (p.prop) p.prop.rotation.y = tt * 6;
  if (p.until && t > p.until){ p.until = 0; setRivalMood(p, 'idle'); }
}

/* ---------------- the shared world ---------------- */
const PLAY_PHI = .98, SIT_PHI = self.CB3D_SIT || .72, BACK_PHI = self.CB3D_BACK || 1.36, BACK_SPIN = .045;
// the camera never looks flatter than this at a game table, so every pawn on your second row stays readable over the pieces behind it
const MAX_PHI = self.CB3D_MAXPHI || .74;
const FITS = new Map();
// puts the camera at a spot around the table: distance, angle around, angle down, tilt and lens
function setCam(p){
  const c = W.cam; if (c.fov !== p.fov){ c.fov = p.fov; c.updateProjectionMatrix(); }
  c.position.set(p.rad * Math.sin(p.phi) * Math.sin(p.theta), p.rad * Math.cos(p.phi), p.rad * Math.sin(p.phi) * Math.cos(p.theta));
  c.lookAt(0, 0, 0); c.rotateX(p.lift); c.updateMatrixWorld();
  W.camParams = Object.assign({}, p);
} // full screen: close and wide, like sitting in the chair // about 34° above the table: you see the place over the board, and every square stays easy to tap
let W = null;
function world(){
  if (W) return W;
  const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const pr0 = Math.min(2, self.devicePixelRatio || 1); r.setPixelRatio(pr0);
  r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(46, .75, .1, 500);
  const pm = new T.PMREMGenerator(r); pm.compileEquirectangularShader && pm.compileEquirectangularShader();
  // a soft studio until the place's photo arrives
  const env = new T.Scene(); env.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0x4a4640, side: T.BackSide })));
  const lp = (w, h, c, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  lp(8, 8, 0xffffff, 0, 9.5, 0); lp(6, 10, 0xffe2c0, -9.5, 2, 3); lp(6, 10, 0xc8dcff, 9.5, 2, -3);
  const studio = pm.fromScene(env, .04).texture;
  scene.environment = studio; scene.background = new T.Color(0x2a2730);
  // a sharp sky: the place's photo drawn straight behind everything, at full size (the lighting still uses the soft copy)
  const sky = new T.Mesh(new T.SphereGeometry(10, 64, 32), new T.ShaderMaterial({ uniforms: { map: { value: null }, blur: { value: 0 } }, depthWrite: false, depthTest: false, side: T.BackSide,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    // blur (0..1, Settings > Blur the background in games): a soft spiral of samples around each direction, a little darker, so the board stands out
    fragmentShader: 'uniform sampler2D map; uniform float blur; varying vec3 vDir;\n' +
      'vec2 uvOf(vec3 d){ return vec2(atan(d.z, d.x) * 0.1591549 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.3183099 + 0.5); }\n' +
      'void main(){ vec3 d = normalize(vDir); vec3 c = texture2D(map, uvOf(d)).rgb;\n' +
      '  if (blur > 0.001){ vec3 up = abs(d.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0); vec3 t1 = normalize(cross(d, up)); vec3 t2 = cross(d, t1); vec3 acc = c;\n' +
      '    for (int i = 0; i < 24; i++){ float fi = float(i); float a = fi * 2.39996; float rr = 0.06 * blur * sqrt((fi + 0.5) / 24.0); acc += texture2D(map, uvOf(normalize(d + (t1 * cos(a) + t2 * sin(a)) * rr))).rgb; }\n' +
      '    c = mix(c, acc / 25.0, clamp(blur * 3.0, 0.0, 1.0)) * mix(1.0, 0.6, blur); }\n' +
      '  c = mix(c, c * vec3(1.0, 0.82, 0.62), 0.55) * 0.72; gl_FragColor = vec4(c, 1.0); }' }));
  sky.frustumCulled = false; sky.renderOrder = -1000; sky.visible = false; scene.add(sky);
  const sun = new T.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 80 }); sun.shadow.bias = -.0003; sun.shadow.normalBias = .02; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  // a sunset sun lights the pieces from low down, but their shadows are cast from higher up, so they stay short
  { const lp = new T.Vector3(), tg = new T.Vector3(), d = new T.Vector3(), pm = new T.Matrix4(), MINY = .64;
    sun.shadow.updateMatrices = function(light){ const c = this.camera;
      lp.setFromMatrixPosition(light.matrixWorld); tg.setFromMatrixPosition(light.target.matrixWorld); d.subVectors(lp, tg); const L = d.length(); d.normalize();
      if (d.y < MINY){ const h = Math.hypot(d.x, d.z) || 1, k = Math.sqrt(1 - MINY * MINY) / h; d.set(d.x * k, MINY, d.z * k); }
      c.position.copy(tg).addScaledVector(d, L); c.lookAt(tg); c.updateMatrixWorld();
      pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this._frustum.setFromProjectionMatrix(pm);
      this.matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); this.matrix.multiply(c.projectionMatrix); this.matrix.multiply(c.matrixWorldInverse); }; }
  const fill = new T.HemisphereLight(0xffffff, 0x302820, .08); scene.add(fill);
  // a warm lamp over the board: golden light on the pieces, the table falling off into shadow around it
  // a warm light from the player's side gives the ivory real shading, and a soft warm pool sits over the table
  const key = new T.DirectionalLight(0xffcf96, .55); key.position.set(-5, 9, 13); scene.add(key);
  const pool = new T.SpotLight(0xffb36a, .9, 40, .62, 1, 1); pool.position.set(0, 16, 1); pool.target.position.set(0, 0, 0); scene.add(pool, pool.target);
  // table
  const tableG = new T.Group(); scene.add(tableG);
  // board
  const board = new T.Group(); scene.add(board);
  const slabGeo = new T.BoxGeometry(9.2, .32, 9.2); const slab = new T.Mesh(slabGeo, mats().frame); slab.position.y = -.16; slab.castShadow = slab.receiveShadow = true; board.add(slab); const stdParts = [slab];
  const glyph = new T.Mesh(new T.PlaneGeometry(9.2, 9.2), mats().glyph.w); glyph.rotation.x = -Math.PI / 2; glyph.position.y = .002; board.add(glyph);
  for (let f = 0; f < 8; f++) for (let k = 0; k < 8; k++){
    const geo = new T.PlaneGeometry(1, 1); const uv = geo.attributes.uv; const rot = (f + k) % 2;
    const cell = Math.floor(hash(f, k, 3) * 16) % 16, ox = (cell % 4) * .25 + .006, oy = Math.floor(cell / 4) * .25 + .006;
    for (let i = 0; i < uv.count; i++){ let s = uv.getX(i), t = uv.getY(i); if (rot){ const q = s; s = t; t = q; } uv.setXY(i, ox + s * .238, oy + t * .238); }
    const m = new T.Mesh(geo, (f + k) % 2 === 0 ? mats().dk : mats().lt); m.rotation.x = -Math.PI / 2; m.position.set(f - 3.5, .003, 3.5 - k); m.receiveShadow = true; board.add(m); stdParts.push(m);
  }
  const marks = new T.Group(), arrows = new T.Group(), pieces = new T.Group(), extras = new T.Group(); board.add(marks, arrows, pieces, extras);
  const hit = new T.Mesh(new T.PlaneGeometry(8, 8), new T.MeshBasicMaterial({ visible: false })); hit.rotation.x = -Math.PI / 2; hit.position.y = .01; board.add(hit);
  W = { std: stdParts, mb: new Map(), r, scene, cam, pm, studio, sky, bgs: {}, sun, fill, tableG, board, glyph, marks, arrows, pieces, extras, hit, envs: {}, place: null, prop: null, fx: null, steam: [], active: null, tweens: [], last: performance.now(), view: { theta: 0, phi: .86, zoom: 1 }, side: 0, perf: { n: 0, sum: 0, warm: 0, pr: pr0 } };
  const loop = (t) => {
    requestAnimationFrame(loop);
    { const bu = W && W.sky && W.sky.material.uniforms.blur; if (bu){ const want = self.CB_BLUR && self.CB_BLUR() ? 1 : 0; bu.value += (want - bu.value) * .12; if (Math.abs(want - bu.value) < .01) bu.value = want; } }
    const a = W.active;
    if (!a || !a.host.isConnected || document.hidden){ if (a && !a.host.isConnected && Sound.cur) Sound.fadeOut(); return; }
    if (a.o.backdrop && (W.holdUntil > t || W.paused)){ W.last = t; return; } // the page is scrolling: keep the last frame, no repaint
    const gap = t - W.last, dt = Math.min(.05, gap / 1000); W.last = t;
    tick(t, dt); a.frame(t, dt);
    r.render(scene, cam);
    // a phone that can't keep up draws fewer pixels and softer shadows, so taps never wait on the picture
    const q = W.perf; if (gap > 0 && gap < 250){ q.n++; q.sum += gap; }
    if (q.n >= 90){ const avg = q.sum / q.n; q.n = 0; q.sum = 0;
      if (q.warm++ >= 1 && avg > 24 && q.pr > 1){ q.pr = Math.max(1, q.pr - .25); r.setPixelRatio(q.pr);
        if (sun.shadow.mapSize.x > 1024){ sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map = null; } } } }
  };
  requestAnimationFrame(loop);
  const hold = () => { W.holdUntil = performance.now() + 240; };
  addEventListener('scroll', hold, { passive: true }); addEventListener('touchmove', hold, { passive: true });
  return W;
}
function loadEnv(id){
  if (W.envs[id]) return W.envs[id];
  W.envs[id] = (async () => {
    const res = await fetch('places/' + id + '.png?v=2'); if (!res.ok) throw new Error('no photo');
    const blob = await res.blob();
    // the photo's brightness lives in its alpha channel, so it must reach the GPU untouched
    let img = null, flip = true;
    if (self.createImageBitmap){ try { img = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' }); flip = false; } catch(e){ img = null; } }
    if (!img){ const url = URL.createObjectURL(blob); img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); }
    const tx = new T.Texture(img); tx.encoding = T.RGBEEncoding; tx.minFilter = tx.magFilter = T.NearestFilter; tx.generateMipmaps = false; tx.flipY = flip; tx.premultiplyAlpha = false; tx.needsUpdate = true;
    const env = W.pm.fromEquirectangular(tx).texture; tx.dispose(); img.close && img.close();
    return env;
  })();
  return W.envs[id];
}
function setPlace(id){
  const w = W, P = PLACES[id] || PLACES.park;
  if (w.place === id) return; w.place = id;
  w.r.toneMappingExposure = P.exposure;
  w.sun.color.setHex(P.sunC).lerp(new T.Color(0xffc480), .6); w.sun.intensity = P.sunI; w.sun.userData.base = P.sunI;
  applySide(w.side);
  // table
  while (w.tableG.children.length) w.tableG.remove(w.tableG.children[0]);
  const TR = 7.0; // a table just big enough for the board's corners, so the rival sits right at its far edge
  const prof = [[0,-.32],[TR,-.32],[TR + .1,-.335],[TR + .14,-.38],[TR + .13,-.5],[TR + .06,-.58],[0,-.58]].map(([x, y]) => new T.Vector2(x, y));
  const top = new T.Mesh(new T.LatheGeometry(prof, 128), tableMat(P.table)); top.castShadow = false; top.receiveShadow = false; w.tableG.add(top);
  const flat = new T.Mesh(new T.CircleGeometry(TR, 128), tableMat(P.table)); flat.rotation.x = -Math.PI / 2; flat.position.y = -.319; flat.receiveShadow = false; w.tableG.add(flat);
  // a soft dark halo under the board in place of hard cast shadows on the table (those showed as a jagged strip)
  if (!M.halo){ const [c, x] = cv(256, 256), gr = x.createRadialGradient(128, 128, 40, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.55, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); M.halo = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }); }
  { const h = new T.Mesh(new T.PlaneGeometry(12.5, 12.5), M.halo); h.rotation.x = -Math.PI / 2; h.position.y = -.316; h.renderOrder = 1; w.tableG.add(h); }
  // prop and life
  if (w.prop) w.scene.remove(w.prop); w.prop = propFor(P.prop); w.prop.position.y = -.32; w.scene.add(w.prop);
  if (w.fx) w.scene.remove(w.fx); w.fx = makeFx(P.fx); w.scene.add(w.fx);
  w.steam.forEach(s => w.scene.remove(s)); w.steam = w.prop.userData.steamAt ? steamPuffs(w.scene) : [];
  applySide(w.side);
  w.scene.environment = w.studio; w.scene.background = new T.Color(0x2a2730);
  // the squares and the frame mirror a plain studio, not the place's photo: the photo's colours used to tint them, like the
  // northern lights turning the gold frame and the dark squares on the left green
  { const mm = mats(), k = (BOARD_ENV[id] != null ? BOARD_ENV[id] : 1) * .62; for (const m of [mm.lt, mm.dk, mm.frame]){ m.envMap = w.studio; m.envMapIntensity = k; m.needsUpdate = true; } }
  loadEnv(id).then(env => { if (w.place !== id) return; w.scene.environment = env; w.scene.background = env; }).catch(() => {});
  w.sky.visible = false;
  loadBg(id).then(t => {
    if (w.place !== id) return;
    const u = w.sky.material.uniforms.map, old = u.value; u.value = t; w.sky.visible = true;
    if (old && old !== t){ old.dispose(); for (const k in w.bgs) if (k !== id) delete w.bgs[k]; }
  }).catch(() => {});
}
function loadBg(id){
  if (W.bgs[id]) return W.bgs[id];
  W.bgs[id] = new Promise((ok, no) => new T.TextureLoader().load('places/bg/' + id + '.jpg?v=2', t => {
    t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.wrapS = T.RepeatWrapping; ok(t);
  }, undefined, no));
  return W.bgs[id];
}
function applySide(a){
  const w = W; w.side = a; const P = PLACES[w.place] || PLACES.park;
  const rot = (x, z) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  // the photo can't turn, so the sun stays put; the table things sit on the far side of whoever's view
  const s = P.sun; w.sun.position.set(s[0] * 40, s[1] * 40, s[2] * 40); w.sun.target.position.set(0, 0, 0);
  if (w.prop){ const [x, z] = rot(-6.9, -6.9); w.prop.position.x = x; w.prop.position.z = z; w.prop.visible = false; } // the table stays clear: a cup half off the screen looked like a mistake
  if (w.capG) w.capG.rotation.y = a;
  if (w.rival){ const st = w.rival.userData.seat || { y: RIVAL_Y, z: RIVAL_Z }; const [x, z] = rot(0, -st.z); w.rival.position.set(x, st.y, z); w.rival.rotation.y = a; }
}
function tick(t, dt){
  const w = W;
  for (const tw of w.tweens.slice()){
    const k = Math.min(1, (t - tw.t0) / tw.dur); const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    tw.step(e, k);
    if (k >= 1){ w.tweens.splice(w.tweens.indexOf(tw), 1); tw.done && tw.done(); }
  }
  const tt = t / 1000;
  if (w.fx) stepFx(w.fx, t, dt);
  if (w.rival) stepRival(w.rival.userData.rival, t, dt);
  // light that breathes: leaves passing the sun, a flickering tube, a candle
  const P = PLACES[w.place];
  if (P){ const b = w.sun.userData.base || 1;
    if (P.fx === 'pollen') w.sun.intensity = b * (.9 + .1 * vnoise(tt * .8, 0, 3));
    else if (P.sound === 'drill') w.sun.intensity = b * (vnoise(tt * 9, 1, 7) > .93 ? .55 : 1);
    else w.sun.intensity = b;
  }
  const pu = w.prop && w.prop.userData;
  if (pu && pu.light && pu.flame){ const f = .75 + vnoise(tt * 6, 2, 5) * .5; pu.light.intensity = .9 * f; pu.flame.scale.set(1, 1.6 + f * .6, 1); }
  if (pu && pu.core){ pu.core.material.opacity = .3 + Math.sin(tt * 1.3) * .15; pu.light.intensity = .4 + Math.sin(tt * 1.3) * .2; }
  if (w.steam.length && pu.steamAt){
    const base = pu.steamAt.clone().multiplyScalar(w.prop.scale.x).add(w.prop.position);
    w.steam.forEach((s, i) => { s.userData.life += dt * .28; if (s.userData.life > 1) s.userData.life -= 1; const l = s.userData.life;
      s.position.set(base.x + Math.sin(tt * 1.3 + i) * .12 * l * 3, base.y + l * 2.6, base.z + Math.cos(tt + i * 2) * .1 * l * 3);
      const sc = .25 + l * 1.1; s.scale.set(sc, sc, sc); s.material.opacity = Math.sin(l * Math.PI) * .16; });
  }
}
function finishTweens(){ for (const tw of W.tweens.splice(0)){ tw.step(1, 1); tw.done && tw.done(); } }
// a fat arrow from one square to another: shaft and head sized so even a one-square move shows a clear head
function arrowShape(L, grow){
  const g = grow || 0, hw = .15 + g, hh = .36 + g * 1.4, hl = Math.min(.46 + g, L * .55), s = new T.Shape(), b = -g + .32;
  s.moveTo(b, -hw); s.lineTo(L - hl, -hw); s.lineTo(L - hl, -hh); s.lineTo(L + g * 1.8, 0); s.lineTo(L - hl, hh); s.lineTo(L - hl, hw); s.lineTo(b, hw); s.absarc(b, 0, hw, Math.PI / 2, Math.PI * 1.5, false); s.closePath();
  return new T.ShapeGeometry(s);
}
function sqXZ(sq){ return [FILES.indexOf(sq[0]) - 3.5, 3.5 - (+sq[1] - 1)]; }
const START_COUNT = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };

/* ---------------- the 3D board ---------------- */
class Board3D {
  constructor(el, o, Fallback){
    this.el = el; this.o = Object.assign({ orient: 'w', movable: () => null, dests: () => [], onMove: () => {}, coach: null, venue: null, preview: false, captures: false, immersive: false, hud: null, backdrop: false, arrive: false }, o);
    if (this.o.immersive && !this.o.backdrop) document.body.classList.add('imm');
    this.Fallback = Fallback; this.pos = {}; this.marks = {}; this.arrowList = []; this.stars = []; this.sel = null; this.meshes = {}; this.caps = {};
    el.classList.add('w3');
    el.innerHTML = `<div class="b3${this.o.preview ? ' pv' : ''}">${T ? '' : '<div class="b3load"><span class="spin"></span> Setting up the table</div>'}</div>`;
    this.host = el.firstElementChild;
    this.ready = loadThree().then(() => this.init()).catch((e) => this.fallback(e));
  }
  fallback(e){
    broken = true; try { console.warn('3D table off:', e && e.message); } catch(x){}
    document.body.classList.remove('imm'); document.body.classList.remove('world');
    if (this.o.backdrop){ this.impl = { set(){}, setFen(){}, setOrient(){} }; this.el.innerHTML = ''; return; }
    const st = { pos: this.pos, marks: this.marks, arrows: this.arrowList, stars: this.stars };
    this.el.classList.remove('w3');
    this.impl = new this.Fallback(this.el, this.o);
    this.impl.set(st.pos, { marks: st.marks, arrows: st.arrows, stars: st.stars, animate: false });
  }
  init(){
    if (this.impl || !this.host.isConnected) return;
    const w = world();
    // where the camera was a moment ago, so a new table can fly you in from there
    const from = this.o.arrive && w.camParams ? Object.assign({}, w.camParams) : null;
    if (w.active && w.active !== this) w.active.deactivate();
    w.active = this;
    this.host.innerHTML = ''; this.host.appendChild(w.r.domElement);
    w.r.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
    this.meshes = {}; this.caps = {};
    while (w.pieces.children.length) w.pieces.remove(w.pieces.children[0]);
    if (w.capG) w.scene.remove(w.capG); w.capG = new T.Group(); w.scene.add(w.capG);
    w.side = this.o.orient === 'w' ? 0 : Math.PI;
    const place = this.o.venue || COACH_PLACE[this.o.coach] || 'park';
    if (w.rival){ w.scene.remove(w.rival); w.rival = null; }
    if (this.o.coach && !this.o.preview && !this.o.backdrop && PAINT[this.o.coach] && !self.CB3D_FIGURES){ w.rival = makeRival(this.o.coach); w.scene.add(w.rival); }
    else if (this.o.coach && !this.o.preview && !this.o.backdrop && !this.o.faceClear && LOOK[this.o.coach]){ w.rival = makeRival(this.o.coach); w.scene.add(w.rival); }
    setPlace(place); applySide(w.side); Sound.start(PLACES[place].sound);
    w.glyph.material = mats().glyph[this.o.orient];
    w.view = { theta: this.o.backdrop ? w.view.theta : w.side, phi: this.homePhi(), zoom: this.o.backdrop ? 1.06 : 1 };
    this.ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.resize()) : null; this.ro && this.ro.observe(this.host); this.resize();
    if (!this.o.preview && !this.o.backdrop) this.bindInput(w.r.domElement);
    this.render3d(false);
    this.inited = true;
    if (from) this.flying = { t0: performance.now(), dur: 2100, from };
  }
  deactivate(){ this.ro && this.ro.disconnect(); this.unbind && this.unbind(); }
  homePhi(){ return this.o.backdrop ? BACK_PHI : this.o.preview ? 1.12 : self.CB3D_PHI || (this.o.immersive ? SIT_PHI : PLAY_PHI); }
  // the space the floating buttons and the coach take at the top and bottom of a full-screen table
  setInsets(top, bottom){ this.insets = { top: Math.max(0, top), bottom: Math.max(0, bottom) }; this.fit = null; if (this.isActive()) this.placeCamera(); }
  readHud(){ if (this.o.hud){ try { const h = this.o.hud(this.host); if (h) this.insets = { top: Math.max(0, h.top || 0), bottom: Math.max(0, h.bottom || 0) }; } catch(e){} } }
  setPlace(id){
    if (this.impl || !PLACES[id]) return; this.o.venue = id; this.o.coach = null;
    if (!this.isActive()) return;
    setPlace(id); applySide(W.side); Sound.start(PLACES[id].sound); this.render3d(false);
  }
  isActive(){ return W && W.active === this && !this.impl; }
  // games are framed exactly like lessons, so the board is the same size on every screen; the coach takes what room is left
  // this table's own lens; a tall phone screen gets a longer one: the far rows come out bigger and the board fills the space above it
  lens(){ return (this.o.immersive || this.o.backdrop) && W.cam.aspect < .9 ? (this.o.backdrop ? 60 : (this.o.faceClear || this.sameAsLesson()) ? self.CB3D_LFOV || 40 : self.CB3D_FOV || 47) : 46; }
  sameAsLesson(){ return !!(this.o.immersive && (this.o.coach || this.o.captures) && !this.o.preview && !this.o.backdrop && !this.o.faceClear && self.CB3D_GLIKE !== 0); }
  resize(){
    if (!this.isActive()) return;
    const w = W, rect = this.host.getBoundingClientRect(); if (!rect.width || !rect.height) return;
    w.r.setSize(rect.width, rect.height, false);
    w.cam.aspect = rect.width / rect.height;
    // a tall phone screen gets a wider lens, so you're close to the board instead of watching it from across the room
    w.cam.fov = this.lens(); w.cam.updateProjectionMatrix();
    this.readHud(); this.fit = null; this.placeCamera();
    if (this.o.hud && !this.hudLater){ this.hudLater = true; setTimeout(() => { this.hudLater = false; if (!this.isActive()) return; const before = JSON.stringify(this.insets); this.readHud(); if (JSON.stringify(this.insets) !== before){ this.fit = null; this.placeCamera(); } }, 120); }
  }
  // Sits you at the table the way a player sits: eyes over the board, looking a little up so the place shows above it.
  placeCamera(){
    const w = W, v = w.view, c = w.cam;
    const target = new T.Vector3(0, 0, 0);
    const pos = (rad) => new T.Vector3(rad * Math.sin(v.phi) * Math.sin(v.theta), rad * Math.cos(v.phi), rad * Math.sin(v.phi) * Math.cos(v.theta));
    const far = [[-4.4, .9, -4.4], [4.4, .9, -4.4], ...(this.o.captures && !this.sameAsLesson() ? [[-4.2, .7, -5.6], [4.2, .7, -5.6]] : [])].map(([x, y, z]) => [x * Math.cos(W.side) + z * Math.sin(W.side), y, -x * Math.sin(W.side) + z * Math.cos(W.side)]);
    const corners = [[-4.95, 0, -4.6], [4.95, 0, -4.6], [-4.95, 0, 4.6], [4.95, 0, 4.6], ...far].map(p => new T.Vector3(...p));
    const aim = (rad, lift) => { c.position.copy(pos(rad)); c.lookAt(target); c.rotateX(lift); c.updateMatrixWorld(); };
    const imm = this.o.immersive || this.o.backdrop;
    // behind the home screen: eyes level with the table, so the place's skyline shows in the gap between the logo
    // and the panel, instead of a close-up of the ground seen from high above
    if (this.o.backdrop){
      const Hpx = this.host.getBoundingClientRect().height || 600, ins = Object.assign({ top: 0, bottom: 0 }, this.insets);
      const gt = Math.min(ins.top, Hpx * .5), gb = Math.max(gt + 60, Hpx - ins.bottom), want = gt + (gb - gt) * .62, ny = 1 - 2 * want / Hpx;
      v.phi = BACK_PHI; const lift = (Math.PI / 2 - v.phi) - Math.atan(ny * Math.tan(c.fov * Math.PI / 360));
      this.fit = { rad: 12.5, lift }; aim(this.fit.rad * v.zoom, lift);
      W.camParams = { rad: this.fit.rad * v.zoom, theta: v.theta, phi: v.phi, lift, fov: c.fov }; return;
    }
    if (!this.fit){
      // the same screen, panels and coach always get the same camera, so Safari's bar sliding in and out costs nothing
      const Hpx = this.host.getBoundingClientRect().height || 600, ins = Object.assign({ top: 0, bottom: 0 }, this.insets);
      const fkey = [Math.round(Hpx), Math.round(this.host.getBoundingClientRect().width || 0), Math.round(ins.top), Math.round(ins.bottom), W.side.toFixed(3), c.fov, !!this.o.captures, !!this.o.preview, !!this.o.backdrop, !!this.o.faceClear, imm, w.rival ? w.rival.uuid : '', !!self.CB3D_PHI && self.CB3D_PHI, (imm && w.rival && ins.top > 0 && this.o.faceClear && !self.CB3D_PHI) ? 'h' : v.phi.toFixed(4)].join(',');
      const hit = w.rival && w.rival.userData.painted ? null : FITS.get(fkey);
      if (hit){ v.phi = hit.phi; this.fit = hit.fit; this._headY = hit.headY; this._topMax = hit.topMax; this._fitPhi = hit.phi; if (w.rival){ if (hit.rk) seatRival(...hit.rk); if (hit.rvis != null){ w.rival.visible = hit.rvis; this.el && this.el.classList.toggle('rv', hit.rvis); } } }
    }
    if (!this.fit){
      const Hpx = this.host.getBoundingClientRect().height || 600, ins = Object.assign({ top: 0, bottom: 0 }, this.insets);
      const fkey = [Math.round(Hpx), Math.round(this.host.getBoundingClientRect().width || 0), Math.round(ins.top), Math.round(ins.bottom), W.side.toFixed(3), c.fov, !!this.o.captures, !!this.o.preview, !!this.o.backdrop, !!this.o.faceClear, imm, w.rival ? w.rival.uuid : '', !!self.CB3D_PHI && self.CB3D_PHI, (imm && w.rival && ins.top > 0 && this.o.faceClear && !self.CB3D_PHI) ? 'h' : v.phi.toFixed(4)].join(',');
      // when the floating panels take most of the screen, let them cover the edge of the table instead of shrinking it to nothing
      const most = Hpx * .6; if (ins.top + ins.bottom > most){ const k = most / (ins.top + ins.bottom); ins.top *= k; ins.bottom *= k; }
      // a painted rival sits across the table: the board starts lower, leaving room for their face and shoulders
      const painted = !!(w.rival && w.rival.userData.painted && imm), top0 = ins.top; if (painted) ins.top += Math.round(Hpx * PAINT_ROOM);
      const low = this.o.preview ? -.6 : imm ? Math.min(.2, -1 + 2 * (ins.bottom + 10) / Hpx) : -.95;
      const topMax = imm ? Math.max(low + .3, 1 - 2 * (ins.top + 10) / Hpx) : .9;
      const tryRad = (rad, head) => {
        let lo = imm ? -.3 : 0, hi = c.fov * Math.PI / 360;
        for (let i = 0; i < 18; i++){ const mid = (lo + hi) / 2; aim(rad, mid); const minY = Math.min(...corners.map(p => p.clone().project(c).y)); if (minY >= low) lo = mid; else hi = mid; }
        aim(rad, lo);
        const ps = corners.map(p => p.clone().project(c));
        const sx = imm ? [[-4, 0, 4], [4, 0, 4], [-4, 0, -4], [4, 0, -4]].map(p => new T.Vector3(...p).project(c)).every(q => Math.abs(q.x) < .93) && [[-4.62, 0, 4.2], [4.62, 0, 4.2], [-4.62, 0, -4.2], [4.62, 0, -4.2]].map(p => new T.Vector3(...p).project(c)).every(q => Math.abs(q.x) < .95) && ps.every(q => Math.abs(q.x) < (self.CB3D_XLIM || 1.2)) : ps.every(q => Math.abs(q.x) < .97);
        return sx && ps.every(q => q.y < topMax && q.y >= low - .02) && (!head || [].concat(head).every(h => h.clone().project(c).y < topMax)) ? { rad, lift: lo } : null;
      };
      // a coarse pass first, then a fine one just before the first distance that fits: a quarter of the work on a phone
      const search = (head) => {
        for (let rad = 9; rad < 70; rad += 1){
          if (!tryRad(rad, head)) continue;
          for (let r2 = Math.max(9, rad - .75); r2 < rad; r2 += .25){ const f = tryRad(r2, head); if (f) return f; }
          return tryRad(rad, head);
        }
        return null;
      };
      const hp = painted ? null : w.rival && w.rival.userData.rival && w.rival.userData.rival.head;
      if (painted && !self.CB3D_PHI) v.phi = PAINT_PHI;
      // in a lesson the camera looks down as steeply as it can while the coach's whole face stays clear of the note,
      // so the board and its squares come out as big as the screen allows
      if (imm && hp && ins.top > 0 && this.o.faceClear && !self.CB3D_PHI){
        w.rival.updateMatrixWorld(true); const head = headBox(hp);
        for (const ph of [.6, .64, .68, .72, .76, .8, .84, .88, .9, .92, .94, .96].filter(x => x <= MAX_PHI)){ v.phi = ph; const a = search(null), f = a && search(head); if (f && f.rad <= a.rad * 1.02){ this.fit = f; break; } }
        if (!this.fit) v.phi = this.homePhi();
      }
      if (!this.fit && !painted && this.o.faceClear && !self.CB3D_PHI) v.phi = self.CB3D_LESSON || .5;
      if (!this.fit && !painted && this.sameAsLesson() && !self.CB3D_PHI) v.phi = self.CB3D_GLPHI || .6; // a touch less steep than a lesson, so the coach shows across the table; the board is the same width
      let found = this.fit || search(null);
      // otherwise the coach across the table keeps their face clear of the note at the top: the whole head if the
      // board only shrinks a little for it, else at least the eyes
      if (!this.fit && found && imm && hp && ins.top > 0 && !self.CB3D_PHI && !this.sameAsLesson()){
        w.rival.updateMatrixWorld(true); const head = headBox(hp), ph0 = v.phi;
        // first try the usual view; if the board would shrink much for the head, look a little more or less steeply
        // and keep whichever view gives the biggest board with the whole head showing
        let best = search(head), bestPh = ph0;
        if (!best || best.rad > found.rad * 1.06){
          for (const ph of [.62, .68, .74, .8, .84, .9, .96, 1.02, 1.08].filter(x => x <= MAX_PHI)){ if (Math.abs(ph - ph0) < .005) continue; v.phi = ph; const f = search(head); if (f && (!best || f.rad < best.rad)){ best = f; bestPh = ph; } }
        }
        // the board stays big and readable first: the coach's face only wins if it costs the board a little
        if (best && best.rad <= found.rad * (self.CB3D_HEADK || 1.12)){ v.phi = bestPh; found = best; } else v.phi = ph0;
      }
      // games: look down steeply so every piece reads, and seat the coach just across the table, a little smaller,
      // so their whole face shows between the note at the top and the board. If no seat fits, they sit out
      if (found && imm && hp && !self.CB3D_PHI && !this.o.faceClear){
        if (!this.sameAsLesson()){ v.phi = self.CB3D_GAMEPHI || GAME_PHI; found = search(null) || found; } aim(found.rad, found.lift);
        let ok = false;
        for (const [k, lift] of [.78, .72, .66, .6, .55, .5, .46, .42].flatMap(k => [[k, 1.7], [k, 1.1], [k, .5]])){
          seatRival(k, lift); w.rival.updateMatrixWorld(true);
          const top = hp.localToWorld(new T.Vector3(0, .1, 0)).project(c).y; // the top of the head itself; a tall hat or hair may tuck under the note
          if (top < topMax - .012){ ok = true; break; }
        }
        w.rival.visible = ok; this.el && this.el.classList.toggle('rv', ok);
      } else if (w.rival){ w.rival.visible = true; this.el && this.el.classList.toggle('rv', !this.o.faceClear); }
      this.fit = found || { rad: 30, lift: .2 };
      if (painted){ aim(this.fit.rad, this.fit.lift); placePainted(w.rival, c, 1 - 2 * (top0 + 6) / Hpx); w.rival.visible = true; if (this.el){ this.el.classList.add('rv'); this.el.classList.add('prv'); }
        const hd = w.rival.userData.rival.head.getWorldPosition(new T.Vector3()).project(c); this.faceAt = { x: (hd.x + 1) / 2, y: (1 - hd.y) / 2 }; }
      if (hp){ aim(this.fit.rad, this.fit.lift); this._headY = hp.localToWorld(new T.Vector3(0, .12, 0)).project(c).y; this._topMax = topMax; }
      if (FITS.size > 60) FITS.clear();
      FITS.set(fkey, { fit: this.fit, phi: v.phi, headY: this._headY, topMax: this._topMax, rk: w.rival && w.rival.userData.seatK, rvis: w.rival ? w.rival.visible : null }); this._fitPhi = v.phi;
    }
    aim(this.fit.rad * v.zoom, this.fit.lift);
    W.camParams = { rad: this.fit.rad * v.zoom, theta: v.theta, phi: v.phi, lift: this.fit.lift, fov: c.fov };
    // in a lesson the far ground past the table is a soft photo seen from above: fade it out so the table and board stay crisp
    if (this.o.faceClear && this.host && this.host.style){ const Hh = this.host.getBoundingClientRect().height || 600, far = new T.Vector3(-Math.sin(W.side) * 8.2, -.3, -Math.cos(W.side) * 8.2).project(c);
      this.host.style.setProperty('--tf', Math.max(0, Math.round((1 - far.y) / 2 * Hh)) + 'px'); this.host.classList.add('fade'); }
  }
  bindInput(cvs){
    const pts = new Map(); let start = null, pinch0 = 0, zoom0 = 1, moved = false, at = null;
    // a view can hold the camera still: then every touch is a tap. In lessons you can drag and pinch the view too,
    // and a touch that barely moves still counts as a tap where the finger first landed
    const lock = () => !!this.o.lockView;
    const down = (e) => { if (!this.isActive()) return; W.tweens = W.tweens.filter(t => !t.spring); cvs.setPointerCapture && cvs.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = false;
      if (pts.size === 1) at = { clientX: e.clientX, clientY: e.clientY };
      if (lock()){ if (pts.size > 1) moved = true; return; }
      if (pts.size === 1) start = { x: e.clientX, y: e.clientY, th: W.view.theta, ph: W.view.phi };
      if (pts.size === 2){ const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom0 = W.view.zoom; moved = true; } };
    const move = (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (lock()){ if (at && Math.hypot(e.clientX - at.clientX, e.clientY - at.clientY) > 60) moved = true; return; }
      if (pts.size === 2){ const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); W.view.zoom = Math.max(.75, Math.min(this.o.faceClear ? 1 : 1.5, zoom0 * pinch0 / d)); this.placeCamera(); return; }
      if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < (this.o.faceClear ? 55 : this.o.onSquare || e.pointerType !== 'mouse' ? 26 : 9)) return; moved = true;
      const home = W.side;
      W.view.theta = Math.max(home - 1.2, Math.min(home + 1.2, start.th - dx * .006));
      W.view.phi = Math.max(.4, Math.min(1.25, start.ph - dy * .005)); this.placeCamera(); };
    const up = (e) => { const had = pts.has(e.pointerId); pts.delete(e.pointerId); if (!had) return; if (!moved && pts.size === 0) this.tap((lock() || this.o.faceClear) && at ? at : e);
      if (moved && pts.size === 0 && this.o.faceClear && start && this._fitPhi != null){ const v = W.view, th0 = v.theta, ph0 = v.phi, fp = this._fitPhi;
        W.tweens.push({ spring: true, t0: performance.now() + 700, dur: 650, step: (e, k) => { if (k < 0 || !this.isActive()) return; v.theta = th0 + (W.side - th0) * e; v.phi = ph0 + (fp - ph0) * e; this.placeCamera(); } }); }
      if (pts.size === 0) start = null; };
    const wheel = (e) => { e.preventDefault(); W.view.zoom = Math.max(.75, Math.min(1.5, W.view.zoom * (1 + Math.sign(e.deltaY) * .08))); this.placeCamera(); };
    const dbl = () => { if (lock()) return; W.view.theta = W.side; W.view.zoom = 1; if (this.o.faceClear || this.sameAsLesson()) this.fit = null; else W.view.phi = this.homePhi(); this.placeCamera(); };
    cvs.addEventListener('pointerdown', down); cvs.addEventListener('pointermove', move); cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up); cvs.addEventListener('wheel', wheel, { passive: false }); cvs.addEventListener('dblclick', dbl);
    this.unbind = () => { cvs.removeEventListener('pointerdown', down); cvs.removeEventListener('pointermove', move); cvs.removeEventListener('pointerup', up); cvs.removeEventListener('pointercancel', up); cvs.removeEventListener('wheel', wheel); cvs.removeEventListener('dblclick', dbl); };
  }
  squaresAt(e){
    const w = W, rect = w.r.domElement.getBoundingClientRect();
    w.scene.updateMatrixWorld(); w.cam.updateMatrixWorld();
    const nd = new T.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    const rc = new T.Raycaster(); rc.setFromCamera(nd, w.cam);
    let piece = null, plane = null;
    const hb = rc.intersectObject(w.hit)[0];
    if (hb){ const f = Math.floor(hb.point.x + 4), k = Math.floor(4 - hb.point.z); if (f >= 0 && f < 8 && k >= 0 && k < 8) plane = FILES[f] + (k + 1); }
    // a floating star sits above its square, so tapping the star counts as tapping that square
    const st = rc.intersectObjects(w.extras.children.filter(o => o.userData.star && o.userData.sq), false)[0];
    const ground = plane;
    if (st) plane = st.object.userData.sq;
    // a finger near a star counts as on it: the star and the square under it are one big target
    else {
      const px = (v) => { v.project(w.cam); return [(v.x + 1) / 2 * rect.width + rect.left, (1 - v.y) / 2 * rect.height + rect.top]; };
      let best = 38;
      for (const o of w.extras.children){ if (!o.userData.star || !o.userData.sq) continue;
        const [a, b] = px(o.position.clone()), [c, d] = px(new T.Vector3(o.position.x, 0, o.position.z));
        const ex = c - a, ey = d - b, L = ex * ex + ey * ey || 1, k = Math.max(0, Math.min(1, ((e.clientX - a) * ex + (e.clientY - b) * ey) / L));
        const dist = Math.hypot(e.clientX - (a + ex * k), e.clientY - (b + ey * k));
        if (dist < best){ best = dist; plane = o.userData.sq; } }
    }
    const hitSq = [];
    // a piece's thin top (a cross, a crown, a ball) only counts when the tap touched no piece's body
    const topSq = [];
    for (const hp of rc.intersectObjects(w.pieces.children, true)){ const u = hp.object.userData; if (u.nopick && !u.top) continue; let o = hp.object; while (o && !o.userData.sq) o = o.parent; if (!o) continue; const L = u.nopick ? topSq : hitSq; if (!L.includes(o.userData.sq)) L.push(o.userData.sq); }
    piece = hitSq[0] || topSq[0] || null;
    return { piece, plane, ground, all: hitSq };
  }
  squareAt(e){ const h = this.squaresAt(e); return h.piece || h.plane; }
  tap(e){
    const h = this.squaresAt(e), side = this.o.movable();
    if (this.o.onSquare){
      let q = h.plane || h.piece;
      if (this.o.tapPieces){ // finding pieces: the piece you touch counts, and a tall piece's top counts for its own square
        q = h.piece || h.plane;
        if (!h.piece && h.plane && !this.pos[h.plane]){ const f = h.plane[0], r = +h.plane[1], dir = this.o.orient === 'b' ? 1 : -1;
          for (const k of [1, 2]){ const sq = f + (r + dir * k); if (this.pos[sq]){ q = sq; break; } } }
      }
      // when the finger's line passes over the square the lesson wants, count it: a piece's top sits over the square behind it
      if (q && this.o.squareOk && !this.o.squareOk(q)){ const alt = [h.piece, h.plane, ...(h.all || [])].find(x => x && this.o.squareOk(x)); if (alt) q = alt; }
      if (q) this.o.onSquare(q); return; }
    const ds = this.sel ? this.o.dests(this.sel) : [];
    const own = (sq) => sq && side && this.pos[sq] && this.pos[sq].color === side;
    // touching the top of a piece you can take lands a square or two behind it on the board: the piece wins then
    const behind = h.piece && h.plane && h.piece !== h.plane && Math.abs(h.plane.charCodeAt(0) - h.piece.charCodeAt(0)) <= 1 && [1, 2].includes((+h.plane[1] - +h.piece[1]) * (this.o.orient === 'b' ? -1 : 1));
    if (this.sel && behind && !own(h.piece) && ds.includes(h.piece)){ this.tryMove(this.sel, h.piece); return; }
    if (this.sel && h.plane && h.plane !== this.sel && ds.includes(h.plane)){ this.tryMove(this.sel, h.plane); return; }
    if (this.sel && h.ground && h.ground !== h.plane && h.ground !== this.sel && ds.includes(h.ground)){ this.tryMove(this.sel, h.ground); return; }
    if (this.sel && h.piece && h.piece !== this.sel && ds.includes(h.piece)){ this.tryMove(this.sel, h.piece); return; }
    // the piece you can take may hide behind another one: anything the finger's line passes through still counts
    const through = this.sel && !own(h.piece) && (h.all || []).find(q => q !== this.sel && ds.includes(q));
    if (through){ this.tryMove(this.sel, through); return; }
    // a tall piece in front can cover the square you meant: when both are yours, the square under your finger wins
    // if a piece stands on it and can move, else the piece you touched
    const live = (sq) => own(sq) && this.o.dests(sq).length;
    let pick = own(h.piece) && own(h.plane) && h.piece !== h.plane ? (live(h.piece) || !live(h.plane) ? h.piece : h.plane) : own(h.piece) ? h.piece : own(h.plane) ? h.plane : null;
    // a bigger piece in front can hide a smaller one of yours: when the front one can't move, the one behind it that can wins
    if (pick && !live(pick)){ const alt = (h.all || []).find(q => q !== pick && live(q)); if (alt) pick = alt; }
    if (pick && this.o.autoSel && this.autoPick() && !live(pick)){ this.o.onMiss && this.o.onMiss(pick, this.sel, 'stuck'); return; }
    if (pick){ this.sel = this.sel === pick && !this.o.autoSel ? null : pick; this.render3d(false); this.o.onSelect && this.o.onSelect(this.sel); return; }
    const miss = h.plane || h.ground || h.piece, had = this.sel;
    if (this.sel && this.o.autoSel && this.sel === this.autoPick()){ this.o.onMiss && this.o.onMiss(miss, had); return; }
    if (this.sel){ this.sel = this.autoPick(); this.render3d(false); this.o.onSelect && this.o.onSelect(this.sel); }
    else { const q = h.piece || h.plane; if (q && side && this.pos[q] && this.pos[q].color !== side) this.o.onSelect && this.o.onSelect(null, 'notYours', q); else if (!side && this.o.onSelect) this.o.onSelect(null, 'wait'); }
    this.o.onMiss && this.o.onMiss(miss, had);
  }
  async tryMove(from, to){
    const p = this.pos[from]; this.sel = null;
    let promo;
    if (p && p.type === 'p' && (to[1] === '8' || to[1] === '1') && this.o.promo !== false) promo = await this.askPromo(p.color);
    this.o.onMove(from, to, promo);
  }
  askPromo(color){
    if (this.impl) return this.impl.askPromo(color);
    return new Promise(res => {
      const ov = document.createElement('div'); ov.className = 'promo';
      ov.innerHTML = `<div>${['q','r','b','n'].map(t => `<button data-t="${t}" aria-label="${{ q:'Queen', r:'Rook', b:'Bishop', n:'Knight' }[t]}">${self.CB_ART.piece(t, color)}</button>`).join('')}</div>`;
      ov.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; ov.remove(); res(b.dataset.t); };
      this.host.appendChild(ov);
    });
  }
  set(pos, opt={}){
    if (this.impl) return this.impl.set(pos, opt);
    this.pos = pos; this.marks = opt.marks || {}; this.arrowList = opt.arrows || []; this.stars = opt.stars || []; this.labels = opt.labels || null; this.sel = this.autoPick(); this.glow = opt.glow || [];
    this.slow = !!opt.slow; this.render3d(opt.animate !== false, opt.last);
  }
  setFen(fen, opt={}){ const c = new Chess(fen); const pos = {}; for (const row of c.board()) for (const x of row) if (x) pos[x.square] = { type: x.type, color: x.color }; this.set(pos, opt); }
  // a lesson with one piece to move picks it up for you, so one tap on a dot is enough
  autoPick(){ if (!this.o.autoSel) return null; const side = this.o.movable(); if (!side) return null;
    const mine = Object.keys(this.pos).filter(q => this.pos[q].color === side && this.o.dests(q).length); return mine.length === 1 ? mine[0] : null; }
  setOrient(o){
    if (this.impl) return this.impl.setOrient(o);
    if (o === this.o.orient) return; this.o.orient = o;
    if (!this.isActive()) return;
    W.glyph.material = mats().glyph[o];
    const from = W.view.theta, to = o === "w" ? 0 : Math.PI;
    W.tweens.push({ t0: performance.now(), dur: 700, step: (e) => { W.view.theta = from + (to - from) * e; applySide(from + (to - from) * e); this.placeCamera(); }, done: () => { W.side = to; this.render3d(false); } });
  }
  draw(){ if (this.impl) return this.impl.draw(null); this.render3d(false); }
  // shows a move before you make it: an arrow grows from the piece to its square while the real piece gives a little hop.
  // (no see-through copy of the piece: that read as a broken, invisible piece)
  demo(from, to){
    if (this.impl || !this.isActive() || !this.pos[from]) return;
    const w = W, p = this.pos[from], mm = mats();
    if (this._ghost){ w.board.remove(this._ghost); this._ghost.geometry.dispose(); this._ghost = null; }
    const [x1, z1] = sqXZ(from), [x2, z2] = sqXZ(to), L = Math.hypot(x2 - x1, z2 - z1) - .25;
    if (L <= .3) return;
    const g = new T.Mesh(arrowShape(L), mm.arrow.hint); g.rotation.x = -Math.PI / 2; g.rotation.z = Math.atan2(-(z2 - z1), x2 - x1);
    g.position.set(x1, .23, z1); g.renderOrder = 21; g.scale.set(.001, 1, 1); g.userData.nopick = true; w.board.add(g); this._ghost = g;
    const piece = this.meshes[from], hop = p.type === 'n' ? .35 : .18, now = performance.now();
    const gone = () => { if (this._ghost === g){ w.board.remove(g); this._ghost = null; g.geometry.dispose(); } if (piece && !piece.userData.moving && this.meshes[from] === piece) piece.position.y = 0; };
    w.tweens.push({ t0: now, dur: 1900, step: (e, k) => {
      if (k < 0 || this._ghost !== g) return;
      const a = Math.min(1, Math.max(0, (k - .1) / .5)); g.scale.x = Math.max(.001, a < .5 ? 2 * a * a : 1 - Math.pow(-2 * a + 2, 2) / 2);
      if (piece && !piece.userData.moving && this.meshes[from] === piece) piece.position.y = k < .3 ? Math.sin(Math.PI * k / .3) * hop : 0;
    }, done: gone });
  }
  // the rival across the table pulls a face to match what they say
  mood(m, ms){ const r = this.isActive() && W.rival && W.rival.userData.rival; if (!r) return; setRivalMood(r, m || 'idle'); r.until = m && m !== 'idle' ? performance.now() + (ms || 1500) : 0; }
  frame(t){
    if (this.o.hud && this.fit && !this.flying && (W.rival || this.o.faceClear) && t - (this._hudT || 0) > 250){
      this._hudT = t; const was = this.insets ? this.insets.top : 0, wasB = this.insets ? this.insets.bottom : 0; this.readHud(); const now = this.insets.top, nowB = this.insets.bottom;
      if (now > was + 3 || now < was - 48 || nowB > wasB + 3 || nowB < wasB - 48){
        const a = { rad: this.fit.rad, lift: this.fit.lift, phi: W.view.phi }; this.fit = null; this.placeCamera();
        const b = { rad: this.fit.rad, lift: this.fit.lift, phi: W.view.phi }, keep = this.fit;
        if (Math.abs(a.rad - b.rad) + Math.abs(a.phi - b.phi) > .01) W.tweens.push({ t0: t, dur: 420, step: (e) => { if (this.fit !== keep && !this._easing) return; this._easing = true; this.fit = { rad: a.rad + (b.rad - a.rad) * e, lift: a.lift + (b.lift - a.lift) * e }; W.view.phi = a.phi + (b.phi - a.phi) * e; this.placeCamera(); }, done: () => { if (this._easing){ this.fit = keep; W.view.phi = b.phi; this._easing = false; this.placeCamera(); } } });
      } else if (this.insets.top !== was || this.insets.bottom !== wasB) this.insets = Object.assign({}, this.insets, { top: was, bottom: wasB });
    }
    for (const [sq, g] of Object.entries(this.meshes)){ if (!g.userData.moving){ const want = sq === this.sel ? .1 : 0; g.position.y += (want - g.position.y) * .25; } }
    mats().mark.goal.opacity = .5 + Math.sin(t / 200) * .3; // the square to go to next breathes, so it's easy to spot
    mats().edge.goal.opacity = .72 + Math.sin(t / 200) * .26;
    W.extras.children.forEach((s, i) => { if (s.userData.star){ s.quaternion.copy(W.cam.quaternion); s.rotateZ(Math.sin(t / 500 + i) * .18); s.position.y = 1.4 + Math.sin(t / 400 + i) * .05; } if (s.userData.pulse) s.material.opacity = .4 + Math.sin(t / 180) * .25; });
    // a living camera: you breathe, so the view does too
    const v = W.view, tt = t / 1000;
    if (this.flying){
      // the camera glides from where it was down into your seat
      const f = this.flying, k = Math.min(1, (t - f.t0) / f.dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      // aim for this table's own lens, not whatever the camera holds mid-flight: reading it back from the camera kept the
      // home screen's wide lens for the whole game, so every game after the fly-in came out a third smaller
      const c0 = W.cam, want = this.lens(); if (c0.fov !== want){ c0.fov = want; c0.updateProjectionMatrix(); }
      this.placeCamera(); const to = W.camParams, a = f.from;
      let dth = (to.theta - a.theta) % (2 * Math.PI); if (dth > Math.PI) dth -= 2 * Math.PI; if (dth < -Math.PI) dth += 2 * Math.PI;
      setCam({ rad: a.rad + (to.rad - a.rad) * e + Math.sin(Math.PI * e) * 3, theta: a.theta + dth * e, phi: a.phi + (to.phi - a.phi) * e - Math.sin(Math.PI * e) * .12, lift: a.lift + (to.lift - a.lift) * e, fov: a.fov + (to.fov - a.fov) * e });
      if (k >= 1){ this.flying = null; c0.fov = want; c0.updateProjectionMatrix(); this.placeCamera(); this.o.onArrive && this.o.onArrive(); }
      return;
    }
    if (this.o.backdrop){ v.theta = W.side + tt * BACK_SPIN; v.phi = this.homePhi(); this.placeCamera(); return; }
    if (this.o.preview){ v.theta = W.side + Math.sin(tt / 7) * .5; this.placeCamera(); }
    else if (this.fit && !(this.o.faceClear || this.o.lockView)){ const c = W.cam; this.placeCamera(); c.rotateX(Math.sin(tt * .5) * .0035); c.rotateY(Math.sin(tt * .37) * .004); c.updateMatrixWorld(); }
  }
  capSlot(color, i){
    // pieces you take line up on the far right of the table, pieces you lose on the far left
    const mine = color !== (this.o.orient || 'w');
    const row = Math.floor(i / 8), col = i % 8;
    // with a rival seated across, they gather at the far corners so the rival's chest stays clear
    const pr = W.rival && W.rival.userData.painted;
    const x = (mine ? 1 : -1) * (pr ? 2.9 + col * .44 : .7 + col * .5), z = pr ? -5.2 - row * .58 : -5.45 - row * .72;
    return [x, z];
  }
  render3d(animate, last){
    if (!this.isActive()) return;
    const w = W, mm = mats();
    if (w.std && w.mbStyle !== STYLE + PGEN){ w.mbStyle = STYLE + PGEN; showModelBoard(); }
    // the rival leans in when they make their move
    if (animate && last && w.rival && this.pos[last.to] && this.pos[last.to].color !== (this.o.orient || 'w')) w.rival.userData.rival.lean = performance.now();
    // a repaint that changes no piece leaves a move that is still gliding alone, so the computer's move is never cut short
    const same = !animate && Object.keys(this.meshes).length === Object.keys(this.pos).length && Object.entries(this.pos).every(([sq, p]) => { const g = this.meshes[sq]; return g && g.userData.type === p.type && g.userData.color === p.color && g.userData.gen === PGEN; });
    if (!same) finishTweens();
    const slow = this.slow; this.slow = false;
    const keep = {}, removed = [], added = [];
    for (const [sq, g] of Object.entries(this.meshes)){ const p = this.pos[sq]; if (p && p.type === g.userData.type && p.color === g.userData.color && g.userData.gen === PGEN) keep[sq] = g; else removed.push([sq, g]); }
    for (const [sq, p] of Object.entries(this.pos)) if (!keep[sq]) added.push([sq, p]);
    const next = Object.assign({}, keep), now = performance.now();
    // in a lesson the pieces stand a little bigger, so they're easy to see and to tap
    const PS = self.CB3D_PS || (this.o.faceClear ? 1 : .95); for (const g of Object.values(keep)) g.scale.setScalar(PS);
    for (const [sq, p] of added){
      let i = removed.findIndex(([s, g]) => g.userData.type === p.type && g.userData.color === p.color && g.userData.gen === PGEN && last && s === last.from);
      if (i < 0) i = removed.findIndex(([s, g]) => g.userData.type === p.type && g.userData.color === p.color && g.userData.gen === PGEN);
      let g;
      if (i >= 0 && animate){
        const [fromSq, mg] = removed.splice(i, 1)[0]; g = mg;
        const [fx, fz] = sqXZ(fromSq), [tx, tz] = sqXZ(sq); const hop = p.type === 'n' ? 1.0 : .25 + Math.hypot(tx - fx, tz - fz) * .05;
        g.userData.moving = true;
        w.tweens.push({ t0: now, dur: slow ? 950 : 380, done: () => { g.userData.moving = false; }, step: (e, k) => { g.position.x = fx + (tx - fx) * e; g.position.z = fz + (tz - fz) * e; g.position.y = Math.sin(Math.PI * k) * hop; } });
      } else {
        if (i >= 0){ const [, mg] = removed.splice(i, 1)[0]; g = mg; }
        else { g = makePiece(p.type, p.color); setPieceFacing(g, p.color); w.pieces.add(g); if (animate){ g.scale.setScalar(.01); w.tweens.push({ t0: now, dur: 380, step: (e) => g.scale.setScalar(Math.max(.01, e) * PS) }); g.userData.grow = true; } }
        const [x, z] = sqXZ(sq); g.position.set(x, 0, z);
      }
      g.userData.sq = sq; next[sq] = g;
      if (!g.userData.grow) g.scale.setScalar(PS); g.userData.grow = false;
    }
    // in a lesson, a piece standing just in front of an enemy piece (as you look at the board) turns see-through,
    // so the piece behind it still shows: two kings on one column, or a pawn blocked by a pawn
    { const fwd = (this.o.orient || 'w') === 'w' ? 1 : -1;
      for (const [sq, g] of Object.entries(next)){ let hide = false;
        void fwd; // pieces always stay solid: no see-through pieces on any board
        if (!!g.userData.ghost !== hide) ghostPiece(g, hide); } }
    // captured pieces: real sets don't vanish, they go to the side of the table
    const wantCaps = {};
    if (this.o.captures){
      const cnt = { w: {}, b: {} }; for (const p of Object.values(this.pos)) cnt[p.color][p.type] = (cnt[p.color][p.type] || 0) + 1;
      for (const color of ['w', 'b']){ let i = 0; for (const t of ['q', 'r', 'b', 'n', 'p']){ const lost = Math.max(0, START_COUNT[t] - (cnt[color][t] || 0)); for (let k = 0; k < lost; k++) wantCaps[`${color}${t}${k}`] = { color, type: t, i: i++ }; } }
    }
    for (const key of Object.keys(this.caps)) if (!wantCaps[key]){ w.capG.remove(this.caps[key]); delete this.caps[key]; }
    for (const [key, c] of Object.entries(wantCaps)){
      const [x, z] = this.capSlot(c.color, c.i);
      if (this.caps[key] && this.caps[key].userData.gen !== PGEN){ w.capG.remove(this.caps[key]); delete this.caps[key]; }
      if (this.caps[key]){ this.caps[key].position.set(x, -.32, z); continue; }
      const ri = removed.findIndex(([, g]) => g.userData.type === c.type && g.userData.color === c.color);
      let g;
      if (ri >= 0 && animate){
        const [fromSq, mg] = removed.splice(ri, 1)[0]; g = mg; w.pieces.remove(g);
        // board space and table space differ only by the side the player sits on
        const [fx, fz] = sqXZ(fromSq), a = W.side;
        w.capG.add(g); const sx = fx * Math.cos(-a) + fz * Math.sin(-a), sz = -fx * Math.sin(-a) + fz * Math.cos(-a);
        g.userData.moving = true; delete g.userData.sq;
        w.tweens.push({ t0: now + 120, dur: 650, done: () => { g.userData.moving = false; }, step: (e, k) => { g.position.set(sx + (x - sx) * e, Math.sin(Math.PI * k) * 1.6 + (-.32) * e, sz + (z - sz) * e); g.scale.setScalar(1 - .2 * e); } });
      } else { g = makePiece(c.type, c.color); setPieceFacing(g, c.color); g.position.set(x, -.32, z); g.scale.setScalar(.8); w.capG.add(g); }
      this.caps[key] = g;
    }
    for (const [, g] of removed){
      if (animate){ const s0 = g.position.clone(); w.tweens.push({ t0: now, dur: 320, step: (e) => { g.scale.setScalar(Math.max(.01, 1 - e)); g.position.y = s0.y + e * .4; }, done: () => w.pieces.remove(g) }); }
      else w.pieces.remove(g);
    }
    this.meshes = next;
    for (const [sq, g] of Object.entries(next)) g.userData.sq = sq;
    // marks
    while (w.marks.children.length){ const o = w.marks.children[0]; w.marks.remove(o); o.traverse(x => { if (x.geometry && !x.userData.keepGeo) x.geometry.dispose(); }); }
    const sqPlane = (sq, mat, y=.006, s=1) => { const m = new T.Mesh(new T.PlaneGeometry(s, s), mat); const [x, z] = sqXZ(sq); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); w.marks.add(m); return m; };
    for (const [sq, k] of Object.entries(this.marks)){
      if (k === 'danger'){ const r = new T.Mesh(new T.RingGeometry(.36, .47, 40), mm.danger); const [x, z] = sqXZ(sq); r.rotation.x = -Math.PI / 2; r.position.set(x, .008, z); w.marks.add(r); }
      else if (k === 'dot'){ const d = new T.Mesh(new T.CircleGeometry(.17, 28), mm.gdot); const [x, z] = sqXZ(sq); d.rotation.x = -Math.PI / 2; d.position.set(x, .009, z); w.marks.add(d); }
      else if (k === 'reach'){ const [x, z] = sqXZ(sq); const r = new T.Mesh(new T.CircleGeometry(.2, 28), mm.reachRim); r.rotation.x = -Math.PI / 2; r.position.set(x, .008, z); w.marks.add(r);
        const d = new T.Mesh(new T.CircleGeometry(.155, 28), mm.reach); d.rotation.x = -Math.PI / 2; d.position.set(x, .009, z); w.marks.add(d); }
      else if (mm.edge[k]){ sqPlane(sq, mm.tint[k]); const f = new T.Mesh(frameGeo(), mm.edge[k]); const [x, z] = sqXZ(sq); f.rotation.x = -Math.PI / 2; f.position.set(x, .007, z); w.marks.add(f); }
      if (k === 'good'){ // a found square gets a clear check mark, drawn flat on the square (beside a piece if one stands there)
        if (!TICK){ const t = new T.Shape(); t.moveTo(-.30, .02); t.lineTo(-.18, .14); t.lineTo(-.07, .03); t.lineTo(.22, .32); t.lineTo(.34, .20); t.lineTo(-.07, -.21); t.closePath(); TICK = new T.ShapeGeometry(t); }
        if (!mm.tick) mm.tick = new T.MeshBasicMaterial({ color: 0x1f9e4a, depthWrite: false });
        const [x, z] = sqXZ(sq), on = !!this.pos[sq], m = new T.Mesh(TICK, mm.tick); m.rotation.x = -Math.PI / 2; m.rotation.z = this.o.orient === 'b' ? Math.PI : 0;
        m.position.set(x + (on ? .3 : 0) * (this.o.orient === 'b' ? -1 : 1), .012, z + (on ? .3 : 0) * (this.o.orient === 'b' ? -1 : 1)); if (on) m.scale.setScalar(.55); m.renderOrder = 4; m.userData.keepGeo = true; w.marks.add(m); }
      else if (mm.mark[k]) sqPlane(sq, mm.mark[k]);
    }
    if (this.sel){
      sqPlane(this.sel, mm.mark.sel, .007);
      // in a lesson the squares you can go to light up green with a big dot, so they're easy to find on any board
      const big = !!this.o.faceClear;
      for (const t of this.o.dests(this.sel)){ const [x, z] = sqXZ(t); let m; 
        if (this.pos[t]) m = new T.Mesh(new T.RingGeometry(.38, .48, 40), big ? mm.gdot : mm.ring); else m = new T.Mesh(new T.CircleGeometry(big ? .24 : .2, 28), big ? mm.gdot : mm.dot); m.rotation.x = -Math.PI / 2; m.position.set(x, .009, z); w.marks.add(m); }
    }
    while (w.arrows.children.length) w.arrows.remove(w.arrows.children[0]);
    for (const a of this.arrowList){
      const [x1, z1] = sqXZ(a.from), [x2, z2] = sqXZ(a.to); const L = Math.hypot(x2 - x1, z2 - z1) - .42, k = mm.arrow[a.kind] ? a.kind : 'hint', rz = Math.atan2(-(z2 - z1), x2 - x1);
      // the start and end squares light up in the arrow's color too
      if (k !== 'bad') for (const [x, z] of [[x1, z1], [x2, z2]]){ const q = new T.Mesh(new T.PlaneGeometry(.96, .96), mm.arrowSq[k]); q.rotation.x = -Math.PI / 2; q.position.set(x, .007, z); w.arrows.add(q); }
      // a straight arrow whose path runs under pieces is drawn only over the open squares, so its head is never hidden behind a piece
      let ox = x1, oz = z1, LL = L;
      { const df = FILES.indexOf(a.to[0]) - FILES.indexOf(a.from[0]), dr = +a.to[1] - +a.from[1], n = Math.max(Math.abs(df), Math.abs(dr));
        if (n > 2 && (df === 0 || dr === 0 || Math.abs(df) === Math.abs(dr))){
          const sf = Math.sign(df), sr = Math.sign(dr), at = (i) => FILES[FILES.indexOf(a.from[0]) + sf * i] + (+a.from[1] + sr * i);
          let s0 = 0, e0 = n; while (s0 + 1 < n && this.pos[at(s0 + 1)]) s0++; while (e0 - 1 > s0 && this.pos[at(e0 - 1)]) e0--;
          if ((s0 > 0 || e0 < n) && e0 - s0 >= 2){ const ux = (x2 - x1) / n, uz = (z2 - z1) / n; ox = x1 + ux * s0; oz = z1 + uz * s0; LL = Math.hypot(ux, uz) * (e0 - s0) - .42; }
        } }
      const e = new T.Mesh(arrowShape(LL, .12), mm.arrowEdge); e.rotation.x = -Math.PI / 2; e.rotation.z = rz; e.position.set(ox, .012, oz); e.renderOrder = 20; w.arrows.add(e);
      const m = new T.Mesh(arrowShape(LL), mm.arrow[k]);
      m.rotation.x = -Math.PI / 2; m.rotation.z = rz; m.position.set(ox, .013, oz); m.renderOrder = 21; w.arrows.add(m);
    }
    while (w.extras.children.length) w.extras.remove(w.extras.children[0]);
    // square names written on the squares (lessons): 'all' names every square, a list names just those
    if (this.labels){
      const all = this.labels === 'all', list = all ? [...FILES].flatMap(f => [1,2,3,4,5,6,7,8].map(r => f + r)) : this.labels;
      const big = new Set(all ? (this.o.labelHot || []) : list);
      for (const sq of list){
        if (all && this.pos[sq] && !big.has(sq)) continue;
        const hot = big.has(sq), m = new T.Mesh(new T.PlaneGeometry(hot ? .96 : .8, hot ? .96 : .8), labelMat(sq, hot));
        const [x, z] = sqXZ(sq); m.rotation.x = -Math.PI / 2; m.rotation.z = this.o.orient === 'b' ? Math.PI : 0;
        m.position.set(x, this.pos[sq] ? .02 : .011, z + (this.pos[sq] ? (this.o.orient === 'b' ? -.3 : .3) : 0)); if (this.pos[sq]) m.scale.setScalar(.5);
        m.renderOrder = 4; w.extras.add(m);
      }
    }
    if (this.stars.length){
      const ss = new T.Shape(); for (let i = 0; i < 10; i++){ const r = i % 2 ? .17 : .4, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? ss.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ss.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ss.closePath();
      const sg = new T.ExtrudeGeometry(ss, { depth: .08, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 }); sg.center();
      for (const sq of this.stars){ const m = new T.Mesh(sg, mm.star); const [x, z] = sqXZ(sq); m.position.set(x, 1.4, z); m.renderOrder = 6; m.castShadow = true; m.userData.star = true; m.userData.sq = sq; w.extras.add(m);
        const g = new T.Mesh(new T.CircleGeometry(.4, 32), new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .45, depthWrite: false })); g.rotation.x = -Math.PI / 2; g.position.set(x, .007, z); g.userData.pulse = true; w.extras.add(g); }
    }
  }
}

// where the board and its pieces sit on screen, top and bottom in page pixels, so pop-ups can go in the open space
function boardBox(){
  const b = W && W.active; if (!b || !b.host || !W.cam || b.o.backdrop) return null;
  const r = b.host.getBoundingClientRect(); if (!r.height) return null;
  const ys = [[-4.6, 0, -4.6], [4.6, 0, -4.6], [-4.6, 0, 4.6], [4.6, 0, 4.6], [-4, 1.3, -4], [4, 1.3, -4], [-4, 1.3, 4], [4, 1.3, 4]].map(p => r.top + (1 - new T.Vector3(...p).project(W.cam).y) / 2 * r.height);
  return { top: Math.min(...ys), bottom: Math.max(...ys) };
}
self.CB_3D = { _W: () => W, _M: () => M, Board3D, boardBox, ok: () => !broken && webglOK(), load: loadThree, COACH_PLACE, PLACES, PLACE_ORDER, sound: (on) => Sound.setOn(on), pause: (on) => { if (W) W.paused = !!on; }, setStyle, STYLES: BOARD_STYLES };
})();
