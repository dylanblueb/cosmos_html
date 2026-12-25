// Node 测试：完整跑若干个宇宙（42 纪元），检查物质守恒、无 NaN、关系对称、确定性。
// 用法：node test/harness.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const code = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
const sb = { console }; sb.globalThis = sb; vm.createContext(sb); vm.runInContext(code, sb);
const C = sb.Cosmos, E = C.CONFIG.EPOCH, D = C.CONFIG.LIFE_DAYS;
let ok = true;
const fail = m => { ok = false; console.log('FAIL', m); };
const run = seed => { const p = C.rollConstants(seed), w = C.createWorld(p, seed); for (let i = 0; i < E * D; i++) C.Sim.step(w, p); return w; };
const a = run('universe-1'), b = run('universe-1');
if (a.events.length !== b.events.length || a.env !== b.env) fail('determinism'); else console.log('determinism OK');
for (const seed of ['universe-1', 'universe-2', 'universe-3', 'universe-4', 'universe-5']) {
  const p = C.rollConstants(seed), w = C.createWorld(p, seed);
  const t0 = Date.now();
  for (let d = 0; d < D; d++) {
    for (let i = 0; i < E; i++) C.Sim.step(w, p);
    const s = w.summary;
    if (Math.abs(s.totalMatter - C.CONFIG.TOTAL_MATTER) > 1e-6) fail(seed + ' matter ' + s.totalMatter + ' day ' + (d + 1));
    for (const c of w.civs) {
      if ([c.resources, c.size, c.tech].some(v => !Number.isFinite(v))) fail(seed + ' NaN civ ' + c.id);
      for (const id of c.allies) if (!w.civs[id].allies.has(c.id)) fail(seed + ' asym ally');
    }
  }
  const lv = w.events.filter(e => e.kind === 'boom' && /第一个神级/.test(e.text))[0];
  console.log(seed, C.universeTraits(p).join('/'), 'civs', w.civs.length, 'survivors', w.summary.alive, 'events', w.events.length,
    'firstLv8Day', lv ? Math.floor(lv.t / E) + 1 : '-', 'ms', Date.now() - t0);
}
console.log(ok ? 'All checks passed.' : 'Some checks FAILED.');
