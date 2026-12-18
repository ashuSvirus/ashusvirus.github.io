// Systems in motion.
// One canvas beside the text. Fifteen units (live feeds, servers, outputs) morph between eight
// scenes as the reader scrolls: the live system, before and after the on-demand redesign, the video
// reframing pipeline, its latency and unit-cost result, the team, and Kuvera's search and insights.
// Every diagram is illustrative; every number drawn is one stated in the text beside it.

const W = 400, H = 620, CX = 200, L = 26, R = 374;
const SANS = "Inter, 'Inter fallback', system-ui, sans-serif";
const SERIF = "'Instrument Serif', 'Instrument Serif fallback', Georgia, serif";
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);

// ---------- polylines: packets travel along these ----------
function poly(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return {pts, cum, len: cum[cum.length - 1]};
}
function at(p, d) {
  d = clamp(d, 0, p.len);
  let i = 1;
  while (i < p.cum.length - 1 && p.cum[i] < d) i++;
  const t = (d - p.cum[i - 1]) / (p.cum[i] - p.cum[i - 1] || 1);
  return [lerp(p.pts[i - 1][0], p.pts[i][0], t), lerp(p.pts[i - 1][1], p.pts[i][1], t)];
}
// vertical S-curve between two points, as a polyline
function curve(x0, y0, x1, y1, n = 18) {
  const out = [], ym = (y0 + y1) / 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n, m = 1 - t;
    out.push([m * m * m * x0 + 3 * m * m * t * x0 + 3 * m * t * t * x1 + t * t * t * x1,
      m * m * m * y0 + 3 * m * m * t * ym + 3 * m * t * t * ym + t * t * t * y1]);
  }
  return out;
}

// ---------- the cast ----------
const FEED_X = [-90, 0, 90].map((d) => CX + d), FEED_Y = 96;
const SRV_X = [...Array(8)].map((_, i) => CX + (i - 3.5) * 44), SRV_Y = 240, SRV_H = 52;
const OUT_X = [0, 1, 2, 3].map((j) => CX + (j - 1.5) * 84), OUT_Y = 384;
const BUS1 = 150, BUS2 = 320;
const KEYS = ['x', 'y', 'w', 'h', 'r', 'a', 'fill', 'ink', 'stroke', 'led', 'ring', 'pulse'];
const unit = (o) => ({x: CX, y: 300, w: 0, h: 0, r: 0, a: 1, fill: 0, ink: 0, stroke: 0.7, led: 0, ring: 0, pulse: 0, dash: 0, label: '', ...o});
const ID = (x, y) => [x, y];

// srv(i) -> {p: presence 0..1, led, ring}
function liveUnits(srv, tf = ID, k = 1, dim = 1) {
  const out = [];
  FEED_X.forEach((x) => { const [X, Y] = tf(x, FEED_Y); out.push(unit({x: X, y: Y, w: 16 * k, h: 16 * k, r: 8 * k, fill: 1, stroke: 0, a: dim, pulse: 1})); });
  SRV_X.forEach((x, i) => {
    const s = srv(i), [X, Y] = tf(x, SRV_Y);
    out.push(unit({x: X, y: Y, w: 34 * k, h: SRV_H * k, r: 4 * k, a: (0.28 + 0.72 * s.p) * dim, stroke: 0.3 + 0.55 * s.p, led: s.led, ring: s.ring || 0, dash: s.p < 0.5 ? 1 : 0}));
  });
  OUT_X.forEach((x) => { const [X, Y] = tf(x, OUT_Y); out.push(unit({x: X, y: Y, w: 60 * k, h: 22 * k, r: 11 * k, a: dim, stroke: 0.6})); });
  return out;
}
function liveEdges(pres, tf = ID, dim = 1) {
  const e = {}, T = (pts) => pts.map(([x, y]) => tf(x, y));
  FEED_X.forEach((x, i) => (e['f' + i] = {pts: T([[x, FEED_Y + 8], [x, BUS1]]), a: dim}));
  e.b1 = {pts: T([[SRV_X[0], BUS1], [SRV_X[7], BUS1]]), a: dim};
  SRV_X.forEach((x, i) => {
    const p = (0.3 + 0.7 * pres(i)) * dim;
    e['u' + i] = {pts: T([[x, BUS1], [x, SRV_Y - SRV_H / 2]]), a: p};
    e['d' + i] = {pts: T([[x, SRV_Y + SRV_H / 2], [x, BUS2]]), a: p};
  });
  e.b2 = {pts: T([[SRV_X[0], BUS2], [SRV_X[7], BUS2]]), a: dim};
  OUT_X.forEach((x, i) => (e['o' + i] = {pts: T([[x, BUS2], [x, OUT_Y - 11]]), a: dim}));
  return e;
}
const routeCache = new Map();
function liveRoute(f, s, o, tf) {
  const key = `${f}${s}${o}${tf === ID ? 0 : 1}`;
  if (!routeCache.has(key)) {
    const r = poly([[FEED_X[f], FEED_Y], [FEED_X[f], BUS1], [SRV_X[s], BUS1], [SRV_X[s], BUS2], [OUT_X[o], BUS2], [OUT_X[o], OUT_Y]].map(([x, y]) => tf(x, y)));
    r.srv = s; r.past = r.cum[3] - (BUS2 - SRV_Y - SRV_H / 2); // the server it runs through, and the distance at which it has left that box
    routeCache.set(key, r);
  }
  return routeCache.get(key);
}
function pickLive(ok, tf, near = false) {
  const c = [];
  for (let i = 0; i < 8; i++) if (ok(i)) c.push(i);
  if (!c.length) return null;
  const f = (Math.random() * 3) | 0;
  if (near) c.sort((x, y) => Math.abs(SRV_X[x] - FEED_X[f]) - Math.abs(SRV_X[y] - FEED_X[f])); // one of the closest running servers
  return liveRoute(f, c[(Math.random() * (near ? Math.min(3, c.length) : c.length)) | 0], (Math.random() * 4) | 0, tf);
}

