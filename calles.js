(function (root) {
  'use strict';
  const HERE = '01059 02003 03014 04013 05019 06015 07040 08019 09059 10037 11012 11034 12040 13034 14021 15030 16078 17032 17079 18087 19130 20069 21041 22125 23018 23050 24089 25120 26089 27028 27030 28079 29067 30030 31201 32054 33044 34120 35016 35025 36038 37274 38038 39075 40194 41091 42173 43148 44216 45168 46250 47186 48020 49275 50297 51001 52001'.split(' ');
  const shut = L => { const o = []; let a = 0, b = 0; for (let i = 0; i < L.length; i += 2) { const x = Math.round(L[i] * 4), y = Math.round(L[i + 1] * 4); if (i && x === a && y === b) { continue; } o.push(x - a, y - b); a = x; b = y; } return o; };
  const back = L => { const o = new Array(L.length); let a = 0, b = 0; for (let i = 0; i < L.length; i += 2) { a += L[i]; b += L[i + 1]; o[i] = a / 4; o[i + 1] = b / 4; } return o; };
  function pack(M) { return { streets: M.streets.map(s => [s.w, shut(s.pts)]), water: M.water.map(shut), land: M.land && M.land.map(shut), lines: M.lines.map(shut), tiles: M.tiles.map(t => t.map(v => Math.round(v * 10) / 10)), box: M.box }; }
  function open(j) { return { streets: j.streets.map(([w, p]) => ({ name: '', w, pts: back(p) })), doors: [], water: j.water.map(back), land: j.land && j.land.map(back), lines: j.lines.map(back), tiles: j.tiles, box: j.box }; }
  const whole = M => new Set(M.tiles.map(t => t[0].toFixed(0))).size * new Set(M.tiles.map(t => t[1].toFixed(0))).size === M.tiles.length;
  function join(NP, base) {
    if (NP.calles) { return; } NP.calles = true; const load = NP.load, store = () => { try { return root.caches.open('reyes-calles').catch(() => null); } catch (e) { return Promise.resolve(null); } };
    NP.load = async id => {
      const P = await load.call(NP, id), ask = P.streets; let once = null; if (/\D/.test(id)) { return P; }
      P.streets = () => once || (once = (async () => {
        const url = new URL(`${base}planos/${id}.json`, root.location.href).href, c = await store(); let r = c && await c.match(url).catch(() => null);
        if (!r && HERE.includes(id)) { r = await fetch(url).catch(() => null); if (r && r.ok && c) { c.put(url, r.clone()).catch(() => { }); } }
        if (r && r.ok) { try { P.map = open(await r.json()); P.tags = null; return P; } catch (e) { P.map = null; } }
        await ask.call(P); if (c && P.map && whole(P.map)) { c.put(url, new Response(JSON.stringify(pack(P.map)), { headers: { 'Content-Type': 'application/json' } })).catch(() => { }); } return P;
      })()); return P;
    };
  }
  const API = { HERE, pack, open, whole, join }; root.Calles = API; if (typeof module !== 'undefined') { module.exports = API; }
})(typeof window === 'undefined' ? globalThis : window);
