const test = require('node:test');
const assert = require('node:assert/strict');
const { read, percent } = require('../src/signals.js');
global.window = {}; require('../data/complaints.js');
const row = (now, then, topNow, topThen) => read(['2026-11', 'P', 'I', now, then, topNow, topThen, 9]);

test('a rise shared by many companies', () => assert.equal(row(200, 100, 20, 10).verdict, 'broad'));
test('a rise that comes from one company', () => assert.equal(row(200, 100, 110, 12).verdict, 'single'));
test('a rise that is partly one company', () => assert.equal(row(200, 100, 90, 15).verdict, 'mixed'));
test('small moves are steady', () => assert.equal(row(105, 100, 10, 5).verdict, 'steady'));
test('a drop is falling', () => assert.equal(row(80, 100, 1, 15).verdict, 'falling'));
test('nothing to compare with is unclear', () => assert.equal(row(80, 0, 1, 0).verdict, 'unclear'));
test('percentages are signed and rounded', () => { assert.equal(percent(0.517), '+52%'); assert.equal(percent(-0.034), '−3%'); assert.equal(percent(0), '0%'); });
test('three months of the monthly table add up to each signal', () => {
  const m = new Map(window.COMPLAINTS.monthly.map((r) => [r.slice(0, 3).join('|'), r[3]]));
  const back = (ym, k) => { const d = new Date(Date.UTC(+ym.slice(0, 4), ym.slice(5) - 1 - k, 1)); return d.toISOString().slice(0, 7); };
  for (const [month, p, i, now, then] of window.COMPLAINTS.signals) {
    const sum = (k) => [0, 1, 2].reduce((t, x) => t + (m.get(`${p}|${i}|${back(month, k + x)}`) || 0), 0);
    assert.equal(sum(0), now); assert.equal(sum(12), then);
  }
});
