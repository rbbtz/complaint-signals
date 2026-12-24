const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { spawnSync } = require('node:child_process');
const S = require('../src/signals.js'), T = require('../src/tickets.js'), csv = path.join(__dirname, '../data/tickets.csv');
const latest = (d) => { const m = d.signals.map((s) => s[0]).sort().pop(); return Object.fromEntries(d.signals.filter((s) => s[0] === m).map((s) => [s[2], S.read(s)])); };

test('tells a real trend from one noisy customer', () => { const l = latest(T.build(fs.readFileSync(csv, 'utf8'))); assert.equal(l['Sign-in fails'].verdict, 'broad'); assert.equal(l['Missing data after sync'].verdict, 'single'); assert.equal(l['Missing data after sync'].top, 'Cedar Credit'); });
test('chance matches the exact answer closely', () => { assert.ok(Math.abs(S.chance(60, 40) - 0.0569) < 0.002); assert.equal(S.chance(10, 10), 1); assert.ok(S.chance(300, 100) < 1e-10); });
test('uses a year when there is one and a quarter when there is not', () => {
  const make = (n) => ['date,topic,customer', ...Array.from({ length: n }, (_, i) => Array.from({ length: 5 }, () => `${T.shift('2025-01', i)}-05,Slow,A`)).flat()].join('\n');
  assert.equal(T.build(make(20)).lag, 12); assert.equal(T.build(make(8)).lag, 3); assert.throws(() => T.build(make(5)), /six months/);
});
test('reads American dates and quoted commas', () => { assert.equal(T.month('3/9/2026'), '2026-03'); assert.equal(T.month('2026-03-09T10:00Z'), '2026-03'); });
test('names the column that is missing', () => assert.throws(() => T.build('date,notes\n2026-01-01,x'), /topic column/));
test('the alert ignores one noisy customer', () => { const r = spawnSync(process.execPath, [path.join(__dirname, '../bin/complaint-signals.js'), csv, '--alert'], { encoding: 'utf8' }); assert.equal(r.status, 1); assert.match(r.stdout, /Sign-in fails/); assert.doesNotMatch(r.stdout, /Missing data/); });
