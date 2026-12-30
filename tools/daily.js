#!/usr/bin/env node
// 今日宇宙：node tools/daily.js [YYYY-MM-DD]
// 与网页完全相同的模拟：算出这一天属于第几号宇宙的第几纪元，推演到该纪元结束，输出 JSON。
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const code = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
const sb = { console, fetch }; sb.globalThis = sb; vm.createContext(sb); vm.runInContext(code, sb);
const C = sb.Cosmos, E = C.CONFIG.EPOCH;
const date = process.argv[2] || C.todayStr();
const cal = C.calendar(date);
const p = C.rollConstants(cal.seed);
(async () => {
const beacons = await C.Beacon.load(cal, cal.day, {});
const w = C.createWorld(p, cal.seed);
w.beacons = beacons;
for (let i = 0; i < cal.day * E; i++) C.Sim.step(w, p);
const s = w.summary;
const today = w.events.filter(e => e.major && e.t >= (cal.day - 1) * E);
let top = null;
for (const c of w.civs) if (c.alive && (!top || c.stars.size > top.stars.size)) top = c;
const LV = ['', '农业时代', '工业时代', '星际时代', '殖民时代', '星系时代', '星团时代', '跨星系时代', '神级文明'];
console.log(JSON.stringify({
  date, universe: cal.universe, epoch: cal.day, epochs: C.CONFIG.LIFE_DAYS, bigBang: cal.bigBang, seed: cal.seed,
  traits: C.universeTraits(p),
  url: 'https://dylanblueb.github.io/cosmos_html/',
  stats: { alive: s.alive, extinct: s.dead, spacefaring: s.spacefaring, alliances: s.alliances, conflicts: s.conflicts,
    starsOwned: s.owned, starsTotal: w.stars.length, civMatterPct: +(s.civRatio * 100).toFixed(1) },
  strongest: top ? { name: top.name, stars: top.stars.size, level: LV[top.level] } : null,
  headline: today.length ? today[today.length - 1].text : '这个纪元很安静',
  majorEvents: today.slice(-8).reverse().map(e => ({ cycle: e.t, text: e.text })),
  majorEventCount: today.length,
  beacon: beacons[cal.day] ? { round: C.Beacon.roundFor(date), randomness: beacons[cal.day] } : null
}, null, 2));
})().catch(e => { console.error('drand:', e.message); process.exit(1); });
