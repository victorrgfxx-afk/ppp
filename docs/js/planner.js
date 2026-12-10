// Ce cerem de la ECU la fiecare ciclu. Blocul BMW (un singur raspuns pentru zeci de valori) e cel mai
// eficient; PID-urile OBD "rapide" (citite la fiecare ciclu) sunt doar cele fara echivalent BMW
// calibrat - restul se citesc rar (cate unul pe ciclu, fiecare cel mult o data la 2 s).
import { BMW } from './bmw.js';

const SLOW_BASE = [0x05, 0x0f, 0x33, 0x42, 0x46, 0x5c, 0x2c, 0x04, 0x11, 0x1f, 0x5e, 0x5d, 0x62, 0x70, 0x87];

export function planPoll(model, opts = {}) {
  const userIds = (model.settings.userIds || []).map((u) => u.id);
  const B = [...BMW.map((d) => d.id), ...userIds.filter((id) => !BMW.some((d) => d.id === id))];
  const cal = (id) => !!(model.calib && model.calib.get(id));
  const unsupB = (id) => model.bmwUnsup.has(id) || !model.st.bmw;
  const sup = model.ecu.obdsup;
  const okPid = (p) => !model.obdUnsup.has(p) && (!sup || sup.has(p));

  const fast = new Set([0x0c]);
  const slow = new Set();
  const need = (pid, useful) => (useful ? fast : slow).add(pid);

  // referinte pentru calibrare sau inlocuitori OBD cand valoarea BMW lipseste
  need(0x0b, !cal('0091') || unsupB('0091'));
  need(0x10, !cal('0080') || !cal('0081') || unsupB('0080') || unsupB('0081'));
  need(0x23, !cal('00DF') || unsupB('00DF'));
  need(0x0d, !cal('00E5') || unsupB('00E5'));
  const pedalBmw = !unsupB('0086') && model.calib && model.calib.rng['0086'] && model.calib.rng['0086'].confirmed;
  need(0x49, !pedalBmw);
  for (const p of SLOW_BASE) if (!fast.has(p)) slow.add(p);
  if (opts.extraFast) for (const p of opts.extraFast) fast.add(p);

  const O = [...fast].filter(okPid);
  const o = [...slow].filter((p) => !fast.has(p) && okPid(p));
  const hex = (p) => p.toString(16).toUpperCase().padStart(2, '0');
  let spec = `POLL B=${B.join(',')} O=${O.map(hex).join(',')}`;
  if (o.length) spec += ` o=${o.map(hex).join(',')}`;
  if (opts.adc) spec += ' A=1';
  return { spec, B, O, o };
}
