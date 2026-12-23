{
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const data = window.COMPLAINTS;
  const { read, percent, VERDICTS } = Signals;
  const num = (n) => n.toLocaleString('en-US');
  const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const label = (ym) => `${NAMES[ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
  const PRODUCTS = [['Mobile or digital wallet', 'Mobile wallets'], ['Domestic (US) money transfer', 'US money transfers'], ['International money transfer', 'International transfers'], ['Virtual currency', 'Virtual currency']];
  const LABELS = {
    'Unauthorized transactions or other transaction problem': 'Unauthorized or wrong transactions',
    'Trouble accessing funds in your mobile or digital wallet': 'Cannot get to the money in a wallet',
    'Managing, opening, or closing your mobile wallet account': 'Managing, opening or closing an account',
    'Money was not available when promised': 'Money did not arrive on time',
  };
  const say = (issue) => LABELS[issue] || issue;
  const FLOOR = 50; // fewer than this in the year-earlier window and a percentage misleads
  const months = [...new Set(data.signals.map((r) => r[0]))].reverse();
  const signals = data.signals.map(read);
  const outcome = Object.fromEntries(data.outcomes.map((o) => [`${o[0]}|${o[1]}`, { closed: o[2], money: o[3], other: o[4] }]));
  let product = PRODUCTS[0][0], month = months[0], sort = 'now', issue = 'Trouble accessing funds in your mobile or digital wallet';

  function hero() {
    const r = signals.find((s) => s.month === months[0] && s.product === PRODUCTS[0][0] && s.issue === 'Trouble accessing funds in your mobile or digital wallet');
    const top = Math.max(r.now, r.then);
    const pair = (cls, then, now, text) => `<div class="${cls}"><span class="then" style="height:${(then / top) * 100}%"><b>${num(then)}</b>${+r.month.slice(0, 4) - 1}</span><span class="now" style="height:${(now / top) * 100}%"><b>${num(now)}</b>${r.month.slice(0, 4)}</span></div><p>${text}</p>`;
    $('headline').textContent = r.verdict === 'single'
      ? `Locked wallet complaints rose ${Math.round(r.all * 100)} percent. One company explains nearly all of it.`
      : `Locked wallet complaints changed ${percent(r.all)} in a year. Without one company it is ${percent(r.rest)}.`;
    $('hero').innerHTML = pair('all', r.then, r.now, `Every company: ${percent(r.all)}`) + pair('rest', r.then - r.topThen, r.now - r.topNow, `Without the company that moved most: ${percent(r.rest)}`);
    $('hero').setAttribute('aria-label', `All companies went from ${r.then} to ${r.now}. Without the company that moved most, ${r.then - r.topThen} to ${r.now - r.topNow}.`);
    $('sub').textContent = `Complaints about money stuck in a mobile wallet, for the three months ending ${label(r.month)} and the same months a year earlier. A team that saw only the first pair might treat one company's trouble as a market trend.`;
  }

  function rows() {
    const all = signals.filter((s) => s.month === month && s.product === product);
    const list = all.filter((s) => s.then >= FLOOR);
    const value = { now: (s) => s.now, rest: (s) => s.rest ?? -9, all: (s) => s.all, money: (s) => -(outcome[`${s.product}|${s.issue}`]?.money ?? 9) }[sort];
    list.sort((a, b) => value(b) - value(a));
    if (!list.some((s) => s.issue === issue) && list.length) issue = list[0].issue;
    const max = Math.max(0.1, ...list.flatMap((s) => [Math.abs(s.all), Math.abs(s.rest ?? 0)]));
    const bar = (cls, x) => `<span class="${cls}"><i class="${x < 0 ? 'down' : ''}" style="width:${(Math.abs(x ?? 0) / max) * 100}%"></i><b>${percent(x)}</b></span>`;
    $('rows').innerHTML = list.map((s) => {
      const o = outcome[`${s.product}|${s.issue}`];
      return `<button type="button" class="item" data-i="${esc(s.issue)}" aria-pressed="${s.issue === issue}"><span><strong>${esc(say(s.issue))}</strong><small>${num(s.now)} complaints, ${num(s.then)} a year earlier</small></span><span class="bars">${bar('all', s.all)}${bar('rest', s.rest)}</span><span class="v ${s.verdict}">${VERDICTS[s.verdict][0]}<small>${o && o.closed >= 100 ? `${Math.round(o.money * 100)}% ended with money back` : ''}</small></span></button>`;
    }).join('') || '<p>No problem had enough complaints to compare.</p>';
    const n = all.length - list.length;
    $('hidden').textContent = n ? `${n} smaller ${n === 1 ? 'problem is' : 'problems are'} left out. Each had fewer than ${FLOOR} complaints a year earlier, which is too few for a fair percentage.` : '';
    detail();
  }

  function detail() {
    const s = signals.find((x) => x.month === month && x.product === product && x.issue === issue);
    $('detail').hidden = !s; if (!s) return;
    const o = outcome[`${product}|${issue}`];
    $('dtitle').textContent = say(issue);
    $('dtext').textContent = `${VERDICTS[s.verdict][1]} Complaints named ${num(s.companies)} ${s.companies === 1 ? 'company' : 'companies'} in these three months.`
      + (o && o.closed >= 100 ? ` Of ${num(o.closed)} cases closed in the latest full year, ${Math.round(o.money * 100)} percent ended with money back and ${Math.round(o.other * 100)} percent with another kind of fix.` : '');
    chart();
  }

  function chart() {
    const end = months[0];
    const pts = data.monthly.filter((m) => m[0] === product && m[1] === issue && m[2] <= end).map((m) => [m[2], m[3]]);
    const svg = $('chart'), w = svg.clientWidth, base = 238, topY = 26;
    if (!w || !pts.length) return;
    const all = []; let [y, m] = pts[0][0].split('-').map(Number); const got = new Map(pts);
    for (;;) { const k = `${y}-${String(m).padStart(2, '0')}`; all.push([k, got.get(k) || 0]); if (k >= end) break; if (++m > 12) { m = 1; y++; } }
    const sorted = all.map((p) => p[1]).sort((a, b) => b - a);
    const cap = sorted[0] > sorted[2] * 3 ? sorted[2] * 1.15 : sorted[0]; // one flood month should not flatten the rest
    const step = w / all.length, i0 = all.findIndex((p) => p[0] === month);
    let labels = 0;
    let out = `<line x1="0" x2="${w}" y1="${base}" y2="${base}" stroke="#101010" stroke-width="2"/>`;
    all.forEach(([k, n], i) => {
      const tall = Math.min(1, n / cap) * (base - topY), on = i <= i0 && i > i0 - 3, was = i <= i0 - 12 && i > i0 - 15;
      out += `<rect x="${i * step + 1}" y="${base - tall}" width="${Math.max(1, step - 3)}" height="${tall}" fill="${on ? '#e4002b' : was ? '#767676' : '#d9d9d9'}"><title>${label(k)}: ${num(n)}</title></rect>`;
      if (n > cap) { const right = i > all.length / 2; out += `<text x="${right ? i * step - 4 : (i + 1) * step + 2 + (all[i + 1] && all[i + 1][1] > cap ? step : 0)}" y="${topY + 6 + 18 * labels++}" text-anchor="${right ? 'end' : 'start'}">${label(k).slice(0, 3)} ${k.slice(0, 4)}: ${num(n)}</text>`; }
      if (k.endsWith('-01')) out += `<text x="${i * step + 1}" y="${base + 20}">${k.slice(0, 4)}</text>`;
    });
    svg.innerHTML = out;
    $('cut').textContent = labels ? 'Labeled bars are cut off at the top so the other months stay visible.' : '';
    svg.setAttribute('aria-label', `Monthly complaints about ${say(issue)}, ${label(all[0][0])} to ${label(end)}.`);
  }

  $('product').innerHTML = PRODUCTS.map(([v, t]) => `<option value="${esc(v)}">${t}</option>`).join('');
  $('month').innerHTML = months.map((m) => `<option value="${m}">${label(m)}</option>`).join('');
  $('product').onchange = (e) => { product = e.target.value; rows(); };
  $('month').onchange = (e) => { month = e.target.value; rows(); };
  $('sort').onchange = (e) => { sort = e.target.value; rows(); };
  $('rows').onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; issue = b.dataset.i; document.querySelectorAll('.item').forEach((x) => x.setAttribute('aria-pressed', x === b)); detail(); $('detail').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const [yy, mm, dd] = data.through.split('-');
  $('count').textContent = `${num(data.count)} complaints from September 2023 through ${NAMES[mm - 1]} ${+dd}, ${yy}.`;
  hero(); rows();
  const ro = new ResizeObserver(chart); ro.observe($('chart'));
}
