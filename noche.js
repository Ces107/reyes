(function (root) {
  'use strict';
  const NIGHT = '#060708', SAY = '#b4bcc5', DIM = '#8b96a1', LAMP = '#ffc67d', CORE = '#fff2d9', SIGN = '#f3f4ef', INK = '#101214', FONT = 'Overpass, "Helvetica Neue", Arial, sans-serif', K = .52, FLOOR = 3;
  const hash = (i, j) => { let h = Math.imul(i + 1, 374761393) ^ Math.imul(j + 7, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const NP = { base: 'https://cesio.es/pueblos/pack/', bases: {}, tiles: 'https://vt-mapabase.idee.es/1.0.0/mapabase/', load, slowly, bits, colours: { NIGHT, SAY, LAMP, CORE, SIGN, INK } };
  function bits(s, n) { const o = new Uint8Array(n), b = s ? atob(s) : ''; for (let i = 0; i < n && i >> 3 < b.length; i++) { o[i] = b.charCodeAt(i >> 3) >> (i & 7) & 1; } return o; }
  const where = id => { const c = (id.match(/^([a-z]{2})-/) || [])[1]; if (c && !NP.bases[c]) { throw new Error('no folder for ' + id); } return (c ? NP.bases[c] : NP.base) + id.slice(0, 2) + '/' + id + '.bin'; };
  const rest = () => new Promise(r => setTimeout(r, 0));
  async function slowly(work) { let t = performance.now(), r; while (!(r = work.next()).done) { if (performance.now() - t > 14) { await rest(); t = performance.now(); } } return r.value; }
  function unzip(d) {
    let p = 10, b = 0, k = 0; const f = d[3]; if (f & 4) { p += 2 + d[p] + d[p + 1] * 256; } if (f & 8) { while (d[p++]); } if (f & 16) { while (d[p++]); } if (f & 2) { p += 2; }
    const e = d.length, o = new Uint8Array(d[e - 4] + d[e - 3] * 256 + d[e - 2] * 65536 + d[e - 1] * 16777216); let n = 0;
    const bits = m => { while (k < m) { b |= d[p++] << k; k += 8; } const v = b & (1 << m) - 1; b >>>= m; k -= m; return v; };
    const tree = L => { const c = new Uint16Array(16), at = new Uint16Array(16), s = new Uint16Array(L.length); for (const l of L) { c[l]++; } c[0] = 0; for (let i = 1; i < 16; i++) { at[i] = at[i - 1] + c[i - 1]; } L.forEach((l, i) => { if (l) { s[at[l]++] = i; } }); return [c, s]; };
    const sign = ([c, s]) => { let v = 0, first = 0, at = 0; for (let l = 1; l < 16; l++) { v |= bits(1); if (v - c[l] < first) { return s[at + v - first]; } at += c[l]; first = first + c[l] << 1; v <<= 1; } throw new Error('zip'); };
    const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    for (let last = 0; !last;) {
      last = bits(1); const t = bits(2); if (!t) { b = k = 0; const l = d[p] + d[p + 1] * 256; p += 4; o.set(d.subarray(p, p + l), n); n += l; p += l; continue; } if (t > 2) { throw new Error('zip'); } let A, B;
      if (t === 1) { A = tree(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); B = tree(Array(30).fill(5)); }
      else { const a = bits(5) + 257, c = bits(5) + 1, h = bits(4) + 4, C = Array(19).fill(0), L = []; for (let i = 0; i < h; i++) { C[OR[i]] = bits(3); } const T = tree(C); while (L.length < a + c) { const s = sign(T); if (s < 16) { L.push(s); } else { const v = s < 17 ? L[L.length - 1] : 0; for (let r = s < 17 ? 3 + bits(2) : s < 18 ? 3 + bits(3) : 11 + bits(7); r > 0; r--) { L.push(v); } } } A = tree(L.slice(0, a)); B = tree(L.slice(a)); }
      for (let s; (s = sign(A)) !== 256;) { if (s < 256) { o[n++] = s; continue; } s -= 257; let l = LB[s] + bits(LX[s]); const q = sign(B), x = q < 4 ? 0 : (q >> 1) - 1, r = (q < 4 ? q + 1 : (2 + (q & 1) << x) + 1) + bits(x); while (l--) { o[n] = o[n - r]; n++; } }
    }
    return o;
  }
  async function load(place, url) {
    const r = await fetch(url || where(place)); if (!r.ok) { throw new Error('place ' + place + ' ' + r.status); }
    let raw = new Uint8Array(await r.arrayBuffer()); if (raw[0] === 31 && raw[1] === 139) { raw = window.DecompressionStream ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : unzip(raw); }
    if (raw[0] !== 84 || raw[1] !== 51) { throw new Error('place ' + place + ': other format'); }
    const hl = raw[2] | raw[3] << 8 | raw[4] << 16 | raw[5] << 24, h = JSON.parse(new TextDecoder().decode(raw.subarray(6, 6 + hl))), n = h.n; return slowly(unfold(place, h, raw, n, 6 + hl));
  }
  function* unfold(place, h, raw, n, p) {
    const num = () => { let v = 0, s = 0, c; do { c = raw[p++]; v |= (c & 127) << s; s += 7; } while (c > 127); return v; }, zig = () => { const v = num(); return v & 1 ? -(v + 1) / 2 : v / 2; };
    const col = () => { const a = new Int32Array(n); for (let i = 0; i < n; i++) { a[i] = num(); } return a; };
    col(); const use = col(), homes = col(); yield; const fl = col(), top = col(); yield; const r1 = [], r2 = []; if (!h.refs) { let v = 0; for (let i = 0; i < n; i++) { r1.push(v += zig()); } for (let i = 0; i < n; i++) { r2.push(num()); } } yield;
    const first = new Int32Array(n + 1), at = [0], hole = []; for (let i = 0; i < n; i++) { if (i % 300 === 0) { yield; } first[i] = hole.length; for (let k = num(); k > 0; k--) { for (let m = num(), q = 0; q < m; q++) { hole.push(q > 0); at.push(at[at.length - 1] + num()); } } } first[n] = hole.length;
    const pts = at[at.length - 1], X = new Float32Array(pts), Y = new Float32Array(pts); let v = 0; for (let i = 0; i < pts; i++) { if (i % 6000 === 0) { yield; } v += zig(); X[i] = v / 5; } v = 0; for (let i = 0; i < pts; i++) { if (i % 6000 === 0) { yield; } v += zig(); Y[i] = v / 5; }
    const P = new Sitio(); yield* P.fill(place, h, { n, use, homes, fl, top, first, at, hole, X, Y }); P.refs = () => { if (h.refs) { return h.refs.split(' '); } const S = (h.sheets || '').split(' '); return r1.map((v, i) => (h.odd && h.odd[i]) || String(v).padStart(7, '0') + S[r2[i]]); }; return P;
  }
  function Sitio() { }
  Sitio.prototype.fill = function* (id, h, d) {
    const { n, use, homes, fl, top, first, at, hole, X, Y } = d; this.id = id; this.name = h.name; this.n = n; this.R = h.r; this.lon = h.lon; this.lat = h.lat;
    const some = homes.some(v => v > 0), can = this.can = Uint8Array.from(homes, v => some ? +(v > 0) : 1); this.total = can.reduce((a, v) => a + v, 0);
    const x0 = new Float32Array(n), y0 = new Float32Array(n), x1 = new Float32Array(n), y1 = new Float32Array(n), cx = new Float32Array(n), cy = new Float32Array(n), big = new Int32Array(n), area = new Float32Array(n);
    for (let i = 0; i < n; i++) {   if (i % 200 === 0) { yield; }
      let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9, best = -1;
      for (let r = first[i]; r < first[i + 1]; r++) {
        let s = 0, mx = 0, my = 0; const a = at[r], e = at[r + 1];
        for (let q = a, j = e - 1; q < e; j = q++) { const c = X[j] * Y[q] - X[q] * Y[j]; s += c; mx += (X[j] + X[q]) * c; my += (Y[j] + Y[q]) * c; a0 = Math.min(a0, X[q]); a1 = Math.max(a1, X[q]); b0 = Math.min(b0, Y[q]); b1 = Math.max(b1, Y[q]); }
        if (!hole[r] && Math.abs(s) / 2 > best) { best = Math.abs(s) / 2; big[i] = r; cx[i] = s ? mx / 3 / s : X[a]; cy[i] = s ? my / 3 / s : Y[a]; }
        if (s < 0) { X.subarray(a, e).reverse(); Y.subarray(a, e).reverse(); }
      }
      x0[i] = a0; y0[i] = b0; x1[i] = a1; y1[i] = b1; area[i] = Math.max(1, best);
    }
    yield; const H = this.H = Float32Array.from(fl, (f, i) => Math.max(1, Math.min(40, f >> 1)) * FLOOR + .5 + Math.min(12, top[i]) * .6);
    Object.assign(this, d, { x0, y0, x1, y1, cx, cy, big, area }); this.order = Array.from({ length: n }, (_, i) => i).sort((a, b) => y0[b] - y0[a]); yield;
    this.names = Object.entries(h.mon || {}).map(([i, m]) => ({ i: +i, name: m[0].charAt(0).toUpperCase() + m[0].slice(1), x: cx[i], y: cy[i], church: m[3] === 'c' })).concat((h.marks || []).map(m => ({ i: -1, name: m[1], x: m[2], y: m[3], church: m[0] === 'c' })));
    this.pow = new Float32Array(n); this.half = new Array(n); this.map = null; if (h.streets) { this.map = { streets: h.streets.map(s => ({ name: s[0], w: s[1] < 3 ? 2 : s[1] < 7 ? 5 : 7, pts: s[2] })), doors: [], water: (h.water || []).map(w => w[1]), land: null, lines: [] }; } yield;
    const s = (a, q) => { const b = Float32Array.from(a).sort(); return b[Math.min(b.length - 1, Math.floor(b.length * q))]; }; this.box = [s(x0, .01), s(y0, .01), s(x1, .99), s(y1, .99)];
  }
  const P = Sitio.prototype;
  P.count = function (lit) { let k = 0; for (let i = 0; i < this.n; i++) { k += lit[i] && this.can[i]; } return k; };
  P.fit = function (w, h, pad) { const p = Object.assign({ t: 0, r: 0, b: 0, l: 0 }, pad), [a, b, c, d] = this.box, W = w - p.l - p.r, V = h - p.t - p.b, z = Math.min(W / Math.max(60, c - a + 24), V / Math.max(60, d - b + 30)); return { x: (a + c) / 2 - (p.l - p.r) / 2 / z, y: (b + d) / 2 + (p.t - p.b) / 2 / z, z }; };
  P.close = function (i, w, h, pad, dpr) { const p = Object.assign({ t: 0, r: 0, b: 0, l: 0 }, pad), z = Math.min(w / 62, 6.4 * (dpr || 1), w / 2.6 / Math.sqrt(this.area[i])); return { x: this.cx[i] - (p.l - p.r) / 2 / z, y: this.cy[i] + this.H[i] * K / 2 + (p.t - p.b) / 2 / z, z }; };
  P.near = function (i, k) { const D = []; for (let j = 0; j < this.n; j++) { if (this.can[j]) { D.push([j === i ? -1 : (this.cx[j] - this.cx[i]) ** 2 + (this.cy[j] - this.cy[i]) ** 2, j]); } } return D.sort((a, b) => a[0] - b[0]).slice(0, k).map(a => a[1]); };
  P.xy = function (i) { const v = this.v; return [v.ox + this.cx[i] * v.z, v.oy - (this.cy[i] + this.H[i] * K) * v.z]; };
  P.byRef = function (ref) { this.refAt = this.refAt || new Map(this.refs().map((v, i) => [v, i])); const i = this.refAt.get(ref); return i === undefined ? -1 : i; };
  P.metres = function (lon, lat) { return [(lon - this.lon) * Math.cos(this.lat * Math.PI / 180) * 111320, (lat - this.lat) * 110574]; };
  P.nearest = function (x, y, reach) { let b = -1, d = reach; for (let i = 0; i < this.n; i++) { if (!this.can[i] || x < this.x0[i] - d || x > this.x1[i] + d || y < this.y0[i] - d || y > this.y1[i] + d) { continue; } if (this.inside(i, x, y)) { return i; } const e = this.away(i, x, y); if (e < d) { d = e; b = i; } } return b; };
  P.foot = function (i) { return this.v.oy - this.y0[i] * this.v.z; };
  P.pick = function (px, py, reach) {
    const { z, ox, oy } = this.v, x = (px - ox) / z, y = (oy - py) / z, o = this.order; reach = (reach === undefined ? 18 * this.v.dpr : reach) / z;
    for (let q = o.length - 1; q >= 0; q--) { const i = o[q]; if (!this.can[i] || x < this.x0[i] || x > this.x1[i] || y < this.y0[i] || y > this.y1[i] + this.H[i] * K) { continue; } if (this.inside(i, x, y - this.H[i] * K) || this.inside(i, x, y) || this.inside(i, x, y - this.H[i] * K / 2)) { return i; } }
    let best = -1, d = reach; for (let i = 0; i < this.n; i++) {
      if (!this.can[i] || x < this.x0[i] - d || x > this.x1[i] + d || y < this.y0[i] - d || y > this.y1[i] + d + this.H[i] * K) { continue; } const e = this.away(i, x, y - this.H[i] * K / 2); if (e < d) { d = e; best = i; }
    } return best;
  };
  P.inside = function (i, x, y) { let c = false; const { X, Y, at } = this; for (let r = this.first[i]; r < this.first[i + 1]; r++) { for (let a = at[r], e = at[r + 1], q = a, j = e - 1; q < e; j = q++) { if (Y[q] > y !== Y[j] > y && x < (X[j] - X[q]) * (y - Y[q]) / (Y[j] - Y[q]) + X[q]) { c = !c; } } } return c; };
  P.away = function (i, x, y) { let d = 1e9; const { X, Y, at } = this, r = this.big[i]; for (let a = at[r], e = at[r + 1], q = a, j = e - 1; q < e; j = q++) { const ux = X[q] - X[j], uy = Y[q] - Y[j], t = Math.max(0, Math.min(1, ((x - X[j]) * ux + (y - Y[j]) * uy) / (ux * ux + uy * uy || 1))); d = Math.min(d, Math.hypot(X[j] + ux * t - x, Y[j] + uy * t - y)); } return d; };
  P.draw = function (canvas, o) {
    o = o || {}; const w = canvas.width, h = canvas.height, dpr = o.dpr || 1; let a = o.at; if (typeof a === 'number') { a = this.close(a, w, h, o.pad, dpr); } if (!a) { a = this.fit(w, h, o.pad); }
    this.v = { z: a.z, x: a.x, y: a.y, ox: w / 2 - a.x * a.z, oy: h / 2 + a.y * a.z, w, h, dpr }; this.o = o;
    if (o.lit) { for (let i = 0; i < this.n; i++) { this.pow[i] = o.lit[i] && this.can[i] ? 1 : 0; } } if (o.only) { for (const [i, k] of o.only) { this.pow[i] = k; } }
    this.mine = new Set(o.mine || []); let k = 0; for (let i = 0; i < this.n; i++) { k += this.pow[i] > 0; } this.v.many = Math.min(1, 26 / Math.sqrt(1 + k));
    if (o.keep && this.tags) { const v = this.v; for (const t of this.tags) { t.x = v.ox + t.wx * v.z; t.y = v.oy - t.wy * v.z; } } else { this.old = this.tags; this.tags = null; } if (o.later) { return this.v; } this.paint(canvas.getContext('2d'), 0, 0, w, h); return this.v;
  };
  P.light = function (canvas, i, k) {
    this.pow[i] = k; if (!this.v) { return; } if (k > 0 && this.o.mine !== undefined) { this.mine.add(i); } const { z, ox, oy, w, h } = this.v, g = this.halo(i) + 3, x = ox + this.cx[i] * z, y = oy - (this.cy[i] + this.H[i] * K / 2) * z;
    const a = Math.max(0, Math.floor(Math.min(x - g, ox + this.x0[i] * z - 3))), b = Math.max(0, Math.floor(Math.min(y - g, oy - (this.y1[i] + this.H[i] * K) * z - 3))), c = Math.min(w, Math.ceil(Math.max(x + g, ox + this.x1[i] * z + 3))), d = Math.min(h, Math.ceil(Math.max(y + g, oy - this.y0[i] * z + 3))); if (c > a && d > b) { this.paint(canvas.getContext('2d'), a, b, c - a, d - b); }
  };
  P.halo = function (i) { const m = this.mine.has(i); return Math.max((m ? 11 : 6) * this.v.dpr, (13 + Math.sqrt(this.area[i]) * .75 + this.H[i] * .3) * (m ? 1.5 : 1) * this.v.z); };
  P.paint = function (g, rx, ry, rw, rh) {
    const { z, ox, oy, dpr } = this.v, zc = z / dpr, { x0, x1, y0, y1, H, pow, can } = this; g.save(); g.beginPath(); g.rect(rx, ry, rw, rh); g.clip(); g.fillStyle = NIGHT; g.fillRect(rx, ry, rw, rh);
    const wx0 = (rx - ox) / z, wx1 = (rx + rw - ox) / z, wy1 = (oy - ry) / z, wy0 = (oy - ry - rh) / z;
    this.ground(g, zc);
    const seen = [], glow = []; for (const i of this.order) { if (this.gone && this.gone[this.big[i]]) { continue; } const m = pow[i] ? this.halo(i) / z : 0; if (x1[i] + m < wx0 || x0[i] - m > wx1 || y1[i] + H[i] * K + m < wy0 || y0[i] - m > wy1) { continue; } seen.push(i); if (pow[i]) { glow.push(i); } }
    if (zc < 1.05) { this.far(g, seen, zc); } else { for (const i of seen) { this.house(g, i, zc); } }
    g.globalCompositeOperation = 'screen'; const S = sprite(), many = this.v.many;
    for (const i of glow) { const r = this.halo(i), x = ox + this.cx[i] * z, y = oy - (this.cy[i] + H[i] * K * .5) * z; g.globalAlpha = Math.min(1, pow[i]) * (this.mine.has(i) ? .95 : zc < 1.05 ? .35 + .4 * many : .62); g.drawImage(S, x - r, y - r, 2 * r, 2 * r); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (zc < 1.05) { this.dots(g, glow, zc); }
    if (this.o.labels) { this.write(g, zc, rx, ry, rw, rh); } g.restore();
  };
  let glowS = null; function sprite() {
    if (glowS) { return glowS; } const c = document.createElement('canvas'), n = 256; c.width = c.height = n; const g = c.getContext('2d'), r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    for (let i = 0; i <= 12; i++) { const t = i / 12, a = Math.pow(1 - t, 2.3) * .78; r.addColorStop(t, `rgba(255,${Math.round(186 - 34 * t)},${Math.round(104 - 42 * t)},${a.toFixed(3)})`); } g.fillStyle = r; g.fillRect(0, 0, n, n); return (glowS = c);
  }
  P.path = function (g, i, up) { const { X, Y, at, gone } = this, { z, ox, oy } = this.v; for (let r = this.first[i]; r < this.first[i + 1]; r++) { if (gone && gone[r]) { continue; } let q = at[r]; g.moveTo(ox + X[q] * z, oy - Y[q] * z - up); for (q++; q < at[r + 1]; q++) { g.lineTo(ox + X[q] * z, oy - Y[q] * z - up); } g.closePath(); } };
  const FAR = ['#35414c', '#44525f', '#546471'];
  P.far = function (g, L, zc) {
    const { X, Y, at } = this, { z, ox, oy, dpr } = this.v, e = (zc < .6 ? .55 : .25) * dpr, rough = (i, up) => {
      for (let r = this.first[i]; r < this.first[i + 1]; r++) { let q = at[r], n = at[r + 1], x = ox + X[q] * z, y = oy - Y[q] * z - up; if (this.hole[r] && zc < .3 || this.gone && this.gone[r]) { continue; } g.moveTo(x, y); for (q++; q < n; q++) { const a = ox + X[q] * z, b = oy - Y[q] * z - up; if (Math.abs(a - x) + Math.abs(b - y) < e) { continue; } g.lineTo(x = a, y = b); } g.closePath(); }
    }; const lots = (A, up) => { for (let q = 0; q < A.length; q += 250) { g.beginPath(); for (let k = q; k < Math.min(A.length, q + 250); k++) { rough(A[k], up ? this.H[A[k]] * K * z : 0); } g.fill('evenodd'); } };
    if (zc > .22) { g.fillStyle = '#151b20'; lots(L, false); } const T = [[], [], [], []]; for (const i of L) { T[this.can[i] ? Math.floor(hash(i, 3) * 3) : 3].push(i); } T.forEach((A, t) => { g.fillStyle = t === 3 ? '#1b2127' : FAR[t]; lots(A, true); });
  };
  P.dots = function (g, L, zc) {
    const { z, dpr } = this.v, least = (zc < .5 ? 1.7 : 2.2) * dpr; for (const mine of [false, true]) { g.beginPath(); for (const i of L) { if (this.mine.has(i) === mine && this.pow[i] > .3) { const s = Math.sqrt(this.area[i]) * z, m = mine ? least * 1.7 : least; if (s >= m) { this.path(g, i, this.H[i] * K * z); } else { const [x, y] = this.xy(i); g.rect(x - m / 2, y - m / 2, m, m); } } } g.fillStyle = mine ? CORE : LAMP; g.fill(); }
  };
  P.halves = function (i) {
    if (this.half[i] !== undefined) { return this.half[i]; } const { X, Y, at } = this, r = this.big[i], a = at[r], e = at[r + 1]; if (this.area[i] > 420 || this.H[i] > 5 * FLOOR + 1 || this.first[i + 1] - this.first[i] > 1) { return (this.half[i] = null); }
    let l = 0, ux = 1, uy = 0; this.ridge = this.ridge || new Float32Array(this.n * 2); for (let q = a, j = e - 1; q < e; j = q++) { const d = Math.hypot(X[q] - X[j], Y[q] - Y[j]); if (d > l) { l = d; ux = (X[q] - X[j]) / d; uy = (Y[q] - Y[j]) / d; } }
    this.ridge[i * 2] = ux; this.ridge[i * 2 + 1] = uy; let nx = -uy, ny = ux; if (nx * -.5 + ny * .86 < 0) { nx = -nx; ny = -ny; } const side = q => (X[q] - this.cx[i]) * nx + (Y[q] - this.cy[i]) * ny, o = []; for (let q = a, j = e - 1; q < e; j = q++) { const s = side(j), t = side(q); if (s >= 0) { o.push(X[j], Y[j]); } if (s * t < 0) { const k = s / (s - t); o.push(X[j] + (X[q] - X[j]) * k, Y[j] + (Y[q] - Y[j]) * k); } }
    return (this.half[i] = o);
  };
  P.house = function (g, i, zc) {
    const { X, Y, at, hole } = this, { z, ox, oy, dpr } = this.v, up = this.H[i] * K * z, k = this.pow[i], can = this.can[i], mine = this.mine.has(i), t0 = hash(i, 3), c0 = can ? mix('#2b3540', '#414e5a', t0) : '#191e23', warm = Math.min(1, k) * (zc < 3 ? 1 : .86);
    const wall = [mix(can ? '#161b20' : '#101417', '#4a3216', warm * .75), mix(can ? '#1d242a' : '#13171a', '#5d3f1b', warm * .75)], floors = Math.max(1, Math.round((this.H[i] - .5) / FLOOR)), win = zc > 2.4;
    for (let r = this.first[i]; r < this.first[i + 1]; r++) {
      if (hole[r] || this.gone && this.gone[r]) { continue; }
      for (let a = at[r], e = at[r + 1], q = a, j = e - 1; q < e; j = q++) {
        const dx = X[q] - X[j]; if (dx <= .05) { continue; } const dy = Y[q] - Y[j], l = Math.hypot(dx, dy), ax = ox + X[j] * z, ay = oy - Y[j] * z, bx = ox + X[q] * z, by = oy - Y[q] * z;
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx, by - up); g.lineTo(ax, ay - up); g.closePath(); g.fillStyle = wall[dy > 0 ? 0 : 1]; g.fill();
        if (!win || l < 2.6 || !can) { continue; }
        const m = Math.max(1, Math.floor(l / 3.1)), ux = (bx - ax) / l, uy = (by - ay) / l, f = floors * FLOOR * K * z / (floors * FLOOR), W = Math.min(1.15, l * .3);
        for (let s = 0; s < floors; s++) { for (let c = 0; c < m; c++) {
          const o = (c + .5) * l / m - W / 2, hh = hash(i * 31 + s, c * 17 + q), x = ax + ux * o, y = ay + uy * o - (s * FLOOR + 1) * f, on = k > 0 && (hh < .74 || (s === floors - 1 && c === 0));
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + ux * W, y + uy * W); g.lineTo(x + ux * W, y + uy * W - 1.35 * f); g.lineTo(x, y - 1.35 * f); g.closePath(); g.fillStyle = '#0a0d10'; g.fill();
          if (on) { g.globalAlpha = Math.min(1, k * 1.15); g.fillStyle = hh < .3 ? CORE : hh < .55 ? '#ffdca6' : LAMP; g.fill(); g.globalAlpha = 1; }
        } }
      }
    }
    g.beginPath(); this.path(g, i, up); const lit = mine ? '#e9ae62' : '#c98f4a', dark = mine ? '#c98a43' : '#a06e35'; g.fillStyle = mix(c0, dark, warm); g.fill('evenodd');
    const o = this.halves(i); if (o && o.length > 5) { g.beginPath(); for (let q = 0; q < o.length; q += 2) { g.lineTo(ox + o[q] * z, oy - o[q + 1] * z - up); } g.closePath(); g.fillStyle = mix(mix(c0, '#5b6976', .36), lit, warm); g.fill(); }
    if (zc > 1.6) { g.beginPath(); this.path(g, i, up); g.lineWidth = Math.max(.6, .5 * dpr); g.strokeStyle = k ? mix('#39434d', mine ? CORE : '#ffd9a0', warm) : can ? '#46525d' : '#22282d'; g.stroke(); }
    if (k > 0) {
      const s = Math.max(1.4 * dpr / z, Math.min(1.5, Math.sqrt(this.area[i]) * .16) * (mine ? 1.25 : 1)), x = ox + this.cx[i] * z, y = oy - this.cy[i] * z - up, R = this.ridge, ux = (R && R[i * 2] || 1) * s * z / 2, uy = (R && R[i * 2 + 1] || 0) * s * z / 2;
      if (this.inside(i, this.cx[i], this.cy[i])) { g.globalAlpha = Math.min(1, k * 1.2); g.fillStyle = CORE; g.beginPath(); for (const [p, q] of [[1, .75], [-1, .75], [-1, -.75], [1, -.75]]) { g.lineTo(x + ux * p - uy * q, y - uy * p - ux * q); } g.closePath(); g.fill(); g.globalAlpha = 1; }
    }
  };
  const line = (g, v, p) => { g.moveTo(v.ox + p[0] * v.z, v.oy - p[1] * v.z); for (let q = 2; q < p.length; q += 2) { g.lineTo(v.ox + p[q] * v.z, v.oy - p[q + 1] * v.z); } };
  P.ground = function (g, zc) {
    const M = this.map, v = this.v; if (!M) { return; }
    if (M.land) { g.fillStyle = '#0c151c'; for (const q of M.tiles) { g.fillRect(v.ox + q[0] * v.z, v.oy - q[1] * v.z, (q[2] - q[0]) * v.z, (q[1] - q[3]) * v.z); } g.beginPath(); for (const p of M.land) { line(g, v, p); g.closePath(); } g.fillStyle = NIGHT; g.fill(); }
    if (M.water.length) { g.beginPath(); for (const p of M.water) { line(g, v, p); g.closePath(); } g.fillStyle = '#0d171f'; g.fill(); }
    g.lineJoin = g.lineCap = 'round';
    if (M.lines.length && zc > .3) { g.beginPath(); for (const p of M.lines) { line(g, v, p); } g.lineWidth = Math.max(.5 * v.dpr, .3 * v.z); g.strokeStyle = '#12171c'; g.stroke(); }
    for (const w of [2, 5, 7]) { g.beginPath(); let k = 0; for (const s of M.streets) { if (s.w === w) { line(g, v, s.pts); k++; } } if (k) { g.lineWidth = Math.max((w === 2 ? .6 : 1) * v.dpr, w * v.z); g.strokeStyle = w === 2 ? '#141a1f' : w === 5 ? '#1a2026' : '#20272e'; g.stroke(); } }
    if (M.box) { const B = M.box, X = [v.ox + B[0] * v.z, v.ox + B[2] * v.z], Y = [v.oy - B[1] * v.z, v.oy - B[3] * v.z], f = 90 * v.z, o = 160 * v.z;
      for (const [e, d, up] of [[X[0], 1, 0], [X[1], -1, 0], [Y[0], 1, 1], [Y[1], -1, 1]]) { const l = up ? v.h : v.w; if (d > 0 ? e + f < 0 || e - o > l : e - f > l || e + o < 0) { continue; } const G = up ? g.createLinearGradient(0, e, 0, e + d * f) : g.createLinearGradient(e, 0, e + d * f, 0); G.addColorStop(0, NIGHT); G.addColorStop(1, 'rgba(6,7,8,0)'); g.fillStyle = G; const a = Math.min(e - d * o, e + d * f), n = f + o; if (up) { g.fillRect(X[0] - o, a, X[1] - X[0] + 2 * o, n); } else { g.fillRect(a, Y[0] - o, n, Y[1] - Y[0] + 2 * o); } }
    }
  };
  P.write = function (g, zc, rx, ry, rw, rh) {
    const v = this.v, { z, ox, oy, dpr, w, h } = v; if (!this.tags) {
      const T = this.tags = [], pad = 5 * dpr; const clear = this.o.clear || [4, 4], no = this.o.avoid; this.tagz = z; const free = (x, y, a, b) => { for (const t of T) { if (Math.abs(t.x - x) < t.a + a + pad && Math.abs(t.y - y) < t.b + b + pad) { return false; } } return true; };
      const put = (s, x, y, rot, size, kind) => { g.font = `${kind === 'n' ? 500 : 600} ${size * dpr}px ${FONT}`; const m = g.measureText(s).width / 2, c = Math.abs(Math.cos(rot)), n = Math.abs(Math.sin(rot)), q = size * dpr * .55, a = m * c + q * n, b = m * n + q * c; if (x - a < 4 || x + a > w - 4 || y - b < clear[0] || y + b > h - clear[1] || (no && x + a > no[0] && x - a < no[2] && y + b > no[1] && y - b < no[3]) || !free(x, y, a, b)) { return false; } T.push({ s, x, y, rot, size, kind, a, b, wx: (x - ox) / z, wy: (oy - y) / z }); return true; };
      const main = m => m.church ? /^(iglesia|catedral|bas[ií]lica|parroquia|esgl[eé]sia|igrexa|santa? |sant |san )/i.test(m.name) ? 0 : 1 : /^(ayuntamiento|concello|casa consistorial|ajuntament|udaletxea)/i.test(m.name) ? 2 : 3, N = this.names.slice().sort((a, b) => main(a) - main(b)); let k = 0;
      for (const t of this.old || []) { if (t.kind === 's' && zc > 1.5) { put(t.s, ox + t.wx * z, oy - t.wy * z, t.rot, t.size, 's'); } }
      for (const m of N) { if (k >= (zc < 1.05 ? 1 : 6)) { break; } if (zc > .28 && put(m.name.length > 34 ? m.name.slice(0, 32).trim() + '…' : m.name, ox + m.x * z, oy - (m.i < 0 ? m.y : this.y0[m.i]) * z + 11 * dpr, 0, 13, 'm')) { k++; } }
      if (this.map && zc > 1.5) {
        const done = new Map(); for (const t of T) { if (t.kind === 's') { done.set(t.s, (done.get(t.s) || []).concat([[t.x, t.y]])); } } for (const s of this.map.streets) {
          if (!s.name) { continue; } let best = null; for (let q = 0; q + 3 < s.pts.length; q += 2) {
            const x = ox + s.pts[q] * z, y = oy - s.pts[q + 1] * z; let e = q, X1 = x, Y1 = y; while (e + 3 < s.pts.length) { const a = ox + s.pts[e + 2] * z, b = oy - s.pts[e + 3] * z, mx = ox + s.pts[(q + e + 2 >> 2) * 2] * z, my = oy - s.pts[(q + e + 2 >> 2) * 2 + 1] * z, L = Math.hypot(a - x, b - y) || 1; if (Math.abs((a - x) * (my - y) - (b - y) * (mx - x)) / L > 4 * dpr) { break; } X1 = a; Y1 = b; e += 2; }
            const L = Math.hypot(X1 - x, Y1 - y), cx = (x + X1) / 2, cy = (y + Y1) / 2; if (L > (best ? best.L : 0) && cx > 0 && cx < w && cy > 0 && cy < h) { best = { L, cx, cy, r: Math.atan2(Y1 - y, X1 - x) }; }
          }
          if (!best) { continue; } g.font = `600 ${12 * dpr}px ${FONT}`; if (g.measureText(s.name).width > best.L * 1.25 + 20 * dpr) { continue; } const old = done.get(s.name) || []; if (old.some(o => Math.hypot(o[0] - best.cx, o[1] - best.cy) < 260 * dpr)) { continue; }
          let r = best.r; if (r > Math.PI / 2) { r -= Math.PI; } if (r <= -Math.PI / 2) { r += Math.PI; } if (put(s.name, best.cx, best.cy, r, 12, 's')) { old.push([best.cx, best.cy]); done.set(s.name, old); }
        }
      }
      if (this.map && zc > 4.6) { for (const d of this.map.doors) {
        let x = ox + d.x * z, y = oy - d.y * z; if (x < 0 || x > w || y < 0 || y > h + 40 * K * z) { continue; } if (d.i === undefined) { d.i = this.nearest(d.x, d.y, 9); } const i = d.i; if (i < 0) { continue; }
        x = ox + (d.x * .62 + this.cx[i] * .38) * z; y = oy - (d.y * .62 + this.cy[i] * .38 + this.H[i] * K) * z; put(d.n, x, y, 0, 10.5, 'n');
      } }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const t of this.tags) { if ((t.kind === 'n' && z < this.tagz * .96) || (t.kind === 's' && z < this.tagz * .7) || t.x + t.a < rx || t.x - t.a > rx + rw || t.y + t.b < ry || t.y - t.b > ry + rh) { continue; } g.save(); g.translate(t.x, t.y); g.rotate(t.rot); g.font = `${t.kind === 'n' ? 500 : 600} ${t.size * dpr}px ${FONT}`; g.lineWidth = 3.4 * dpr; g.strokeStyle = 'rgba(6,7,8,.86)'; g.strokeText(t.s, 0, 0); g.fillStyle = t.kind === 'm' ? SAY : DIM; g.fillText(t.s, 0, 0); g.restore(); }
  };
  const calm = s => s.replace(/[A-ZÀ-Ü]{3,}[A-ZÀ-Ü']*/g, w => /^(XX|II|III|VII|VIII|XII|XIII|XIV|XVI|XVII|XIX|XXI|XXII|XXIII)$/.test(w) ? w : w[0] + w.slice(1).toLowerCase()).replace(/^([^\s/]+) ([^/]+?),? \(?(de las?|de los|de|del|las?|los|el|els|les|dels|as|os)\)?$/i, (m, k, n, a) => k + ' ' + a.toLowerCase() + ' ' + n).replace(/ (DE|DEL|LAS?|LOS|EL|DA|DO|EN|AL|Y)(?= )/g, m => m.toLowerCase()); NP.calm = calm;
  P.streets = function () { if (/^[a-z]{2}-/.test(this.id)) { return Promise.resolve(this); } return this.asked || (this.asked = streets(this).catch(e => { this.asked = null; throw e; })); };
  async function streets(sitio) {
    const Z = 16, n = 2 ** Z, kx = Math.cos(sitio.lat * Math.PI / 180) * 111320, ky = 110574, R = Math.min(sitio.R, 700), tx = lon => (lon + 180) / 360 * n, ty = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n, back = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    const a = Math.floor(tx(sitio.lon - R / kx)), b = Math.floor(tx(sitio.lon + R / kx)), c = Math.floor(ty(sitio.lat + R / ky)), d = Math.floor(ty(sitio.lat - R / ky)), M = { streets: [], doors: [], water: [], land: [], lines: [], tiles: [] }, all = [], seen = new Set();
    for (let x = a; x <= b; x++) { for (let y = c; y <= d; y++) { all.push([x, y]); } }
    let got = 0; await Promise.all(all.map(async ([x, y]) => {
      const r = await fetch(`${NP.tiles}${Z}/${x}/${y}.pbf`).catch(() => null); if (!r || !r.ok) { return; } let t = new Uint8Array(await r.arrayBuffer()); if (t[0] === 31 && t[1] === 139) { t = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
      got++; const w0 = (x / n * 360 - 180 - sitio.lon) * kx, w1 = ((x + 1) / n * 360 - 180 - sitio.lon) * kx, n0 = (back(y) - sitio.lat) * ky, n1 = (back(y + 1) - sitio.lat) * ky; M.tiles.push([w0, n0, w1, n1]);
      tile(t, (name, geo, tag) => {
        const L = geo.map(p => { for (let q = 0; q < p.length; q += 2) { p[q] = w0 + p[q] * (w1 - w0); p[q + 1] = n0 + p[q + 1] * (n1 - n0); } return p; });
        if (name === 'comunidad_autonoma_pol') { M.land.push(...L); } else if (name === 'lamina_agua_pol') { M.water.push(...L); } else if (name === 'altimetria_lin') { M.lines.push(...L); } else if (name === 'portal_pto') { for (const p of L) { const s = String(tag.ref || ''); if (/[1-9]/.test(s) && s.length < 6) { const k = s + Math.round(p[0] / 4) + ' ' + Math.round(p[1] / 4); if (!seen.has(k)) { seen.add(k); M.doors.push({ n: s, x: p[0], y: p[1] }); } } } }
        else if (tag.tunel !== 'T') { const w = /^(camino|senda)/.test(name) ? 2 : name === 'via_urbana_lin' ? 5 : 7; for (const pts of L) { M.streets.push({ name: calm(tag.nombre || ''), w, pts }); } }
      });
    }));
    if (!got) { throw new Error('no map'); } M.box = [0, 1, 2, 3].map(k => (k === 0 || k === 3 ? Math.min : Math.max)(...M.tiles.map(q => q[k]))); if (!M.land.length) { M.land = null; } sitio.map = M; sitio.tags = null; return sitio;
  }
  const WANT = /^(comunidad_autonoma_pol|lamina_agua_pol|altimetria_lin|portal_pto|via_urbana_lin|carretera_.*_lin|autopista.*_lin|autovia.*_lin|camino_lin|senda_lin)$/;
  function read(b, f) { let p = 0; const v = () => { let s = 0, o = 0, c; do { c = b[p++]; o += (c & 127) * 2 ** s; s += 7; } while (c > 127); return o; }; while (p < b.length) { const t = v(), w = t & 7; let d; if (w === 0) { d = v(); } else if (w === 2) { const l = v(); d = b.subarray(p, p + l); p += l; } else { d = b.subarray(p, p + (w === 5 ? 4 : 8)); p += w === 5 ? 4 : 8; } f(t >> 3, d); } }
  function list(b) { const o = []; let p = 0; while (p < b.length) { let s = 0, v = 0, c; do { c = b[p++]; v += (c & 127) * 2 ** s; s += 7; } while (c > 127); o.push(v); } return o; }
  function tile(b, give) {
    const D = new TextDecoder(); read(b, (t, l) => {
      if (t !== 3) { return; } let name = '', ext = 4096; const F = [], keys = [], vals = []; read(l, (a, d) => { if (a === 1) { name = D.decode(d); } else if (a === 2) { F.push(d); } else if (a === 3) { keys.push(D.decode(d)); } else if (a === 4) { let v = ''; read(d, (q, e) => { v = q === 1 ? D.decode(e) : typeof e === 'number' ? e : ''; }); vals.push(v); } else if (a === 5) { ext = d; } });
      if (!WANT.test(name)) { return; } for (const f of F) {
        let g = [], tg = []; read(f, (a, d) => { if (a === 4) { g = list(d); } else if (a === 2) { tg = list(d); } }); const tag = {}; for (let i = 0; i + 1 < tg.length; i += 2) { tag[keys[tg[i]]] = vals[tg[i + 1]]; }
        const out = []; let x = 0, y = 0, cur = null; for (let i = 0; i < g.length;) { const c = g[i] & 7, k = g[i++] >> 3; if (c === 7) { continue; } for (let q = 0; q < k; q++) { x += g[i] & 1 ? -(g[i] + 1) / 2 : g[i] / 2; i++; y += g[i] & 1 ? -(g[i] + 1) / 2 : g[i] / 2; i++; if (c === 1) { cur = []; out.push(cur); } cur.push(x / ext, y / ext); } } give(name, out, tag);
      }
    });
  }
  root.Noche = NP;
})(typeof window !== 'undefined' ? window : globalThis);
