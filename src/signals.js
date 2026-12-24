// Growth and verdict logic. No page code.
(function (root) {
  const growth = (now, then) => (then > 0 ? now / then - 1 : null);

  // How often a gap this wide would appear if nothing had changed. With no change, each complaint is
  // equally likely to land in either period, like a coin.
  function chance(a, b) {
    const n = a + b; if (!n) return 1;
    const z = (Math.abs(a - b) - 1) / Math.sqrt(n); if (z <= 0) return 1;
    const t = 1 / (1 + 0.3275911 * (z / Math.SQRT2)), x = z / Math.SQRT2;
    return Math.min(1, ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x));
  }

  // Does the rise survive when the single biggest mover is taken out?
  function read(row) {
    const [month, product, issue, now, then, topNow, topThen, companies, top] = row;
    const all = growth(now, then);
    const rest = growth(now - topNow, then - topThen);
    let verdict;
    if (all === null || rest === null) verdict = 'unclear';
    else if (all <= -0.1) verdict = 'falling';
    else if (all < 0.1) verdict = 'steady';
    else if (rest >= all * 0.5) verdict = 'broad';
    else if (rest <= all * 0.2) verdict = 'single';
    else verdict = 'mixed';
    return { month, product, issue, now, then, topNow, topThen, companies, top, all, rest, verdict, chance: chance(now, then) };
  }

  const VERDICTS = {
    broad: ['Many companies', 'The rise holds up without the company that moved most.'],
    mixed: ['Partly one company', 'More than half of the growth rate goes away without one company.'],
    single: ['Mostly one company', 'Nearly all the growth goes away without one company.'],
    steady: ['Steady', 'Within 10 percent of last year.'],
    falling: ['Falling', 'Down at least 10 percent from last year.'],
    unclear: ['Too few to compare', 'There is no earlier figure to compare with.'],
  };
  const percent = (x) => (x === null ? 'n/a' : `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.round(Math.abs(x) * 100).toLocaleString('en-US')}%`);

  root.Signals = { read, growth, chance, percent, VERDICTS };
  if (typeof module !== 'undefined') module.exports = root.Signals;
})(typeof window !== 'undefined' ? window : globalThis);
