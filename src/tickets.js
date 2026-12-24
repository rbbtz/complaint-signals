// Runs the same test on a company's own support tickets. No page code.
(function (root) {
  const Signals = root.Signals || require('./signals.js');
  function csv(text) {
    const rows = [[]]; let cell = '', q = false; const s = text.replace(/^\uFEFF/, ''), sep = s.split('\n')[0].includes('\t') ? '\t' : ',';
    for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += c; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === sep) { rows[rows.length - 1].push(cell.trim()); cell = ''; } else if (c === '\n') { rows[rows.length - 1].push(cell.trim()); cell = ''; rows.push([]); } else if (c !== '\r') cell += c; }
    rows[rows.length - 1].push(cell.trim()); return rows.filter((r) => r.some(Boolean));
  }
  const WANT = { date: /^(date|created|opened|time|submitted|received)|(_at|date| at)$/i, topic: /topic|issue|category|reason|tag|type|subject/i, who: /account|customer|company|client|organi[sz]ation|org\b|merchant|requester|user/i };
  const month = (s) => { const iso = /^(\d{4})-(\d{2})/.exec(s); if (iso) return `${iso[1]}-${iso[2]}`; const us = /^(\d{1,2})\/\d{1,2}\/(\d{4}|\d{2})\b/.exec(s); if (us) return `${us[2].length === 2 ? `20${us[2]}` : us[2]}-${us[1].padStart(2, '0')}`; const t = Date.parse(s); return Number.isNaN(t) ? '' : new Date(t).toISOString().slice(0, 7); };
  const shift = (ym, n) => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };

  // Builds the same table the federal data uses, so the page and the verdicts need no second set of rules.
  function build(text) {
    const [head, ...body] = csv(text), at = {}; if (!head) throw new Error('That file is empty.');
    for (const [k, re] of Object.entries(WANT)) at[k] = head.findIndex((h, i) => re.test(h) && !Object.values(at).includes(i));
    if (at.date < 0 || at.topic < 0 || at.who < 0) throw new Error('The file needs a date column, a topic column and a customer or account column.');
    const list = []; let skipped = 0; for (const r of body) { const m = month(r[at.date] || ''); if (!m || !r[at.topic]) { skipped++; continue; } list.push([m, r[at.topic], r[at.who] || 'Not recorded']); }
    if (list.length < 20) throw new Error('Too few tickets with a date and a topic to compare.');
    const months = [...new Set(list.map((r) => r[0]))].sort(), first = months[0], last = months[months.length - 1];
    // The newest month is usually half full, so it is left out when there is enough without it.
    const full = months.length > 6 ? shift(last, -1) : last;
    const long = shift(full, -14) >= first, lag = long ? 12 : 3; if (!long && shift(full, -5) < first) throw new Error('At least six months of tickets are needed.');
    const by = new Map(); for (const [m, t, w] of list) { if (!by.has(t)) by.set(t, new Map()); const x = by.get(t), k = `${m}\u0000${w}`; x.set(k, (x.get(k) || 0) + 1); }
    const signals = [], monthly = [];
    for (const [topic, cells] of by) {
      const sums = {}; for (const [k, n] of cells) { const m = k.slice(0, 7); sums[m] = (sums[m] || 0) + n; } for (const m of Object.keys(sums).sort()) monthly.push(['own', topic, m, sums[m]]);
      for (let end = full; shift(end, -2 - lag) >= first; end = shift(end, -1)) {
        const now = [0, 1, 2].map((i) => shift(end, -i)), then = now.map((m) => shift(m, -lag)), who = new Map();
        for (const [k, n] of cells) { const m = k.slice(0, 7), w = k.slice(8), i = now.includes(m) ? 0 : then.includes(m) ? 1 : -1; if (i < 0) continue; if (!who.has(w)) who.set(w, [0, 0]); who.get(w)[i] += n; }
        if (!who.size) continue; const all = [...who.values()], a = all.reduce((t, x) => t + x[0], 0), b = all.reduce((t, x) => t + x[1], 0), up = a >= b ? 1 : -1;
        const top = [...who].sort((x, y) => up * (y[1][0] - y[1][1] - (x[1][0] - x[1][1])))[0];
        signals.push([end, 'own', topic, a, b, top[1][0], top[1][1], [...who.values()].filter((x) => x[0]).length, top[0]]);
      }
    }
    return { through: `${full}-28`, count: list.length, skipped, lag, signals, monthly, outcomes: [] };
  }
  root.Tickets = { build, month, shift };
  if (typeof module !== 'undefined') module.exports = root.Tickets;
})(typeof window !== 'undefined' ? window : globalThis);
