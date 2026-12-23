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

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lifted = false, amount = 0, frame = 0; // amount: 0 shows every company, 1 leaves the biggest mover out
  const current = () => signals.find((x) => x.month === month && x.product === product && x.issue === issue);

  function headline(s) {
    const a = Math.round(s.all * 100), r = Math.round((s.rest ?? 0) * 100), name = say(s.issue);
    const moved = a === 0 ? 'did not change in a year' : `${a > 0 ? 'rose' : 'fell'} ${Math.abs(a)} percent in a year`;
    const flat = r === 0 ? 'did not change' : `${r > 0 ? 'rose' : 'fell'} ${Math.abs(r)} percent`;
    if (lifted) return `Without one company, “${name}” complaints ${flat}.`;
    return `“${name}” complaints ${moved}. ${{ single: 'One company explains nearly all of it.', mixed: 'One company explains more than half of it.', broad: 'It holds up without the biggest mover.', steady: 'That is steady.', falling: r > a / 2 ? 'One company explains more than half of the drop.' : 'The drop holds up without the biggest mover.', unclear: '' }[s.verdict]}`;
  }

  // The picture: a wedge from last year to this year, once in each ink.
  function wedge() {
    const s = current(), svg = $('wedge'), w = svg.clientWidth, h = svg.clientHeight; if (!w || !s) return;
    const rest = s.rest ?? 0, top = Math.max(0.05, s.all, rest), low = Math.min(0, s.all, rest);
    const side = Math.min(190, w * 0.36), x0 = 0, x1 = w - side, padT = 46, padB = 74;
    const y = (v) => padT + ((top - v) / (top - low)) * (h - padT - padB), base = y(0);
    const tri = (v, cls) => `<path class="${cls}" d="M${x0} ${base}L${x1} ${y(v)}V${base}Z"/>`;
    const shown = s.all + (rest - s.all) * amount;
    let yA = y(shown), yR = y(rest); // keep the two labels apart
    const gap = 78, faded = amount > 0.5;
    if (!faded && Math.abs(yA - yR) < gap) { const mid = (yA + yR) / 2, up = s.all >= rest ? 1 : -1; yA = mid - (up * gap) / 2; yR = mid + (up * gap) / 2; }
    const lo = Math.min(yA, yR), hi = Math.max(yA, yR), shift = lo < 44 ? 44 - lo : hi > h - 34 ? h - 34 - hi : 0; yA += shift; yR += shift;
    const tag = (v, yy, a, b, colour) => `<text class="big" x="${x1 + 16}" y="${yy}" style="fill:${colour}">${percent(v)}</text><text x="${x1 + 16}" y="${yy + 20}">${a}</text><text x="${x1 + 16}" y="${yy + 38}" style="fill:#56537a">${b}</text>`;
    svg.innerHTML = tri(shown, 'pinkink') + tri(rest, 'blueink')
      + `<line x1="0" x2="${x1}" y1="${base}" y2="${base}" stroke="#16104a" stroke-width="2"/>`
      + `<text x="0" y="${base + (low < 0 && top <= 0.05 ? -12 : 24)}">${num(s.then)} a year earlier</text>`
      + (faded ? '' : tag(s.all, yA, 'All companies', `${num(s.now)} complaints`, '#c8006c'))
      + tag(rest, yR, 'Without one', `${num(s.now - s.topNow)} complaints`, faded ? '#16104a' : '#00719c');
    svg.setAttribute('aria-label', `All companies went from ${num(s.then)} to ${num(s.now)}, ${percent(s.all)}. Without the company that moved most, ${num(s.then - s.topThen)} to ${num(s.now - s.topNow)}, ${percent(rest)}.`);
  }
  function setLift(on, quick) {
    lifted = on; cancelAnimationFrame(frame);
    $('lift').setAttribute('aria-pressed', on); $('lift').textContent = on ? 'Put the company back' : 'Take out the one company';
    const s = current(); if (s) $('headline').textContent = headline(s);
    const to = on ? 1 : 0, from = amount, t0 = performance.now();
    if (quick || still) { amount = to; wedge(); return; }
    const tick = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / 650)), k = 1 - (1 - p) ** 3; amount = from + (to - from) * k; wedge(); if (p < 1) frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
  }

  function rows() {
    const all = signals.filter((s) => s.month === month && s.product === product);
    const list = all.filter((s) => s.then >= FLOOR);
    const value = { now: (s) => s.now, rest: (s) => s.rest ?? -9, all: (s) => s.all, money: (s) => -(outcome[`${s.product}|${s.issue}`]?.money ?? 9) }[sort];
    list.sort((a, b) => value(b) - value(a));
    if (!list.some((s) => s.issue === issue) && list.length) issue = list[0].issue;
    const vals = list.flatMap((s) => [s.all, s.rest ?? 0]), hi = Math.max(0.1, ...vals), lo = Math.min(0, ...vals);
    const y = (v) => 2 + ((hi - v) / (hi - lo)) * 46;
    const mini = (s) => `<svg viewBox="0 0 74 50" aria-hidden="true"><path class="pinkink" d="M0 ${y(0)}L74 ${y(s.all)}V${y(0)}Z"/><path class="blueink" d="M0 ${y(0)}L74 ${y(s.rest ?? 0)}V${y(0)}Z"/><path d="M0 ${y(0)}H74" stroke="#16104a"/></svg>`;
    $('rows').innerHTML = list.map((s) => {
      const o = outcome[`${s.product}|${s.issue}`];
      return `<button type="button" class="item" data-i="${esc(s.issue)}" aria-pressed="${s.issue === issue}">${mini(s)}<span><strong>${esc(say(s.issue))}</strong><small>${VERDICTS[s.verdict][0]}. ${percent(s.rest)} without one.${o && o.closed >= 100 ? ` ${Math.round(o.money * 100)}% got money back.` : ''}</small></span><b>${percent(s.all)}</b></button>`;
    }).join('') || '<p>No problem had enough complaints to compare.</p>';
    const n = all.length - list.length;
    $('hidden').textContent = n ? `${n} smaller ${n === 1 ? 'problem is' : 'problems are'} left out. Each had fewer than ${FLOOR} complaints a year earlier, which is too few for a fair percentage.` : '';
    detail();
  }

  function detail() {
    const s = current();
    document.querySelector('.plate').hidden = document.querySelector('.months').hidden = !s; if (!s) { $('headline').textContent = 'Too few complaints to compare.'; return; }
    const o = outcome[`${product}|${issue}`];
    $('dtitle').textContent = `${say(issue)}, month by month`;
    $('dtext').textContent = `Three months ending ${label(month)}, against the same months a year earlier. Complaints named ${num(s.companies)} ${s.companies === 1 ? 'company' : 'companies'}.`
      + (o && o.closed >= 100 ? ` Of ${num(o.closed)} cases closed in the latest full year, ${Math.round(o.money * 100)} percent ended with money back and ${Math.round(o.other * 100)} percent with another kind of fix.` : '');
    setLift(false, true); chart();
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
    let out = `<line x1="0" x2="${w}" y1="${base}" y2="${base}" stroke="#16104a" stroke-width="2"/>`;
    all.forEach(([k, n], i) => {
      const tall = Math.min(1, n / cap) * (base - topY), on = i <= i0 && i > i0 - 3, was = i <= i0 - 12 && i > i0 - 15;
      out += `<rect x="${i * step + 1}" y="${base - tall}" width="${Math.max(1, step - 3)}" height="${tall}" fill="${on ? '#16104a' : was ? '#8c8aa8' : '#cfd1da'}"><title>${label(k)}: ${num(n)}</title></rect>`;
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
  $('rows').onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; issue = b.dataset.i; document.querySelectorAll('.item').forEach((x) => x.setAttribute('aria-pressed', x === b)); detail(); if (innerWidth <= 860) scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); };
  const [yy, mm, dd] = data.through.split('-');
  $('count').textContent = `${num(data.count)} federal complaints, September 2023 to ${NAMES[mm - 1]} ${+dd}, ${yy}.`;
  $('lift').onclick = () => setLift(!lifted);
  rows();
  new ResizeObserver(() => { chart(); wedge(); }).observe($('chart'));
}
