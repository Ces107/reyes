/* El plano para imprimir. */
(function (root) {
  'use strict';
  const FROM = Date.parse('2027-01-05T22:00:00+01:00'), UNTIL = Date.parse('2027-01-11T00:00:00+01:00');
  const COL = { Melchor: '#8a6d1f', Gaspar: '#c2571a', Baltasar: '#1f6fb2' }, INK = '#1d2747', SOFT = '#6b7280', FONT = 'Overpass, "Helvetica Neue", Arial, sans-serif';
  const W = 2100, H = 2970, BOX = { x: 90, y: 560, w: 1920, h: 1710 };
  const T = { night: 'La noche del 5 al 6 de enero de 2027 pasaron por aquí los Reyes Magos', own: 'Mi nombre:', print: (t) => 'Tu plano de ' + t + ' con las huellas', app: 'Para imprimirlo, toca los tres puntos de arriba y abre la página en el navegador.', about: 'Con sitio para escribir tu nombre', go: 'Imprimir', keep: 'Guardar', wait: 'Preparando el plano', no: 'No se ha podido preparar. Prueba otra vez', by: 'Casas: Dirección General del Catastro', church: '. Iglesias: colaboradores de OpenStreetMap, ODbL', streets: '. Calles: Instituto Geográfico Nacional, CC BY 4.0', file: 'plano',
    came: (k) => (k.before ? 'Llegó desde ' + k.before + (k.after ? ' y después fue a ' + k.after + '.' : '. Esta fue su última parada en España.') : 'Empezó aquí el recorrido' + (k.after ? ' y después fue a ' + k.after + '.' : '.')) };
  const minutes = (h) => { const [a, b] = h.split(':').map(Number); return (a < 12 ? a + 24 : a) * 60 + b; };
  function kings(file, i, nameOf) {
    return root.Reloj.NAMES.map((name) => {
      const at = file.at[name], mine = at[i];
      let before = -1, after = -1;
      for (let j = 0; j < at.length; j++) if (j !== i) {
        if (at[j] < mine) { if (before < 0 || at[j] > at[before]) before = j; } else if (at[j] > mine && (after < 0 || at[j] < at[after])) after = j;
      }
      return { name, hour: root.Reloj.hour(file, i, name), before: before < 0 ? '' : nameOf(before), after: after < 0 ? '' : nameOf(after) };
    });
  }
  const inOrder = (l) => [...l].sort((a, b) => minutes(a.hour) - minutes(b.hour));
  const lived = (o) => inOrder(o.kings).map((k) => ({ name: k.name, hour: k.hour, text: T.came(k) }));
  const NEAR = 38, STEP = 12;
  const cell2 = (a, b) => ((a + 8192) << 14) + b + 8192;
  function grid(P, size) {
    const m = new Map(), key = (x, y) => cell2(Math.floor(x / size), Math.floor(y / size));
    const add = (i) => { const k = key(P.cx[i], P.cy[i]), l = m.get(k); if (l) l.push(i); else m.set(k, [i]); };
    for (let i = 0; i < P.n; i++) if (P.can[i]) add(i);
    return Object.assign((x, y, reach) => {
      let b = -1, d = reach * reach;
      for (let a = Math.floor((x - reach) / size); a <= Math.floor((x + reach) / size); a++) for (let c = Math.floor((y - reach) / size); c <= Math.floor((y + reach) / size); c++) for (const i of m.get(cell2(a, c)) || []) {
        const q = (P.cx[i] - x) ** 2 + (P.cy[i] - y) ** 2;
        if (q < d) { d = q; b = i; }
      }
      return b;
    }, { add });
  }
  function cut(p) {
    const out = [[p[0], p[1]]];
    for (let i = 2; i < p.length; i += 2) {
      const x0 = p[i - 2], y0 = p[i - 1], l = Math.hypot(p[i] - x0, p[i + 1] - y0), n = Math.max(1, Math.round(l / STEP));
      for (let q = 1; q <= n; q++) out.push([x0 + (p[i] - x0) * q / n, y0 + (p[i + 1] - y0) * q / n]);
    }
    return out;
  }
  function* byStreets(P) {
    const at = grid(P, 40), lines = [], all = [], seen = new Set(), S = { n: 0, cx: [], cy: [] }, near = grid(S, 40);
    kept.set(all, near);
    let n = 0;
    for (const s of P.map.streets) {
      if (++n % 20 === 0) yield;
      let l = [];
      const end = () => { if (l.length > 4) lines.push(l); l = []; };
      for (const [x, y] of cut(s.pts)) {
        const k = cell2(Math.round(x / 5), Math.round(y / 5));
        if (at(x, y, NEAR) < 0) { end(); continue; }
        l.push(x, y);
        if (seen.has(k)) { end(); l = [x, y]; continue; }
        seen.add(k); all.push([x, y]); S.cy.push(y); near.add(S.cx.push(x) - 1);
      }
      end();
    }
    if (!all.length) return null;
    const doors = [], paths = [];
    for (let i = 0; i < P.n; i++) {
      if (i % 40 === 0) yield;
      const [q] = door(P, all, i), d = porch(P, i, ...all[q]);
      doors.push(d);
      if (Math.hypot(all[q][0] - d.x, all[q][1] - d.y) > 12) paths.push([all[q][0], all[q][1], d.x, d.y]);
    }
    const way = [...lines, ...paths];
    return { ways: [way, way, way], doors };
  }
  function porch(P, i, x, y) {
    const r = P.big ? P.big[i] : P.first[i];
    let m = Infinity, d = null;
    for (let a = P.at[r], e = P.at[r + 1], q = a, j = e - 1; q < e; j = q++) {
      const ux = P.X[q] - P.X[j], uy = P.Y[q] - P.Y[j], l = Math.hypot(ux, uy);
      if (l < 0.01) continue;
      const t = Math.max(0, Math.min(1, ((x - P.X[j]) * ux + (y - P.Y[j]) * uy) / (l * l))), k = l > 5 ? Math.max(2 / l, Math.min(1 - 2 / l, t)) : 0.5, px = P.X[j] + ux * k, py = P.Y[j] + uy * k, h = Math.hypot(px - x, py - y);
      if (h < m) { m = h; const s = (P.cx[i] - px) * -uy + (P.cy[i] - py) * ux > 0 ? 1 : -1; d = { i, x: px, y: py, u: -uy / l * s, v: ux / l * s, w: l }; }
    }
    if (!d) return { i, x: P.cx[i], y: P.cy[i], u: 0, v: 1, w: 3 };
    d.x -= d.u * 1.6; d.y -= d.v * 1.6;
    return d;
  }
  const kept = new WeakMap();
  function door(P, all, i) {
    if (!kept.has(all)) kept.set(all, grid({ n: all.length, can: all.map(() => 1), cx: all.map((a) => a[0]), cy: all.map((a) => a[1]) }, 40));
    const q = kept.get(all)(P.cx[i], P.cy[i], 60);
    if (q >= 0) return [q, false];
    for (const reach of [150, 500]) { const w = kept.get(all)(P.cx[i], P.cy[i], reach); if (w >= 0) return [w, true]; }
    let b = -1, d = Infinity;
    all.forEach(([x, y], j) => { const m = (x - P.cx[i]) ** 2 + (y - P.cy[i]) ** 2; if (m < d) { d = m; b = j; } });
    return [b, true];
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function net(P) {
    const all = [], index = new Map(), next = [], cells = new Map(), cell = (x, y) => Math.floor(x / 14) + ' ' + Math.floor(y / 14);
    const join = (a, b) => { if (a !== b && !next[a].includes(b)) { next[a].push(b); next[b].push(a); } };
    for (const s of P.map.streets) {
      let was = -1;
      for (const [x, y] of cut(s.pts)) {
        const k = Math.round(x / 5) + ' ' + Math.round(y / 5);
        let i = index.get(k);
        if (i === undefined) { i = all.length; index.set(k, i); all.push([x, y]); next.push([]); const c = cell(x, y); if (!cells.has(c)) cells.set(c, []); cells.get(c).push(i); }
        if (was >= 0) join(was, i);
        was = i;
      }
    }
    const own = next.map((n) => new Set(n));
    all.forEach(([x, y], i) => {
      for (const u of [-14, 0, 14]) for (const v of [-14, 0, 14]) for (const j of cells.get(cell(x + u, y + v)) || []) if (j > i && dist(all[i], all[j]) < 9 && ![...own[i]].some((n) => own[n].has(j))) join(i, j);
    });
    return { all, next };
  }
  function some(P, house, most) {
    const list = [];
    for (let i = 0; i < P.n; i++) if (P.can[i]) list.push(i);
    if (list.length <= most) return list;
    const c = house >= 0 ? { x: P.cx[house], y: P.cy[house] } : middle(P), far = (i) => (P.cx[i] - c.x) ** 2 + (P.cy[i] - c.y) ** 2;
    return list.sort((a, b) => far(a) - far(b) || a - b).slice(0, most).sort((a, b) => a - b);
  }
  const SIDES = [(x) => -x, (x, y) => -y, (x, y) => y];
  function way(P, king, o) {
    const { house = -1, most = Infinity } = o || {}, list = some(P, house, most), xy = [], houses = [];
    let length = 0, last = null;
    const go = (x, y) => { if (last) length += dist(last, [x, y]); last = [x, y]; xy.push(x, y); };
    const N = P.map && P.map.streets && P.map.streets.length && list.length ? net(P) : null;
    if (N) walk(P, N, list, SIDES[king], go, (i) => houses.push([i, length]));
    else for (const i of nearest(list.map((h) => [P.cx[h], P.cy[h]]), SIDES[king])) { go(P.cx[list[i]], P.cy[list[i]]); houses.push([list[i], length]); }
    return { way: new Float32Array(xy), houses, length, streets: !!N };
  }
  function nearest(pts, side) {
    const left = new Set(pts.keys()), out = [];
    let i = pts.reduce((b, q, j) => (side(...q) < side(...pts[b]) ? j : b), 0);
    while (left.size) {
      left.delete(i); out.push(i);
      let b = -1, m = Infinity;
      for (const j of left) { const d = (pts[j][0] - pts[i][0]) ** 2 + (pts[j][1] - pts[i][1]) ** 2; if (d < m) { m = d; b = j; } }
      i = b;
    }
    return out;
  }
  function walk(P, { all, next }, list, side, go, here) {
    const doors = new Map(), left = new Set();
    const mine = grid(only(P, list), 40);
    all.forEach(([x, y], i) => { if (mine(x, y, NEAR) >= 0) left.add(i); });
    for (const h of list) { const [q, far] = door(P, all, h); left.add(q); if (!doors.has(q)) doors.set(q, []); doors.get(q).push([h, far]); }
    let i = [...left].reduce((b, j) => (side(...all[j]) < side(...all[b]) ? j : b)), from = null;
    const step = (j) => {
      go(...all[j]);
      if (left.delete(j)) for (const [h, far] of doors.get(j) || []) { if (far) go(P.cx[h], P.cy[h]); here(h); if (far) go(...all[j]); }
      from = i; i = j;
    };
    step(i);
    while (left.size) {
      const fresh = next[i].filter((j) => left.has(j));
      if (fresh.length) { const a = all[i], b = from === null ? a : all[from]; const turn = (j) => ((all[j][0] - a[0]) * (a[0] - b[0]) + (all[j][1] - a[1]) * (a[1] - b[1])) / (dist(all[j], a) || 1); step(fresh.reduce((m, j) => (turn(j) > turn(m) ? j : m))); continue; }
      for (const j of back(all, next, i, left)) step(j);
    }
  }
  const only = (P, list) => { const can = new Uint8Array(P.n); for (const i of list) can[i] = 1; return { n: P.n, can, cx: P.cx, cy: P.cy }; };
  function back(all, next, i, left) {
    const was = new Map([[i, -1]]), queue = [i];
    for (let q = 0; q < queue.length; q++) for (const j of next[queue[q]]) if (!was.has(j)) {
      was.set(j, queue[q]);
      if (left.has(j)) { const out = []; for (let k = j; k !== i; k = was.get(k)) out.unshift(k); return out; }
      queue.push(j);
    }
    let b = -1, m = Infinity;
    for (const j of left) { const d = dist(all[i], all[j]); if (d < m) { m = d; b = j; } }
    return [b];
  }
  function* byHouses(P) {
    const three = [];
    for (const k of SIDES.keys()) {
      yield;
      const w = way(P, k).way, out = [];
      let l = [];
      for (let q = 0; q < w.length; q += 2) { if (l.length && Math.hypot(w[q] - l[l.length - 2], w[q + 1] - l[l.length - 1]) > 260) { out.push(l); l = []; } l.push(w[q], w[q + 1]); }
      out.push(l);
      three.push(out);
    }
    return three;
  }
  function tracks(P) { const w = slow(P); let r; do r = w.next(); while (!r.done); return r.value; }
  function* slow(P) {
    const streets = !!(P.map && P.map.streets && P.map.streets.length);
    const by = streets ? yield* byStreets(P) : null;
    if (by) return { ...by, streets: true };
    const doors = Array.from({ length: P.n }, (_, i) => porch(P, i, P.cx[i], P.y0[i] - 9));
    return { ways: P.total > 4000 ? [[], [], []] : yield* byHouses(P), doors, streets: false };
  }
  const CELL = 2, SIZES = [0.72, 0.6, 0.5];
  function* place(P, o) {
    const { z, w, h, long, wide } = o, cw = Math.ceil(w / CELL), ch = Math.ceil(h / CELL), own = new Int32Array(cw * ch), used = new Uint8Array(cw * ch), X = (x) => (o.ox + x * z) / CELL, Y = (y) => (o.oy - y * z) / CELL;
    const rings = P.at.length - 1, of = new Int32Array(rings).fill(-1), S = [null], order = P.order || Array.from({ length: P.n }, (_, i) => i);
    let n = 0;
    for (const i of order) {
      if (++n % 20 === 0) yield;
      if (X(P.x1[i]) < 0 || X(P.x0[i]) > cw || Y(P.y0[i]) < 0 || Y(P.y1[i]) - (o.up ? o.up(i) / CELL : 0) > ch) continue;
      for (let r = P.first[i]; r < P.first[i + 1];) {
        let e = r + 1;
        while (e < P.first[i + 1] && P.hole[e]) e++;
        const k = S.push({ i, r, e, seen: 0, at: null, free: [], by: new Map(), set: false }) - 1;
        for (let q = r; q < e; q++) of[q] = k;
        for (const up of o.up ? [0, o.up(i) / 2, o.up(i)] : [0]) fill(P, r, e, X, (y) => Y(y) - up / CELL, cw, ch, own, k);
        r = e;
      }
    }
    for (const [a, b, c, d] of o.no || []) for (let y = Math.max(0, Math.floor(b / CELL)); y < Math.min(ch, d / CELL); y++) used.fill(1, y * cw + Math.max(0, Math.floor(a / CELL)), y * cw + Math.min(cw, Math.ceil(c / CELL)));
    const under = new Set();
    for (const [a, b, c, d] of o.over || []) for (let y = Math.max(0, Math.floor(b / CELL)); y < Math.min(ch, d / CELL); y++) for (let q = y * cw + Math.max(0, Math.floor(a / CELL)); q < y * cw + Math.min(cw, Math.ceil(c / CELL)); q++) { if (own[q]) under.add(own[q]); own[q] = 0; used[q] = 1; }
    for (let y = 0; y < ch; y++) {
      if (y % 16 === 0) yield;
      for (let x = 0; x < cw; x++) {
        const k = own[y * cw + x];
        if (!k) continue;
        const s = S[k];
        s.seen++;
        let out = false;
        for (const [a, b] of BESIDE) {
          const u = x + a, v = y + b;
          if (u < 0 || v < 0 || u >= cw || v >= ch) continue;
          let q = own[v * cw + u];
          if (q === k) continue;
          if (!q) { const u2 = u + a, v2 = v + b; q = u2 < 0 || v2 < 0 || u2 >= cw || v2 >= ch ? 0 : own[v2 * cw + u2]; if (q === k) continue; if (!q) { out = true; continue; } }
          s.by.set(q, (s.by.get(q) || 0) + 1);
        }
        if (out || s.by.size) s.free.push(x, y, out ? 1 : 0);
      }
    }
    const bare = [], hide = [], doors = [[], [], []], steps = [[], [], []], T = { cw, ch, own, used, long: long / CELL, wide: wide / CELL };
    const list = S.slice(1).filter((s) => s.seen > 0), walls_ = (s) => { let c = 0; for (let q = 2; q < s.free.length; q += 3) c += s.free[q]; return c; };
    for (const s of list) s.open = walls_(s) + (s.i === o.house ? -1e6 : 0);
    list.sort((a, b) => a.open - b.open || a.i - b.i);
    for (const s of list) { const d = o.at && s.r === (P.big ? P.big[s.i] : s.r) ? o.at[s.i] : null; if (d) s.at = [X(d.x), Y(d.y)]; else { let a = 0, b = 0, c = 0; for (let q = P.at[s.r]; q < P.at[s.r + 1]; q++) { a += X(P.X[q]); b += Y(P.Y[q]); c++; } s.at = [a / c, b / c]; } }
    const put = (s, best) => { s.set = true; best.at.forEach(([x, y, fx, fy], k) => { doors[k].push([x * CELL, y * CELL, fx, fy, best.size]); stamp(T, x, y, fx, fy, best.size, 2); }); };
    const num = new Map(S.map((s, k) => [s, k]));
    n = 0;
    for (const s of list) { if (++n % 4 === 0) yield; if (s.seen < (o.join ? 30 : 8)) continue; const b = room(T, num.get(s), s, SIZES, 0.62, 0.08); if (b) put(s, b); }
    const gone = new Uint8Array(rings);
    for (const k of under) if (!S[k].seen) { S[k].gone = true; for (let q = S[k].r; q < S[k].e; q++) gone[q] = 1; }
    const group = Array.from(S, (_, k) => k);
    let left = list.filter((s) => !s.set);
    if (o.join) for (let again = true; again;) {
      again = false;
      for (const s of left) { let b = 0, m = 1; for (const [q, c] of s.by) if (S[q].set && S[q].i !== o.house && c > m) { m = c; b = q; } if (b) { group[num.get(s)] = group[b]; s.now = true; again = true; } }
      for (const s of left) if (s.now) s.set = true;
      left = left.filter((s) => !s.set);
    }
    for (const s of left) { const b = s.seen >= 30 ? room(T, num.get(s), s, [0.6, 0.5, 0.42], 1, 0.12) : null; if (b) { put(s, b); s.on = true; } else { for (let q = s.r; q < s.e; q++) gone[q] = 1; s.gone = true; } yield; }
    const same = (q, k) => own[q] && group[own[q]] === k, right = (q, k) => same(q, k) && same(q + 1, k) && same(q + cw, k);
    const wide_ = (q, k) => { const c = q % cw; if (c < 2 || c > cw - 3 || q < 2 * cw || q >= cw * (ch - 2)) return false; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) if (!same(q + b * cw + a, k)) return false; return true; };
    for (const [whole, least, near_] of [...(o.join ? [[wide_, 9, 37]] : []), [(q, k) => right(q, k) && same(q - 1, k) && same(q - cw, k), 5, 17], [right, 4, 17]]) for (let seen = new Uint8Array(cw * ch), y = 1; y < ch - 1; y++) {
      if (y % 16 === 0) yield;
      for (let x = 1; x < cw - 1; x++) {
        const q0 = y * cw + x, k = group[own[q0]];
        if (seen[q0] || !own[q0] || !whole(q0, k)) continue;
        const part = [q0];
        let touched = false;
        seen[q0] = 1;
        for (let n = 0; n < part.length; n++) {
          const q = part[n], u = q % cw, v = (q - u) / cw;
          for (let a = -6; a <= 6 && !touched; a++) for (let b = -6; b <= 6; b++) if (a * a + b * b < near_ && u + a >= 0 && u + a < cw && v + b >= 0 && v + b < ch && used[q + b * cw + a] === 2) { touched = true; break; }
          for (const e of [q - 1, q + 1, q - cw, q + cw]) { const c = e % cw; if (!seen[e] && c > 0 && c < cw - 1 && e > cw && e < cw * (ch - 1) && whole(e, k)) { seen[e] = 1; part.push(e); } }
        }
        if (touched || part.length < least) continue;
        const by = new Map(), i = own[part[Math.floor(part.length / 2)]], free = [];
        let a = 0, b = 0;
        for (const q of part) { const u = q % cw, v = (q - u) / cw; a += u; b += v; for (const [c, d] of BESIDE) for (let m = 0; m < 3; m++) { const u2 = u + c * m, v2 = v + d * m; if (u2 < 1 || v2 < 1 || u2 > cw - 2 || v2 > ch - 2) break; const e = v2 * cw + u2; if (own[e] === i && !by.has(e) && !(same(e - 1, k) && same(e + 1, k) && same(e - cw, k) && same(e + cw, k))) { by.set(e, 1); free.push(u2, v2, 1); } } }
        const p = { free: free.length ? free : [x, y, 1], at: [a / part.length, b / part.length] }, best = room(T, i, p, SIZES, 0.62, 0.08) || room(T, i, p, [0.5, 0.42], 1, 0.5);
        if (best) put(S[i], best); else if (whole === wide_) continue; else if (o.join && part.length < 40) { const near = new Set(); for (const q of part) for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) if (same(q + b * cw + a, k)) near.add(q + b * cw + a); for (const q of near) hide.push((q % cw) * CELL, Math.floor(q / cw) * CELL); } else bare.push([x * CELL, y * CELL, part.length]);
      }
    }
    if (o.join) for (const [a, b, c, d] of o.over || []) {
      yield;
      const x0 = Math.max(2, Math.floor(a / CELL) - 5), x1 = Math.min(cw - 2, Math.ceil(c / CELL) + 5), y0 = Math.max(2, Math.floor(b / CELL) - 5), y1 = Math.min(ch - 2, Math.ceil(d / CELL) + 5), seen = new Set();
      const thin = (q) => { const k = group[own[q]]; if (!own[q]) return false; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) { const e = q + v * cw + u, x = e % cw; if (x > 0 && x < cw - 1 && e > cw && e < cw * (ch - 1) && right(e, k) && same(e - 1, k) && same(e - cw, k)) return false; } return true; };
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const q0 = y * cw + x;
        if (seen.has(q0) || !thin(q0)) continue;
        const part = [q0], k = group[own[q0]];
        let touched = false;
        seen.add(q0);
        for (let n = 0; n < part.length; n++) {
          const q = part[n], u = q % cw, v = (q - u) / cw;
          for (let a = -5; a <= 5 && !touched; a++) for (let b = -5; b <= 5; b++) if (a * a + b * b < 26 && u + a >= 0 && u + a < cw && v + b >= 0 && v + b < ch && used[q + b * cw + a] === 2) { touched = true; break; }
          for (const e of [q - 1, q + 1, q - cw, q + cw]) { const c = e % cw, w = (e - c) / cw; if (!seen.has(e) && c >= x0 && c < x1 && w >= y0 && w < y1 && same(e, k) && thin(e)) { seen.add(e); part.push(e); } }
        }
        if (!touched && part.length > 3) for (const q of part) hide.push((q % cw) * CELL, Math.floor(q / cw) * CELL);
      }
    }
    for (let k = 0; k < 3; k++) for (const l of o.ways[k] || []) {
      let rest = (k + 0.4) * o.step / 3, f = 0;
      for (let q = 2; q < l.length; q += 2) {
        const x0 = X(l[q - 2]), y0 = Y(l[q - 1]), dx = X(l[q]) - x0, dy = Y(l[q + 1]) - y0, d = Math.hypot(dx, dy) * CELL;
        if (d < 0.01) continue;
        const fx = dx * CELL / d, fy = dy * CELL / d;
        for (; rest <= d; rest += o.step, f++) {
          const side = (f % 2 ? 1 : -1) * wide * 0.5 / CELL, x = x0 + fx * rest / CELL - fy * side, y = y0 + fy * rest / CELL + fx * side;
          if (clear(T, x, y, fx, fy, 1.25, 0.3)) { steps[k].push([x * CELL, y * CELL, fx, fy, 0.9]); stamp(T, x, y, fx, fy, 1, 1); }
        }
        rest -= d;
      }
      if (++n % 4 === 0) yield;
    }
    return { doors, steps, gone, of, group, shapes: S, bare, hide };
  }
  const paper = (P, U, o) => { const at = view(P, o); return { z: at.z, ox: BOX.w / 2 - at.x * at.z, oy: BOX.h / 2 + at.y * at.z, w: BOX.w, h: BOX.h, long: 8, wide: 6.7, ways: U.ways, at: U.doors, step: 96, no: o.no, over: o.over, house: o.house, join: true }; };
  const screen = (P, U, o) => ({ z: o.z, ox: o.side / 2 - o.x * o.z, oy: o.side / 2 + o.y * o.z, w: o.side, h: o.side, long: 2.8 * o.dpr, wide: 3.1 * o.dpr, ways: U.ways, at: U.doors, step: 28 * o.dpr, up: (i) => P.H[i] * 0.52 * o.z, house: o.house });
  const BESIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function fill(P, r0, r1, X, Y, cw, ch, own, k) {
    let a = Infinity, b = -Infinity;
    for (let q = P.at[r0]; q < P.at[r0 + 1]; q++) { const y = Y(P.Y[q]); a = Math.min(a, y); b = Math.max(b, y); }
    for (let y = Math.max(0, Math.ceil(a - 0.5)); y <= Math.min(ch - 1, Math.floor(b - 0.5)); y++) {
      const c = [], m = y + 0.5;
      for (let r = r0; r < r1; r++) for (let s = P.at[r], e = P.at[r + 1], q = s, j = e - 1; q < e; j = q++) { const y1 = Y(P.Y[j]), y2 = Y(P.Y[q]); if (y1 > m !== y2 > m) { const x1 = X(P.X[j]); c.push(x1 + (X(P.X[q]) - x1) * (m - y1) / (y2 - y1)); } }
      c.sort((u, v) => u - v);
      for (let q = 0; q + 1 < c.length; q += 2) { const f = Math.max(0, Math.ceil(c[q] - 0.5)), t = Math.min(cw - 1, Math.floor(c[q + 1] - 0.5)); if (t >= f) own.fill(k, y * cw + f, y * cw + t + 1); }
    }
  }
  const DOTS = [];
  for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 0, 1]) DOTS.push([a, b]);
  function stamp(T, x, y, fx, fy, s, v) {
    const L = T.long * s + 0.3, D = T.wide * s + 0.3;
    for (let a = -L; a <= L; a += 0.7) for (let b = -D; b <= D; b += 0.7) { const u = Math.floor(x + fx * a - fy * b), q = Math.floor(y + fy * a + fx * b); if (u >= 0 && q >= 0 && u < T.cw && q < T.ch) T.used[q * T.cw + u] = v; }
  }
  function clear(T, x, y, fx, fy, s, most) {
    let n = 0;
    for (const [a, b] of DOTS) { const u = Math.floor(x + fx * a * T.long * s - fy * b * T.wide * s), v = Math.floor(y + fy * a * T.long * s + fx * b * T.wide * s); if (u < 0 || v < 0 || u >= T.cw || v >= T.ch || T.used[v * T.cw + u]) return false; if (T.own[v * T.cw + u]) n++; }
    return n <= most * DOTS.length;
  }
  function room(T, k, s, sizes, mine, others) {
    let best = null, cost = Infinity;
    const all = 3 * DOTS.length, lim = others * all, W = T.cw, H = T.ch, bad = (mx, my) => { const u = Math.floor(mx), v = Math.floor(my); if (u < 0 || v < 0 || u >= W || v >= H) return true; const c = v * W + u; return T.used[c] || (T.own[c] && T.own[c] !== k); };
    const jump = Math.max(1, Math.round(s.free.length / 3 / 30)) * 3;
    for (const size of sizes) {
      const L = T.long * size, D = T.wide * size, d = 2 * D + (size < SIZES[0] ? 0.8 : 1.6);
      for (let q = 0; q < s.free.length; q += jump) {
        const x = s.free[q] + 0.5, y = s.free[q + 1] + 0.5, base = (SIZES[0] - size) * 2 + Math.hypot(x - s.at[0], y - s.at[1]) * CELL / 60;
        if (base >= cost) continue;
        let nx = 0, ny = 0;
        for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) { const u = s.free[q] + a, v = s.free[q + 1] + b; if (u >= 0 && v >= 0 && u < T.cw && v < T.ch && T.own[v * T.cw + u] === k) { nx -= a; ny -= b; } }
        const l = Math.hypot(nx, ny);
        if (l < 1) { nx = 0; ny = 1; } else { nx /= l; ny /= l; }
        const tx = -ny, ty = nx;
        for (const off of [L + 0.8, L * 0.4, -L * 0.2].concat(mine > 0.9 ? [-L - 1, -L * 2, -L * 3] : [])) for (let way = 0; way < 3; way++) {
          if (base + way * 0.12 >= cost) continue;
          const e = way === 0 ? d : way === 1 ? d / 2 : 2 * L + 0.8, m = way === 2 ? off - L + D : off;
          if (bad(x + nx * m + tx * e, y + ny * m + ty * e) || bad(x + nx * m - tx * e, y + ny * m - ty * e)) continue;
          const at = way === 0 ? [-d, 0, d].map((t) => [x + nx * off + tx * t, y + ny * off + ty * t, -nx, -ny])
            : way === 1 ? [[-d / 2, 0], [d / 2, 0], [0, 2 * L + 0.4]].map(([t, b]) => [x + nx * (off + b) + tx * t, y + ny * (off + b) + ty * t, -nx, -ny])
              : [-1, 0, 1].map((t) => [x + nx * (off - L + D) + tx * t * (2 * L + 0.8), y + ny * (off - L + D) + ty * t * (2 * L + 0.8), tx, ty]);
          let on = 0, over = 0, no = false;
          for (const [mx, my, fx, fy] of at) { for (const [a, b] of DOTS) { const u = Math.floor(mx + fx * a * L - fy * b * D), v = Math.floor(my + fy * a * L + fx * b * D); if (u < 0 || v < 0 || u >= T.cw || v >= T.ch || T.used[v * T.cw + u]) { no = true; break; } const c = T.own[v * T.cw + u]; if (c === k) on++; else if (c && ++over > lim) { no = true; break; } } if (no) break; }
          if (no || on > mine * all) continue;
          const c = over / all * 6 + on / all + way * 0.12 + base;
          if (c < cost && at.every((m) => close(T, k, m[0], m[1], D + 3))) { cost = c; best = { at, size }; }
        }
      }
      if (best) return best;
    }
    return best;
  }
  function close(T, k, x, y, reach) {
    const r = Math.ceil(reach), X = Math.floor(x), Y = Math.floor(y);
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const u = X + a, v = Y + b; if (a * a + b * b <= reach * reach && u >= 0 && v >= 0 && u < T.cw && v < T.ch && T.own[v * T.cw + u] === k) return true; }
    return false;
  }
  const FIGURE = [[4, 0.17], [8, 0.42], [5, 0.45]];
  function star(g, x, y, r, c, k) {
    const page = root.Cielo && root.Cielo.outline ? root.Cielo.outline(k, r) : null, [n, deep] = FIGURE[k];
    g.fillStyle = c; g.beginPath();
    if (page) for (const [a, b] of page) g.lineTo(x + a, y + b);
    else for (let i = 0; i < 2 * n; i++) { const a = i * Math.PI / n, d = r * (i % 2 ? deep : 1); g.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d); }
    g.closePath(); g.fill();
  }
  function lines(g, text, w) {
    const out = [''];
    for (const t of text.split(' ')) { const l = out[out.length - 1], next = l ? l + ' ' + t : t; if (l && g.measureText(next).width > w) out.push(t); else out[out.length - 1] = next; }
    return out;
  }
  function fitted(g, text, font, w, h, big, small, gap) {
    for (let s = big; ; s -= 2) { g.font = font(s); const l = lines(g, text, w); if (s <= small || (l.length * s * gap <= h && l.every((x) => g.measureText(x).width <= w))) return [s, l]; }
  }
  const LEAST = 3.7;
  function view(P, o) {
    const all = P.fit(BOX.w, BOX.h, { t: 50, r: 50, b: 50, l: 50 }), h = o.house >= 0 ? { x: P.cx[o.house], y: P.cy[o.house] } : o.at;
    return all.z >= LEAST ? all : { ...(h || most(P, middle(P), BOX.w / LEAST, BOX.h / LEAST)), z: LEAST };
  }
  function most(P, c, w, h) {
    const near = [], all = [];
    for (let i = 0; i < P.n; i++) if (Math.abs(P.cx[i] - c.x) < w * 1.2 && Math.abs(P.cy[i] - c.y) < h * 1.2) near.push([P.cx[i], P.cy[i]]);
    for (let a = -15; a <= 15; a++) for (let b = -15; b <= 15; b++) {
      const x = c.x + a * w / 26, y = c.y + b * h / 26;
      let n = 0, u = 0, v = 0;
      for (const [p, q] of near) if (Math.abs(p - x) < w / 2 - 8 && Math.abs(q - y) < h / 2 - 8) { n++; u += p; v += q; }
      all.push([n, x, y, n ? Math.hypot(u / n - x, v / n - y) : 0]);
    }
    const top = Math.max(...all.map((q) => q[0])), [, x, y] = all.filter((q) => q[0] >= top * 0.97).sort((p, q) => p[3] - q[3])[0];
    return { x, y };
  }
  function middle(P) {
    const m = new Map(), key = (i) => Math.round(P.cx[i] / 100) + ' ' + Math.round(P.cy[i] / 100);
    for (let i = 0; i < P.n; i++) if (P.can[i]) { const k = key(i), q = m.get(k) || [0, 0, 0]; m.set(k, [q[0] + 1, q[1] + P.cx[i], q[2] + P.cy[i]]); }
    let best = [0, 0, 0], most = 0;
    for (const [k, q] of m) {
      const [a, b] = k.split(' ').map(Number);
      let n = 0;
      for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) n += (m.get((a + x) + ' ' + (b + y)) || [0])[0];
      if (n > most) { most = n; best = q; }
    }
    return best[0] ? { x: best[1] / best[0], y: best[2] / best[0] } : { x: 0, y: 0 };
  }
  function outline(g, P, s, X, Y) {
    g.beginPath();
    for (let r = s.r; r < s.e; r++) { for (let q = P.at[r]; q < P.at[r + 1]; q++) { if (q === P.at[r]) g.moveTo(X(P.X[q]), Y(P.Y[q])); else g.lineTo(X(P.X[q]), Y(P.Y[q])); } g.closePath(); }
  }
  let laid = 0;
  function track(g, x, y, u, v, z) {
    if (x < BOX.x - 12 || y < BOX.y - 12 || x > BOX.x + BOX.w + 12 || y > BOX.y + BOX.h + 12) return;
    if (++laid % 150 === 0) { g.fill(); g.beginPath(); }
    for (const t of [-1, 1]) { g.moveTo(x - v * 3.7 * z * t, y + u * 3.7 * z * t); g.ellipse(x - v * 3.7 * z * t, y + u * 3.7 * z * t, 8 * z, 3 * z, Math.atan2(v, u) + 0.12 * t, 0, Math.PI * 2); }
  }
  const parish = (m) => (/^(iglesia|catedral|bas[ií]lica|parroquia|esgl[eé]sia|igrexa|santa? |sant |san )/i.test(m.name) ? 0 : 1);
  function frame(g) { const { x, y, w, h } = BOX, r = 36; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function named(g, P, X, Y) {
    const w = BOX.w, h = BOX.h, cw = w / 2, ch = h / 2, full = new Int32Array(cw * ch), x_ = (x) => (X(x) - BOX.x) / 2, y_ = (y) => (Y(y) - BOX.y) / 2;
    for (let i = 0; i < P.n; i++) if (X(P.x1[i]) > BOX.x && X(P.x0[i]) < BOX.x + w && Y(P.y0[i]) > BOX.y && Y(P.y1[i]) < BOX.y + h) for (let r = P.first[i]; r < P.first[i + 1];) { let e = r + 1; while (e < P.first[i + 1] && P.hole[e]) e++; fill(P, r, e, x_, y_, cw, ch, full, 1); r = e; }
    const sum = new Int32Array((cw + 1) * (ch + 1));
    for (let y = 0; y < ch; y++) for (let x = 0, a = 0; x < cw; x++) { a += full[y * cw + x]; sum[(y + 1) * (cw + 1) + x + 1] = sum[y * (cw + 1) + x + 1] + a; }
    const free = (a, b, c, d) => a >= 8 && b >= 8 && c <= cw - 8 && d <= ch - 8 && !(sum[d * (cw + 1) + c] - sum[b * (cw + 1) + c] - sum[d * (cw + 1) + a] + sum[b * (cw + 1) + a]);
    g.font = '700 26px ' + FONT;
    for (const m of P.names.filter((q) => q.church).sort((a, b) => parish(a) - parish(b)).slice(0, 40)) {
      const own = m.i >= 0 && P.x1[m.i] > P.x0[m.i] ? [x_(P.x0[m.i]), y_(P.y1[m.i]), x_(P.x1[m.i]), y_(P.y0[m.i])] : [x_(m.x), y_(m.y), x_(m.x), y_(m.y)];
      if (own[2] < 20 || own[0] > cw - 20 || own[3] < 20 || own[1] > ch - 20) continue;
      const name = m.name.replace(/^Parroquia (?=San |Santa |Santo |Nuestra )/, 'Parroquia de '), words = name.split(' '), ways = [[name]];
      for (let k = 1; k < words.length; k++) if (!/^(de|del|la|las|los|el|y|san|santa|santo|sant|do|da|dos|das|i)$/i.test(words[k - 1])) ways.push([words.slice(0, k).join(' '), words.slice(k).join(' ')]);
      let best = null;
      for (const lines of ways) {
        const W2 = Math.ceil(Math.max(...lines.map((t) => g.measureText(t).width)) / 2) + 10, H2 = lines.length > 1 ? 34 : 19, over = lines.length > 1 ? Math.max(...lines.map((t) => t.length)) / name.length * 6 : 0;
        for (let y = Math.max(8, Math.floor(own[1] - H2 - 22)); y < own[3] + 22; y += 2) for (let x = Math.max(8, Math.floor(own[0] - W2 - 22)); x < own[2] + 22; x += 2) {
          if (!free(x, y, x + W2, y + H2)) continue;
          const dx = Math.max(0, own[0] - x - W2, x - own[2]), dy = Math.max(0, own[1] - y - H2, y - own[3]), c = Math.hypot(dx, dy) + over + Math.abs(x + W2 / 2 - (own[0] + own[2]) / 2) * 0.12 + Math.abs(y + H2 / 2 - (own[1] + own[3]) / 2) * 0.05;
          if (Math.hypot(dx, dy) <= 22 && (!best || c < best.c)) best = { c, name, lines, x: 2 * x + W2, y: 2 * y, box: [2 * x + 4, 2 * y, 2 * (x + W2) - 4, 2 * (y + H2)] };
        }
      }
      if (best) return best;
    }
    return null;
  }
  function dibujo(g, P, o) {
    const at = view(P, o), X = (x) => BOX.x + BOX.w / 2 + (x - at.x) * at.z, Y = (y) => BOX.y + BOX.h / 2 - (y - at.y) * at.z, kings = ['Melchor', 'Gaspar', 'Baltasar'];
    const church = o.laid ? o.laid.church : named(g, P, X, Y);
    if (!o.laid) {
      const e = BOX.w, b = BOX.h, w = API.place(P, paper(P, tracks(P), { ...o, no: [[0, 0, 14, 14], [e - 14, 0, e, 14], [0, b - 14, 14, b], [e - 14, b - 14, e, b]].concat(church ? [church.box] : []), over: [[0, 0, e, 4], [0, b - 4, e, b], [0, 0, 4, b], [e - 4, 0, e, b]] }));
      let q; do q = w.next(); while (!q.done);
      o.laid = Object.assign(q.value, { church });
    }
    const T = o.laid;
    g.save(); frame(g); g.clip();
    g.fillStyle = '#fdfcf8'; g.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
    for (const w of (P.map && P.map.water) || []) { g.fillStyle = '#d9e8f2'; g.beginPath(); for (let i = 0; i < w.length; i += 2) g.lineTo(X(w[i]), Y(w[i + 1])); g.fill(); }
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#ebe5d8';
    for (const s of (P.map && P.map.streets) || []) { g.lineWidth = Math.max(3, s.w * at.z); g.beginPath(); for (let i = 0; i < s.pts.length; i += 2) g.lineTo(X(s.pts[i]), Y(s.pts[i + 1])); g.stroke(); }
    const one = new Map();
    T.shapes.forEach((s, k) => { if (k && s.seen && !s.gone) { const l = one.get(T.group[k]); if (l) l.push(s); else one.set(T.group[k], [s]); } });
    for (const l of one.values()) {
      const mine = l[0].i === o.house, skin = mine ? '#f6c453' : '#f3e2c0';
      if (l.length > 1) { g.strokeStyle = '#b7a98c'; g.lineWidth = 3.4; for (const s of l) { outline(g, P, s, X, Y); g.stroke(); } }
      for (const s of l) { outline(g, P, s, X, Y); g.fillStyle = skin; g.fill('evenodd'); g.strokeStyle = l.length > 1 ? skin : mine ? '#8a5a00' : '#b7a98c'; g.lineWidth = l.length > 1 ? 1 : mine ? 4 : 1.6; g.stroke(); }
    }
    g.fillStyle = '#fdfcf8'; for (let q = 0; q < T.hide.length; q += 2) g.fillRect(BOX.x + T.hide[q], BOX.y + T.hide[q + 1], CELL, CELL);
    for (const L of [T.steps, T.doors]) kings.forEach((n, k) => { g.fillStyle = COL[n]; g.beginPath(); for (const [x, y, fx, fy, size] of L[k]) track(g, BOX.x + x, BOX.y + y, fx, fy, size); g.fill(); });
    if (church) { g.font = '700 26px ' + FONT; g.textAlign = 'center'; g.fillStyle = INK; church.lines.forEach((t, k) => g.fillText(t, BOX.x + church.x, BOX.y + church.y + 25 + k * 29)); }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 4; frame(g); g.stroke();
    return !!church;
  }
  function draw(o) {
    const cv = root.document.createElement('canvas'), g = cv.getContext('2d'), L = lived(o);
    cv.width = W; cv.height = H;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    [['Melchor', 910, 150, 20], ['Gaspar', 1050, 122, 27], ['Baltasar', 1190, 150, 20]].forEach(([n, x, y, r], k) => star(g, x, y, r * 1.35, COL[n], k));
    const [size] = fitted(g, o.name, (s) => '700 ' + s + 'px ' + FONT, 1700, 160, 140, 56, 1.1);
    g.font = '700 ' + size + 'px ' + FONT; g.fillStyle = INK; g.fillText(o.name, W / 2, 312, 1820);
    g.font = '400 46px ' + FONT; g.fillStyle = SOFT; g.fillText(T.night, W / 2, 382);
    g.textAlign = 'left'; g.font = '400 58px ' + FONT; g.fillStyle = INK; g.fillText(T.own, 330, 520);
    const x0 = 330 + g.measureText(T.own).width + 30;
    g.strokeStyle = '#9aa1ad'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, 528); g.lineTo(1770, 528); g.stroke();
    const church = dibujo(g, o.casas, o);
    L.forEach((k, i) => {
      const w = 590, x = 110 + i * (w + 55), own = k.name, which = ['Melchor', 'Gaspar', 'Baltasar'].indexOf(own);
      g.textAlign = 'left'; g.font = '700 104px ' + FONT; g.fillStyle = COL[own];
      const wide = g.measureText(k.hour).width, left = x + (w - wide - 70) / 2;
      star(g, left + 18, 2424, 32, COL[own], which); g.fillStyle = COL[own]; g.fillText(k.hour, left + 70, 2460);
      g.textAlign = 'center'; g.fillStyle = INK;
      const [s, l] = fitted(g, k.text, (q) => '400 ' + q + 'px ' + FONT, w, 200, 46, 32, 1.32);
      g.font = '400 ' + s + 'px ' + FONT;
      l.forEach((t, n) => g.fillText(t, x + w / 2, 2690 + n * s * 1.32));
      g.font = '700 84px Texturina, ' + FONT; g.fillStyle = COL[own]; g.fillText(k.name, x + w / 2, 2590);
    });
    if (o.zone) { g.textAlign = 'center'; g.font = '400 46px ' + FONT; g.fillStyle = INK; g.fillText('(' + o.zone + ')', W / 2, 2340); }
    g.textAlign = 'center'; g.font = '400 24px ' + FONT; g.fillStyle = '#8b93a0'; g.fillText(T.by + (church ? T.church : '') + (o.casas.map ? T.streets : ''), W / 2, 2925);
    return cv;
  }
  function pdf(jpeg, w, h) {
    const enc = new TextEncoder(), parts = [], at = [];
    let n = 0;
    const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); n += b.length; }, obj = (i, x) => { at[i] = n; put(i + ' 0 obj\n' + x); };
    put('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'); obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /I 5 0 R >> >> /Contents 4 0 R >>\nendobj\n');
    const page = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(4, '<< /Length ' + page.length + ' >>\nstream\n' + page + '\nendstream\nendobj\n');
    obj(5, '<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n'); put(jpeg); put('\nendstream\nendobj\n');
    const x = n;
    put('xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map((i) => String(at[i]).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n');
    const out = new Uint8Array(n);
    let q = 0;
    for (const b of parts) { out.set(b, q); q += b.length; }
    return out;
  }
  const jpeg = (cv) => new Promise((ok, no) => { cv.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/jpeg', 0.9); });
  const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036F]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  async function keep(cv, o) {
    const b = await jpeg(cv), file = T.file + '-' + plain(o.name) + '.pdf', out = new root.File([pdf(new Uint8Array(await b.arrayBuffer()), cv.width, cv.height)], file, { type: 'application/pdf' }), nav = root.navigator;
    if (nav.canShare && nav.canShare({ files: [out] }) && nav.maxTouchPoints > 0) { try { await nav.share({ files: [out] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = root.document.createElement('a'), u = root.URL.createObjectURL(out);
    a.href = u; a.download = file; root.document.body.append(a); a.click(); a.remove(); setTimeout(() => root.URL.revokeObjectURL(u), 30000);
  }
  async function print(cv) {
    const doc = root.document, u = root.URL.createObjectURL(await jpeg(cv)), box = doc.createElement('div'), im = doc.createElement('img'), css = doc.createElement('style');
    box.className = 'lt-paper'; im.alt = ''; im.src = u; box.append(im);
    css.textContent = '.lt-paper{display:none}@page{size:A4 portrait;margin:0}@media print{html,body{margin:0!important;padding:0!important;height:auto!important;overflow:visible!important;background:#fff!important}body>*:not(.lt-paper){display:none!important}.lt-paper{display:block!important}.lt-paper img{display:block;width:100%;height:auto;max-height:100vh;object-fit:contain}}';
    doc.head.append(css); doc.body.append(box);
    await im.decode().catch(() => null);
    root.print();
    setTimeout(() => { box.remove(); css.remove(); root.URL.revokeObjectURL(u); }, 60000);
  }
  const open = (now) => now >= FROM && now < UNTIL;
  const streets = (P) => (P.map || !P.streets ? Promise.resolve(P) : Promise.race([P.streets(), new Promise((ok) => { setTimeout(() => ok(P), 4000); })]).catch(() => P));
  function panel(host, o) {
    if (!open(o.now())) { host.replaceChildren(); return false; }
    const doc = root.document, make = (tag, cls, text) => { const e = doc.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
    const title = make('h2', 'lt-t', T.print(o.name)), about = make('p', 'lt-n', T.about), see = make('div', 'lt-see'), row = make('div', 'lt-row'), a = make('button', 'lt-b', T.go), b = make('button', 'lt-b lt-2', T.keep);
    a.type = b.type = 'button'; row.append(a, b); host.replaceChildren(title, about, see, row);
    const app = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|trill_|Bytedance|TikTok|Snapchat|LinkedInApp|; wv\)/i.test((root.navigator || {}).userAgent || '');
    let ready = null;
    const sheet = () => { if (!ready) ready = streets(o.casas).then(() => draw(o)).catch((e) => { ready = null; throw e; }); return ready; };
    const show = () => {
      const c = doc.createElement('canvas'), g = c.getContext('2d'), k = 910 / BOX.w;
      c.width = 910; c.height = Math.round(BOX.h * k); c.className = 'lt-c';
      g.scale(k, k); g.translate(-BOX.x, -BOX.y);
      dibujo(g, o.casas, o);
      see.replaceChildren(c);
    };
    const run = (f) => () => { a.disabled = b.disabled = true; about.textContent = T.wait; sheet().then((cv) => { show(); return f(cv, o); }).then(() => { about.textContent = T.about; if (o.done) o.done(); }, () => { about.textContent = T.no; }).then(() => { a.disabled = b.disabled = false; }); };
    if (app) { row.remove(); about.textContent = T.app; streets(o.casas).then(show).catch(() => null); }
    a.addEventListener('click', run(print)); b.addEventListener('click', run(keep));
    return true;
  }
  const API = { from: FROM, until: UNTIL, open, T, kings, lived, tracks, slow, porch, place, paper, screen, way, draw, view, panel, pdf, BOX };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Plano = API;
})(typeof window !== 'undefined' ? window : globalThis);
