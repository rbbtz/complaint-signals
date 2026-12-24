#!/usr/bin/env node
// Usage: node bin/complaint-signals.js tickets.csv [--alert]
// With --alert it prints only problems that are rising across many customers and are unlikely to be chance, and exits with 1.
const fs = require('node:fs'), { read, percent, VERDICTS } = require('../src/signals.js'), { build } = require('../src/tickets.js');
const [file, flag] = process.argv.slice(2); if (!file) { console.error('Usage: complaint-signals tickets.csv [--alert]'); process.exit(2); }
const d = build(fs.readFileSync(file, 'utf8')), last = d.signals.map((s) => s[0]).sort().pop(), list = d.signals.filter((s) => s[0] === last).map(read).sort((a, b) => b.now - a.now);
const show = flag === '--alert' ? list.filter((s) => s.verdict === 'broad' && s.chance < 0.01) : list;
for (const s of show) console.log(`${s.issue}: ${s.then} to ${s.now} (${percent(s.all)}). ${VERDICTS[s.verdict][0].replace('companies', 'customers').replace('company', 'customer')}.${s.all !== null && s.chance > 0.05 ? ' Could be chance.' : ''}`);
process.exit(flag === '--alert' && show.length ? 1 : 0);