// ---------- the day: three live events; capacity either always on or following them ----------
// with the drain below, servers are on for about 22% of the day: about 80% less capacity than always on
const DAY = 16; // seconds for one illustrated day
const WIN = [[0.08, 0.1325], [0.40, 0.445], [0.68, 0.7325]];
const isLive = (ph) => WIN.some(([a, b]) => ph >= a && ph < b);
function onDemand(i, ph) {
  for (const [a, b] of WIN) {
    if (ph >= a && ph < b) return outCubic(((ph - a) * DAY - i * 0.07) / 0.4);
    const te = (ph - b) * DAY;
    if (ph >= b && te < 1.5) return 1 - outCubic((te - (7 - i) * 0.06) / 0.4);
  }
  return 0;
}

// ---------- the reframing pipeline ----------
const NODE_X = [CX - 90, CX, CX + 90], NODE_OF = [0, 1, 2, 0, 0, 1, 2, 2];
const PIPE4 = poly([[CX, 234], [CX, 258], [CX - 90, 258], [CX - 90, 300], [CX + 90, 300], [CX + 90, 340], [CX, 340], [CX, 381]]);
const NODE5_X = [CX + 5, CX + 49, CX + 93];
const PIPE5 = poly([[CX - 28, 112], [CX + 127, 112]]);
const CROP_HALF = 0.158; // a 9:16 window inside a 16:9 frame is 0.316 of its width

// ---------- the team ----------
const PROD_X = [CX - 110, CX, CX + 110];
const dotX = (k, n) => CX + (k - (Math.min(n, 11) - 1) / 2) * 30;
const prodOf = (x) => Math.min(2, Math.max(0, Math.round((x - CX) / 100) + 1)); // packets drop to the nearest product
// ---------- Kuvera global search: a query fans out to the Elasticsearch shards, results stream back ----------
const QUERIES = ['index fund', 'gold', 'liquid fund', 'tax saver'], QT = 3.4; // one query every QT seconds
const SHARD_X = [CX - 110, CX, CX + 110];
const DOWN = SHARD_X.map((x) => poly([[CX, 96], [CX, 140], [x, 140], [x, 178]]));
const UP = SHARD_X.map((x) => poly([[x, 206], [x, 238], [CX, 238], [CX, 268]]));
const RESULT_W = [150, 118, 172, 96];

// ---------- Kuvera Insights: a scan computes insights for every fund; one fund opens into its cards ----------
const IT = 5.2; // one scan every IT seconds
const TILE_X = [0, 1, 2].map((c) => CX + (c - 1) * 118), TILE_Y = [100, 170], TILES = 6;
const PICK = 4; // the fund that opens up: bottom row, middle
// the kinds of insight the product shows on a fund page
const CARDS = ['Top watchlisted by investors', 'NAV above its 200‑day average', 'AUM in the top 25% of peers'];
const tileOf = (j) => [TILE_X[j % 3], TILE_Y[Math.floor(j / 3)]];
const scanX = (t) => lerp(L - 10, R + 10, clamp(t / 2.4));
const reset = (t) => 1 - clamp((t - IT + 0.35) / 0.3); // everything clears just before the next scan
function spark(j) { // a small deterministic price line per fund
  const out = []; let v = 0.5, s = (j + 1) * 9301;
  for (let i = 0; i < 9; i++) { s = (s * 49297 + 233280) % 233280; v = clamp(v + (s / 233280 - 0.46) * 0.35, 0.1, 0.9); out.push(v); }
  return out;
}
const SPARKS = [...Array(TILES)].map((_, j) => spark(j));

// units 3..10 (servers) become dots 0..7; units 0..2 (feeds) become dots 8..10
const DOT_OF_UNIT = (i) => (i >= 3 && i <= 10 ? i - 3 : i + 8);

