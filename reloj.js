/* What time it is, whatever the phone says: the hour that this page's own server gives in each answer.
     Reloj.now()             milliseconds, as Date.now() would give them on a phone that is right
     Reloj.ready             Promise -> true when the server has answered; without a connection the phone's own hour stays
     Reloj.hour(file, i, k)  '22:17' where that place is; the seconds are cut, never rounded. k = 'Melchor' | 'Gaspar' | 'Baltasar'
     Reloj.since(file)       seconds since file.from, to compare with file.at[k][i] */
(function (root) {
  'use strict';
  const NAMES = ['Melchor', 'Gaspar', 'Baltasar'], AGAIN = 10 * 60000;
  let off = 0, best = Infinity;
  // the hour of an answer is a whole second, given somewhere between the question and the answer: the quickest answer is the one that counts
  function heard(date, sent, got) {
    const t = Date.parse(date || '');
    if (!Number.isFinite(t) || got < sent || got - sent > 8000 || got - sent > best * 2) return false;
    best = Math.min(best, got - sent);
    off = t + 500 - (sent + got) / 2;
    return true;
  }
  function ask() {
    const sent = Date.now();
    return root.fetch('./', { method: 'HEAD', cache: 'no-store' }).then((r) => heard(r.headers.get('date'), sent, Date.now()), () => false);
  }
  const pad = (n) => String(n).padStart(2, '0');
  function hour(f, i, k) {
    const m = Math.floor((Date.parse(f.from) / 1000 + f.at[k][i]) / 60) + f.tz[i];
    return pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
  }
  const now = () => Date.now() + off;
  const Reloj = { NAMES, now, hour, heard, since: (f) => (now() - Date.parse(f.from)) / 1000, ready: Promise.resolve(false) };
  if (typeof module !== 'undefined' && module.exports) module.exports = Reloj;
  if (!root.document) return;
  root.Reloj = Reloj;
  Reloj.ready = ask();
  setInterval(ask, AGAIN);
  root.document.addEventListener('visibilitychange', () => { if (!root.document.hidden) { best = Infinity; ask(); } });   // a phone that was asleep, or whose hour was changed
})(typeof window !== 'undefined' ? window : globalThis);
