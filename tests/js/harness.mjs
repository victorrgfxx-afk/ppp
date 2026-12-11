// Ruleaza aplicatia "fara browser": nucleul firmware-ului (WebAssembly, cu simulatorul DDE) +
// modelul + calibrarea + planificatorul, exact ca in pagina, pe un ceas virtual (rapid si determinist).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Calibrator } from '../../docs/js/calib.js';
import { loadDemoCore } from '../../docs/js/demo-core.js';
import { Model } from '../../docs/js/model.js';
import { planPoll } from '../../docs/js/planner.js';
import { DEFAULTS } from '../../docs/js/store.js';

const WASM = fileURLToPath(new URL('../../docs/wasm/patrol_dde.wasm', import.meta.url));

export async function startDemo({ settings = {}, calibState = null } = {}) {
  let t = 1000;
  const core = await loadDemoCore(readFileSync(WASM), { now: () => t });
  const mem = { data: calibState };
  const calib = new Calibrator({ load: () => mem.data, save: (o) => (mem.data = o) });
  const st = { ...structuredClone(DEFAULTS), ...settings };
  const model = new Model({ calib, settings: st, now: () => t });
  const lines = [];
  let lastSpec = '';
  const feed = (ls) => {
    for (const l of ls) {
      lines.push(l);
      model.handle(l);
    }
  };
  const send = (cmd) => {
    model.emit('tx', cmd);
    feed(core.command(cmd));
  };
  const replan = () => {
    const p = planPoll(model, {});
    if (p.spec !== lastSpec) {
      model.slowPids = new Set(p.o);
      lastSpec = p.spec;
      send(p.spec);
    }
  };
  let replanAt = Infinity;
  calib.on('change', () => (replanAt = Math.min(replanAt, t + 2000)));
  model.on('unsup', () => (replanAt = Math.min(replanAt, t + 2000)));

  const run = (ms, onStep) => {
    const end = t + ms;
    while (t < end) {
      feed(core.service());
      if (t >= replanAt && model.st.s === 'polling') {
        replanAt = Infinity;
        replan();
      }
      if (onStep) onStep(t);
      t += Math.max(2, core.ahead());
    }
  };

  send('HELLO');
  send('CONNECT S');
  run(3000);
  replan();
  return {
    core,
    model,
    calib,
    lines,
    send,
    run,
    replan,
    now: () => t,
    get spec() {
      return lastSpec;
    },
    calibState: () => mem.data,
  };
}
