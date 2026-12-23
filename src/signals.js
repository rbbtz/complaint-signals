// Growth and verdict logic. No page code.
(function (root) {
  const growth = (now, then) => (then > 0 ? now / then - 1 : null);

  // Does the rise survive when the single biggest mover is taken out?
  function read(row) {
    const [month, product, issue, now, then, topNow, topThen, companies] = row;
    const all = growth(now, then);
    const rest = growth(now - topNow, then - topThen);
    let verdict;
    if (all === null || rest === null) verdict = 'unclear';
    else if (all <= -0.1) verdict = 'falling';
    else if (all < 0.1) verdict = 'steady';
    else if (rest >= all * 0.5) verdict = 'broad';
    else if (rest <= all * 0.2) verdict = 'single';
    else verdict = 'mixed';
    return { month, product, issue, now, then, topNow, topThen, companies, all, rest, verdict };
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

  root.Signals = { read, growth, percent, VERDICTS };
  if (typeof module !== 'undefined') module.exports = root.Signals;
})(typeof window !== 'undefined' ? window : globalThis);