export function start(story) {
  const stage = story.querySelector('.stage'), canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const steps = [...story.querySelectorAll('[data-scene]')];
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  const darkMq = matchMedia('(prefers-color-scheme: dark)');
  let C, edgeC, dpr = 1, cw = 0, ch = 0, k = 1, ox = 0, oy = 0, grid = null;
  let time = 1.7, last = 0, sT = 0, sD = 0, running = false, pointer = null, onIdx = -1;
  const foot = {t: 2, sx: 0.5, cx: 0.5};

  // ---------- colour, from the page's own tokens ----------
  const hex = (h) => { h = h.trim().replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  function colors() {
    const s = getComputedStyle(document.documentElement), g = (n) => hex(s.getPropertyValue(n));
    C = {bg: g('--bg'), fg: g('--fg'), muted: g('--muted'), faint: g('--faint'), line: g('--line'), accent: g('--accent'), dark: document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : darkMq.matches};
    edgeC = mix(C.line, C.faint, C.dark ? 0.45 : 0.3);
  }

  // ---------- drawing primitives (box units; 1 css px = 1/k units) ----------
  function rr(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function text(str, x, y, {px = 12, weight = 400, color = C.muted, align = 'left', serif = false, units = false, track = 0, alpha = 1} = {}) {
    const size = units ? px : px / k;
    ctx.font = `${weight} ${size}px ${serif ? SERIF : SANS}`;
    ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = track ? `${(track * px) / (units ? 1 : k)}px` : '0px';
    ctx.fillStyle = rgba(color, alpha);
    ctx.fillText(str, x, y);
  }
  const label = (str, x, y, align = 'left') => text(str.toUpperCase(), x, y, {px: 11.5, weight: 600, color: C.faint, align, track: 0.08});
  function line(pts, a, color = edgeC, width = 1) {
    if (a < 0.01) return;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = rgba(color, a); ctx.lineWidth = width / k; ctx.stroke();
  }
  function bar(x, y, w, h, color, a) { rr(x, y, Math.max(0, w), h, h / 2); ctx.fillStyle = rgba(color, a); ctx.fill(); }

  // ---------- packets ----------
  class Flow {
    constructor() { this.ps = []; this.acc = 0; this.idle = true; }
    step(dt, rate, pick, speed, launched) {
      this.acc += rate * dt;
      while (this.acc >= 1) { this.acc -= 1; const r = pick(); if (r) { const p = {r, d: 0, v: speed * (0.8 + Math.random() * 0.4)}; this.ps.push(p); launched?.(p); } }
      for (const p of this.ps) p.d += p.v * dt;
      this.ps = this.ps.filter((p) => p.d < p.r.len);
    }
  }
  function drawFlow(fl, w) {
    if (w < 0.02 || !fl.ps.length) return;
    ctx.lineCap = 'round';
    for (const p of fl.ps) {
      const h = at(p.r, p.d), m = at(p.r, p.d - 9), t = at(p.r, p.d - 20);
      line([t, m], 0.18 * w, C.accent, 2); line([m, h], 0.5 * w, C.accent, 2);
      ctx.beginPath(); ctx.arc(h[0], h[1], 7 / k, 0, 7); ctx.fillStyle = rgba(C.accent, (C.dark ? 0.16 : 0.1) * w); ctx.fill();
      ctx.beginPath(); ctx.arc(h[0], h[1], 2.3 / k, 0, 7); ctx.fillStyle = rgba(C.accent, w); ctx.fill();
    }
    ctx.lineCap = 'butt';
  }

  // ---------- the footage inside the reframing frames ----------
  function updFoot(dt) {
    foot.t += dt;
    const t = foot.t;
    foot.sx = 0.5 + 0.31 * Math.sin(t * 0.55) + 0.07 * Math.sin(t * 1.7);
    foot.cx += (clamp(foot.sx, CROP_HALF, 1 - CROP_HALF) - foot.cx) * (1 - Math.exp(-dt * 3.2));
  }
  // draws world [u0,u1] x [0,1] (a 16:9 shot) into the rect
  function world(rx, ry, rw, rh, u0, u1, a, landscape) {
    const X = (u) => rx + ((u - u0) / (u1 - u0)) * rw, Y = (v) => ry + v * rh, s = rh; // s: size of one world-height
    ctx.save(); rr(rx, ry, rw, rh, 5); ctx.clip();
    // hills and horizon
    const hills = [[0, 0.72], [0.1, 0.6], [0.24, 0.67], [0.38, 0.52], [0.52, 0.64], [0.67, 0.55], [0.82, 0.63], [1, 0.56], [1, 0.72]];
    ctx.beginPath(); hills.forEach(([u, v], i) => (i ? ctx.lineTo(X(u), Y(v)) : ctx.moveTo(X(u), Y(v))));
    ctx.fillStyle = rgba(C.faint, 0.1 * a); ctx.fill(); ctx.strokeStyle = rgba(C.faint, 0.45 * a); ctx.lineWidth = 1 / k; ctx.stroke();
    line([[X(0), Y(0.72)], [X(1), Y(0.72)]], 0.8 * a, C.faint);
    ctx.beginPath(); ctx.arc(X(0.8), Y(0.24), 0.05 * s, 0, 7); ctx.strokeStyle = rgba(C.faint, 0.5 * a); ctx.stroke();
    // the subject: a runner crossing the shot
    const bob = Math.abs(Math.sin(foot.t * 5)) * 0.012, hx = X(foot.sx), hy = Y(0.44 - bob);
    ctx.fillStyle = rgba(C.fg, 0.9 * a);
    ctx.beginPath(); ctx.arc(hx, hy, 0.045 * s, 0, 7); ctx.fill();
    rr(hx - 0.035 * s, hy + 0.06 * s, 0.07 * s, 0.2 * s, 0.03 * s); ctx.fill();
    if (landscape) {
      // detection box on the subject, then the 9:16 crop that follows it
      ctx.setLineDash([3 / k, 3 / k]); ctx.strokeStyle = rgba(C.accent, 0.8 * a); ctx.lineWidth = 1 / k;
      ctx.strokeRect(hx - 0.075 * s, hy - 0.07 * s, 0.15 * s, 0.37 * s); ctx.setLineDash([]);
      const c0 = X(foot.cx - CROP_HALF), c1 = X(foot.cx + CROP_HALF);
      ctx.fillStyle = rgba(C.bg, 0.62 * a);
      ctx.fillRect(rx, ry, c0 - rx, rh); ctx.fillRect(c1, ry, rx + rw - c1, rh);
      ctx.strokeStyle = rgba(C.accent, a); ctx.lineWidth = 1.5 / k; ctx.strokeRect(c0, ry + 1 / k, c1 - c0, rh - 2 / k);
    }
    ctx.restore();
  }

  // ---------- overlays ----------
  function timeline(m) {
    const X = (f) => lerp(L, R, f), x = X(time % DAY / DAY);
    label('Events', L, 452);
    line([[L, 469], [R, 469]], 1);
    WIN.forEach(([a, b]) => bar(X(a), 463, X(b) - X(a), 12, C.accent, 0.9));
    label('Capacity', L, 506);
    text('always on', R, 506, {px: 12, align: 'right', alpha: 1 - m});
    text('only while live', R, 506, {px: 12, align: 'right', alpha: m});
    const B = [0, (WIN[0][1] + WIN[1][0]) / 2, (WIN[1][1] + WIN[2][0]) / 2, 1];
    WIN.forEach(([a, b], i) => {
      const s0 = lerp(B[i], a - 0.004, m), s1 = lerp(B[i + 1], a + 0.071, m); // after: on for the event plus a short drain, as measured
      bar(X(s0) - 0.5, 517, X(s1) - X(s0) + 1, 12, C.fg, C.dark ? 0.32 : 0.22);
    });
    line([[x, 457], [x, 481]], 0.5, C.fg); line([[x, 512], [x, 534]], 0.5, C.fg); // playhead, kept clear of the labels
  }
  const RUN = 0.8; // illustrated time for one request through the new service
  function latency(e) {
    // two bars at the same scale; a request runs each at the same speed, so the short one finishes six times as often
    const full = R - L, short = lerp(full, full / 6, e), v = full / (RUN * 6);
    label('Latency', L, 214);
    text('Company standard', L, 244, {px: 12.5});
    bar(L, 254, full, 6, C.fg, C.dark ? 0.3 : 0.2);
    text('This service', L, 290, {px: 12.5});
    text('6× lower', R, 290, {px: 12.5, align: 'right', color: C.fg, alpha: e});
    bar(L, 300, short, 6, C.accent, 1);
    [[254, full, C.fg], [300, short, C.accent]].forEach(([y, len, col]) => {
      ctx.beginPath(); ctx.arc(L + (time * v) % len, y + 3, 4 / k, 0, 7); ctx.fillStyle = rgba(col); ctx.fill();
    });
    const after = lerp(full, full * 0.314, e);
    label('Unit cost', L, 372);
    bar(L, 386, full, 6, C.fg, C.dark ? 0.3 : 0.2);
    text('before', R, 380, {px: 12.5, align: 'right'});
    bar(L, 410, after, 6, C.accent, 1);
    text('after', L + after + 8 / k, 416, {px: 12.5, color: C.fg, alpha: e});
  }
  function team(e) {
    let lx = L; // legend: the first four, then the hires
    const item = (str, color) => {
      ctx.beginPath(); ctx.arc(lx + 4 / k, 66 - 4 / k, 4 / k, 0, 7); ctx.fillStyle = rgba(color); ctx.fill();
      text(str, lx + 13 / k, 66, {px: 12.5});
      lx += 13 / k + ctx.measureText(str).width + 20 / k;
    };
    item('first 4', C.fg); item('7 hires', C.accent);
    label('3 core products', L, 334);
    const kk = 30 - 26 * inOut(clamp(e)); // e: the ticket count's own clock, which starts after the team has grown
    label('Weekly support tickets', L, 400);
    text(e >= 0.995 ? 'under 5' : `${Math.ceil(kk)}`, R, 400, {px: 12.5, align: 'right', color: C.fg});
    for (let i = 0; i < 30; i++) {
      const v = clamp(kk - i);
      bar(L + i * 11.6, 414 + (1 - v) * 12, 6.5, 34, i < 4 ? mix(C.fg, C.accent, e) : C.fg, (C.dark ? 0.55 : 0.45) * v + (i < 4 ? 0.4 * e : 0));
    }
  }

  // results stay on screen: full strength once a query returns, dimmed while the next one is typed
  const resA = (j) => { const t = time % QT; return 0.35 + 0.65 * clamp((t - 1.85 - j * 0.09) / 0.25) * (1 - clamp((t - 3.05) / 0.25)); };
  function kuvera(e) {
    const t = time % QT, q = QUERIES[Math.floor(time / QT) % QUERIES.length];
    // the search box: icon, the query being typed, a caret
    ctx.beginPath(); ctx.arc(46, 76, 5.5 / k, 0, 7); ctx.moveTo(46 + 4 / k, 76 + 4 / k); ctx.lineTo(46 + 8 / k, 76 + 8 / k);
    ctx.strokeStyle = rgba(C.muted); ctx.lineWidth = 1.4 / k; ctx.stroke();
    const typed = q.slice(0, Math.ceil(q.length * clamp(t / 0.9)));
    const tx = 46 + 15 / k;
    text(typed, tx, 82, {px: 14, color: C.fg});
    const cx = tx + ctx.measureText(typed).width + 2 / k;
    if (Math.floor(time * 2.4) % 2 === 0 || t < 1) line([[cx, 70], [cx, 86]], 0.8, C.fg, 1.2);
    // the query going out to every shard, and the hits coming back
    const out = (t - 1.0) / 0.4, back = (t - 1.45) / 0.4;
    if (out > 0 && out < 1) drawFlow({ps: DOWN.map((r) => ({r, d: out * r.len}))}, 1);
    if (back > 0 && back < 1) drawFlow({ps: UP.map((r) => ({r, d: back * r.len}))}, 1);
    // results: an icon and two lines of text, as placeholders
    for (let j = 0; j < 4; j++) {
      const a = resA(j); if (a < 0.01) continue;
      const y = 284 + j * 38 + (1 - a) * 6;
      rr(38, y - 7, 14, 14, 3); ctx.fillStyle = rgba(j ? edgeC : C.accent, a); ctx.fill();
      bar(62, y - 6, RESULT_W[j], 5, C.fg, 0.45 * a);
      bar(62, y + 3, RESULT_W[j] * 0.6, 4, C.muted, 0.3 * a);
    }
    const full = R - L, after = lerp(full, full * 0.4, e);
    label('Average search time', L, 450);
    text('Before', L, 476, {px: 12.5});
    bar(L, 484, full, 6, C.fg, C.dark ? 0.3 : 0.2);
    text('After', L, 510, {px: 12.5});
    text('60% less time', R, 510, {px: 12.5, align: 'right', color: C.fg, alpha: e});
    bar(L, 518, after, 6, C.accent, 1);
  }

  const cardA = (i) => { const t = time % IT, xs = tileOf(PICK)[0]; const t0 = 2.4 * clamp((xs + 52 - (L - 10)) / (R - L + 20)); return clamp((t - t0 - 0.3 - i * 0.28) / 0.3) * reset(t); };
  function insights() {
    const t = time % IT, bx = scanX(t), r = reset(t);
    // the scan line
    if (t < 2.5) {
      const g = ctx.createLinearGradient(bx - 40, 0, bx, 0);
      g.addColorStop(0, rgba(C.accent, 0)); g.addColorStop(1, rgba(C.accent, C.dark ? 0.12 : 0.08));
      ctx.fillStyle = g; ctx.fillRect(bx - 40, 64, 40, 142);
      line([[bx, 64], [bx, 206]], 0.7, C.accent, 1.2);
    }
    for (let j = 0; j < TILES; j++) {
      const [x, y] = tileOf(j), sp = SPARKS[j];
      line(sp.map((v, i) => [x - 42 + i * 10.5, y + 8 - v * 30]), 0.9, C.muted, 1); // price line
      // one mark per fund once the scan has passed it: its insights are ready
      const on = clamp((bx - (x + 52)) / 30) * r;
      ctx.beginPath(); ctx.arc(x + 42, y - 18, 2.8 / k, 0, 7); ctx.fillStyle = rgba(C.accent, on); ctx.fill();
    }
    // the picked fund, and its insights
    const [px, py] = tileOf(PICK), open = cardA(0);
    rr(px - 55, py - 31, 110, 62, 9); ctx.strokeStyle = rgba(C.accent, open); ctx.lineWidth = 1.4 / k; ctx.stroke();
    line([[px, py + 31], [px, 236]], open, C.accent, 1);
    CARDS.forEach((c, i) => {
      const a = cardA(i); if (a < 0.01) return;
      const y = 264 + i * 34 + (1 - a) * 8;
      ctx.beginPath(); ctx.arc(44, y, 3.2 / k, 0, 7); ctx.fillStyle = rgba(C.accent, a); ctx.fill();
      text(c, 44 + 12 / k, y + 4.5 / k, {px: 13, color: C.fg, alpha: a});
    });
  }

  // ---------- the eight scenes ----------
  const ph = () => time % DAY / DAY;
  // on demand: a server starts when an event goes live, and stops once the event has ended and its
  // last request has passed through it, so no request ever runs through a server that is off
  const busy = new Array(8).fill(-1), lvl = [...Array(8)].map((_, i) => onDemand(i, ph()));
  const level = (i) => (rm.matches ? onDemand(i, ph()) : inOut(lvl[i]));
  function updLevels(dt) {
    const p = ph(), since = WIN.reduce((s, [a]) => (p >= a ? (p - a) * DAY : s), 0);
    for (let i = 0; i < 8; i++) {
      const need = (isLive(p) && since > i * 0.07) || time < busy[i];
      lvl[i] = clamp(lvl[i] + (need ? dt : -dt) / 0.45);
    }
  }
  const teamRoute = (d, n) => { const x = dotX(d, n), px = PROD_X[prodOf(x)]; return [[x, 178], [x, 235], [px, 235], [px, 275]]; };
  const SC = [
    { cap: 'Live Events Service', speed: 230,
      build: () => ({units: liveUnits((i) => ({p: 1, led: 0.55 + 0.45 * Math.sin(time * 3.1 + i * 1.7)})), edges: liveEdges(() => 1)}),
      rate: () => 16, pick: () => pickLive(() => true, ID) },
    { cap: 'Live Events · before', speed: 300,
      build: () => { const live = isLive(ph()); return {units: liveUnits((i) => ({p: 1, led: live ? 0.6 + 0.4 * Math.sin(time * 9 + i * 2) : 0.15})), edges: liveEdges(() => 1)}; },
      rate: () => (isLive(ph()) ? 22 : 0), pick: () => pickLive(() => true, ID) },
    { cap: 'Live Events · after', speed: 300,
      build: () => ({units: liveUnits((i) => { const q = level(i); return {p: q, led: q, ring: Math.sin(q * Math.PI)}; }), edges: liveEdges(level)}),
      rate: () => (isLive(ph()) ? 22 : 0), pick: () => pickLive((i) => level(i) > 0.6, ID, true),
      launched: (p) => { busy[p.r.srv] = Math.max(busy[p.r.srv], time + p.r.past / p.v); } },
    { cap: 'AI Verticalisation', speed: 200,
      build: () => {
        const U = [];
        for (let i = 0; i < 3; i++) U.push(unit({x: CX, y: 140, w: 336, h: 189, r: 6, stroke: 0.7, a: i ? 0 : 1}));
        for (let i = 0; i < 8; i++) U.push(unit({x: NODE_X[NODE_OF[i]], y: 300, w: 44, h: 30, r: 6, stroke: 0.75, a: i < 3 ? 1 : 0, led: i < 3 ? 0.9 : 0}));
        for (let j = 0; j < 4; j++) U.push(unit({x: CX, y: 470, w: 100, h: 178, r: 6, stroke: 0.7, a: j ? 0 : 1}));
        return {units: U, edges: {pipe: {pts: PIPE4.pts, a: 1}}};
      },
      rate: () => 9, pick: () => PIPE4 },
    { cap: 'AI Verticalisation · result', speed: 300,
      build: () => {
        const U = [];
        for (let i = 0; i < 3; i++) U.push(unit({x: CX - 100, y: 112, w: 144, h: 81, r: 5, stroke: 0.7, a: i ? 0 : 1}));
        for (let i = 0; i < 8; i++) U.push(unit({x: NODE5_X[NODE_OF[i]], y: 112, w: 30, h: 20, r: 4, stroke: 0.75, a: i < 3 ? 1 : 0}));
        for (let j = 0; j < 4; j++) U.push(unit({x: CX + 150, y: 112, w: 46, h: 81, r: 5, stroke: 0.7, a: j ? 0 : 1}));
        return {units: U, edges: {pipe: {pts: PIPE5.pts, a: 1}}};
      },
      rate: () => 10, pick: () => PIPE5 },
    { cap: 'Team', speed: 120,
      build: (e) => {
        e = enter(5, 0.5, 1.3); // the team grows first
        const n = 4 + 7 * e, U = [], edges = {}, last = Math.max(3, Math.ceil(n) - 1);
        for (let i = 0; i < 15; i++) {
          if (i <= 10) {
            const d = DOT_OF_UNIT(i), v = d < 4 ? 1 : clamp(n - d), s = 16 * (0.5 + 0.5 * v), x = dotX(d, n);
            U.push(unit({x, y: 170 - (1 - v) * 14, w: s, h: s, r: s / 2, a: v, stroke: 0, ink: d < 4 ? 1 : 0, fill: d < 4 ? 0 : 1}));
            edges['t' + d] = {pts: [[x, 178], [x, 235]], a: v};
          } else {
            const j = i - 11;
            U.push(unit({x: PROD_X[Math.min(j, 2)], y: 290, w: 86, h: 30, r: 6, stroke: 0.7, a: j < 3 ? 1 : 0}));
          }
        }
        // the whole team works across all three products: one bus, three drops
        edges.tb = {pts: [[dotX(0, n), 235], [dotX(last, n), 235]], a: 1};
        PROD_X.forEach((px, j) => (edges['p' + j] = {pts: [[px, 235], [px, 275]], a: 1}));
        return {units: U, edges};
      },
      rate: () => 8, pick: () => {
        const n = 4 + 7 * enter(5, 0.5, 1.3), d = (Math.random() * Math.floor(n)) | 0;
        return poly(teamRoute(d, n));
      } },
    { cap: 'Kuvera · global search', speed: 0,
      build: () => {
        const t = time % QT, flash = clamp(1 - Math.abs(t - 1.42) / 0.22), U = [], edges = {};
        for (let i = 0; i < 3; i++) U.push(unit({x: CX, y: 78, w: 348, h: 36, r: 18, stroke: 0.8, a: i ? 0 : 1}));
        for (let i = 0; i < 8; i++) {
          if (i < 3) U.push(unit({x: SHARD_X[i], y: 192, w: 78, h: 28, r: 6, stroke: 0.75, ring: flash * 0.8, label: `shard ${i + 1}`}));
          else if (i < 7) { const a = resA(i - 3); U.push(unit({x: CX, y: 284 + (i - 3) * 38 + (1 - a) * 6, w: 348, h: 30, r: 6, stroke: 0.4, a})); }
          else U.push(unit({x: CX, y: 398, w: 348, h: 30, r: 6, a: 0}));
        }
        for (let j = 0; j < 4; j++) U.push(unit({x: CX, y: 520, w: 200, h: 20, r: 6, a: 0}));
        edges.kq = {pts: [[CX, 96], [CX, 140]], a: 1};
        edges.kb = {pts: [[SHARD_X[0], 140], [SHARD_X[2], 140]], a: 1};
        edges.kr = {pts: [[SHARD_X[0], 238], [SHARD_X[2], 238]], a: 1};
        edges.ko = {pts: [[CX, 238], [CX, 268]], a: 1};
        SHARD_X.forEach((x, i) => { edges['kd' + i] = {pts: [[x, 140], [x, 178]], a: 1}; edges['ku' + i] = {pts: [[x, 206], [x, 238]], a: 1}; });
        return {units: U, edges};
      },
      rate: () => 0, pick: () => null },
    { cap: 'Kuvera · insights', speed: 0,
      build: () => {
        const U = [];
        // units 0..5 are the funds; the rest fold into them
        for (let j = 0; j < 15; j++) { const [x, y] = tileOf(j % TILES); U.push(unit({x, y, w: 104, h: 56, r: 7, stroke: 0.55, a: j < TILES ? 1 : 0})); }
        return {units: U, edges: {}};
      },
      rate: () => 0, pick: () => null },
  ];
  const N = SC.length;
  const flows = SC.map(() => new Flow());
  // each scene's counters run on a clock that starts once the scene has taken over the stage, after a
  // short hold on the starting state, and resets when the scene leaves, so it replays on the way back
  const since = new Array(N).fill(-1);
  const clocks = (w) => w.forEach((x, i) => { if (x > 0.6 && since[i] < 0) since[i] = time; else if (x < 0.02) since[i] = -1; });
  const enter = (i, delay = 0.35, dur = 1.1) => (rm.matches ? 1 : since[i] < 0 ? 0 : outCubic((time - since[i] - delay) / dur));
  // overlays hand over instead of overlapping: the old one is gone before the new one comes in
  const oa = (x) => smooth(0.5, 1, x);

  // ---------- scroll to scene ----------
  function target() {
    const mobile = innerWidth < 900, lineY = innerHeight * (mobile ? 0.78 : 0.5);
    const c = steps.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    if (lineY <= c[0]) return 0;
    for (let i = 0; i < c.length - 1; i++) if (lineY < c[i + 1]) return i + (lineY - c[i]) / (c[i + 1] - c[i]);
    return c.length - 1;
  }
  function weights() {
    const a = Math.min(Math.floor(sD), N - 1), b = Math.min(a + 1, N - 1), frac = sD - a;
    let f = rm.matches ? (frac < 0.5 ? 0 : 1) : smooth(0.2, 0.8, frac);
    if (a === b) f = 0;
    const w = new Array(N).fill(0); w[a] += 1 - f; w[b] += f;
    return {a, b, f, w};
  }

  // ---------- frame ----------
  function blend(A, B, f) {
    return A.map((ua, i) => {
      const ub = B[i], fi = inOut(clamp(f * 1.28 - i * 0.02)), o = {};
      for (const key of KEYS) o[key] = lerp(ua[key], ub[key], fi);
      o.dash = fi < 0.5 ? ua.dash : ub.dash; o.la = ua.label; o.lb = ub.label; o.f = fi;
      return o;
    });
  }
  function drawUnit(U, i, strokeOnly) {
    if (U.a < 0.01 || U.w < 0.5) return;
    ctx.globalAlpha = U.a * G;
    const x = U.x - U.w / 2, y = U.y - U.h / 2;
    if (U.pulse > 0.01 && !strokeOnly) { // a live feed: a slow ring going out
      const p = (time * 0.7 + i * 0.33) % 1;
      ctx.beginPath(); ctx.arc(U.x, U.y, U.w / 2 + p * 12, 0, 7); ctx.strokeStyle = rgba(C.accent, (1 - p) * 0.55 * U.pulse); ctx.lineWidth = 1 / k; ctx.stroke();
    }
    rr(x, y, U.w, U.h, U.r);
    if (!strokeOnly) { ctx.fillStyle = rgba(mix(mix(C.bg, C.fg, U.ink), C.accent, U.fill)); ctx.fill(); }
    if (U.stroke > 0.01) {
      ctx.lineWidth = 1.2 / k; ctx.strokeStyle = rgba(mix(edgeC, C.fg, U.stroke));
      if (U.dash) ctx.setLineDash([3 / k, 3 / k]);
      ctx.stroke(); ctx.setLineDash([]);
    }
    if (strokeOnly) return;
    if (U.led > 0.01 && U.h > 24) { ctx.beginPath(); ctx.arc(U.x, y + U.h * 0.17, Math.max(1.6 / k, U.h * 0.045), 0, 7); ctx.fillStyle = rgba(C.accent, U.led); ctx.fill(); }
    if (U.ring > 0.02) { const g = 3 + 7 * U.ring; rr(x - g, y - g, U.w + 2 * g, U.h + 2 * g, U.r + g); ctx.strokeStyle = rgba(C.accent, U.ring * 0.45); ctx.lineWidth = 1 / k; ctx.stroke(); }
    const la = U.la && 1 - U.f, lb = U.lb && U.f;
    if (la > 0.01) text(U.la, U.x, U.y + 4 / k, {px: 11.5, align: 'center', color: C.fg, alpha: la});
    if (lb > 0.01) text(U.lb, U.x, U.y + 4 / k, {px: 11.5, align: 'center', color: C.fg, alpha: lb});
  }
  let G = 1;
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (grid) ctx.drawImage(grid, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (pointer) {
      const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 200);
      g.addColorStop(0, rgba(C.accent, C.dark ? 0.1 : 0.06)); g.addColorStop(1, rgba(C.accent, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    }
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    const {a, b, f, w} = weights();
    const SA = SC[a].build(enter(a)), SB = b === a ? SA : SC[b].build(enter(b));
    // edges: shared ones morph, the rest cross-fade
    const keys = new Set([...Object.keys(SA.edges), ...Object.keys(SB.edges)]);
    for (const key of keys) {
      const ea = SA.edges[key], eb = SB.edges[key];
      if (ea && eb && ea.pts.length === eb.pts.length) line(ea.pts.map((p, i) => [lerp(p[0], eb.pts[i][0], f), lerp(p[1], eb.pts[i][1], f)]), lerp(ea.a, eb.a, f));
      else { if (ea) line(ea.pts, ea.a * (1 - f)); if (eb) line(eb.pts, eb.a * f); }
    }
    for (let i = 0; i < N; i++) drawFlow(flows[i], w[i]);
    const units = blend(SA.units, SB.units, f), fa = w[3] + w[4];
    units.forEach((U, i) => {
      drawUnit(U, i, false);
      if (fa > 0.01 && (i === 0 || i === 11) && U.a > 0.01) {
        const x = U.x - U.w / 2, y = U.y - U.h / 2;
        if (i === 0) world(x, y, U.w, U.h, 0, 1, fa, true);
        else world(x, y, U.w, U.h, foot.cx - CROP_HALF, foot.cx + CROP_HALF, fa, false);
        drawUnit(U, i, true);
      }
    });
    const tl = w[1] + w[2], o = w.map(oa);
    if (oa(tl) > 0.01) { ctx.globalAlpha = oa(tl); timeline(w[2] / tl); }
    if (o[4] > 0.01) { ctx.globalAlpha = o[4]; latency(enter(4)); }
    if (o[5] > 0.01) { ctx.globalAlpha = o[5]; team(rm.matches ? 1 : since[5] < 0 ? 0 : clamp((time - since[5] - 2.2) / 1.6)); }
    if (o[6] > 0.01) { ctx.globalAlpha = o[6]; kuvera(enter(6)); }
    if (o[7] > 0.01) { ctx.globalAlpha = o[7]; insights(); }
    for (let i = 0; i < N; i++) if (o[i] > 0.01) { ctx.globalAlpha = o[i]; label(SC[i].cap, L, 26); }
    ctx.globalAlpha = 1;
    text('Illustrative', L, H - 2, {px: 11.5, color: C.faint});
    // chapter rail: top right, or along the bottom where the caption needs the width
    ctx.globalAlpha = 1;
    const railY = cw < 600 ? H - 6 : 21;
    for (let i = 1; i < N; i++) {
      const on = clamp(1 - Math.abs(sD - i)), x = R - (N - 1 - i) * 19 - 14;
      bar(x, railY, 14, 2.2, on > 0.01 ? mix(edgeC, C.accent, on) : edgeC, 1);
    }
  }

  // ---------- sizing ----------
  function bakeGrid() {
    grid = document.createElement('canvas');
    grid.width = canvas.width; grid.height = canvas.height;
    const g = grid.getContext('2d'); g.scale(dpr, dpr);
    const cx = cw / 2, cy = ch / 2, maxd = Math.hypot(cx, cy), sp = 22, col = mix(C.line, C.faint, C.dark ? 0.3 : 0.2);
    for (let y = sp / 2; y < ch; y += sp) for (let x = sp / 2; x < cw; x += sp) {
      const a = clamp(1 - Math.hypot(x - cx, y - cy) / maxd) * 0.9;
      if (a < 0.05) continue;
      g.fillStyle = rgba(col, a); g.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
    }
  }
  function resize() {
    const r = canvas.getBoundingClientRect();
    cw = r.width; ch = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    const pad = cw < 500 ? 10 : 24;
    k = Math.min((cw - 2 * pad) / W, (ch - 2 * pad) / H); ox = (cw - W * k) / 2; oy = (ch - H * k) / 2;
    bakeGrid(); draw();
  }

  // ---------- loop ----------
  function stepFlows(dt) {
    const {w} = weights();
    SC.forEach((s, i) => {
      const fl = flows[i], on = w[i] > 0.01;
      if (on && fl.idle) for (let j = 0; j < 30; j++) fl.step(0.066, s.rate(), s.pick, s.speed, s.launched); // arrive mid-flow
      fl.idle = !on;
      fl.step(dt, on ? s.rate() : 0, s.pick, s.speed, s.launched);
    });
  }
  function emphasise() {
    const i = Math.round(sT);
    if (i === onIdx) return;
    onIdx = i; steps.forEach((el, j) => el.classList.toggle('on', j === i));
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    time += dt; updFoot(dt);
    sT = target(); sD += (sT - sD) * (1 - Math.exp(-dt * 7)); if (Math.abs(sT - sD) < 1e-4) sD = sT;
    clocks(weights().w); updLevels(dt); stepFlows(dt); emphasise(); draw();
    requestAnimationFrame(frame);
  }
  function play() { if (running || rm.matches) return; running = true; last = 0; requestAnimationFrame(frame); }
  function pause() { running = false; }
  function still() { sT = sD = target(); emphasise(); stepFlows(0); draw(); } // reduced motion: redraw on scroll only

  colors();
  sT = sD = target();
  updFoot(0); foot.cx = clamp(foot.sx, CROP_HALF, 1 - CROP_HALF); // start with the crop already on the subject
  stepFlows(0);
  resize();
  new ResizeObserver(resize).observe(canvas);
  const recolour = () => { colors(); bakeGrid(); draw(); };
  darkMq.addEventListener('change', recolour);
  new MutationObserver(recolour).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']}); // the theme switch
  rm.addEventListener('change', () => (rm.matches ? (pause(), still()) : play()));
  addEventListener('scroll', () => rm.matches && still(), {passive: true});
  stage.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); pointer = {x: e.clientX - r.left, y: e.clientY - r.top}; if (rm.matches) draw(); });
  stage.addEventListener('pointerleave', () => { pointer = null; if (rm.matches) draw(); });
  let inView = true;
  new IntersectionObserver(([en]) => { inView = en.isIntersecting; inView && !document.hidden ? play() : pause(); }).observe(stage);
  document.addEventListener('visibilitychange', () => (document.hidden || !inView ? pause() : play()));
  document.fonts?.ready.then(draw);
  story.classList.add('live');
  requestAnimationFrame(() => stage.classList.add('ready'));
  if (rm.matches) still(); else play();
}

const story = document.querySelector('.story');
if (story && story.querySelector('.stage canvas')?.getContext) start(story);
