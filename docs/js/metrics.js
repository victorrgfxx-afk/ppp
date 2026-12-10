// Marimile afisate in aplicatie si sursele lor, in ordinea preferintei.
// b = valoare BMW (2C 10) calibrata, o = PID OBD mod 01, calc = calculata, adc = intrarea analogica.
// k = factor de conversie din unitatea sursei in unitatea marimii.

export const METRICS = {
  rpm: { name: 'Turație motor', short: 'Turație', unit: 'rot/min', dec: 0, min: 0, max: 5000, group: 'motor', icon: 'gauge', src: [{ o: 0x0c }] },
  pedal: { name: 'Pedală accelerație', short: 'Pedală', unit: '%', dec: 0, min: 0, max: 100, group: 'motor', icon: 'pedal', src: [{ b: '0086', pedal: true, confirmed: true }, { o: 0x49, pedal: true }, { b: '0086', pedal: true }] },
  throttle: { name: 'Clapetă admisie (OBD)', short: 'Clapetă', unit: '%', dec: 0, min: 0, max: 100, group: 'motor', icon: 'gauge', src: [{ o: 0x11 }] },
  load: { name: 'Sarcină calculată', short: 'Sarcină', unit: '%', dec: 0, min: 0, max: 100, group: 'motor', icon: 'load', src: [{ o: 0x04 }] },
  torque: { name: 'Cuplu actual', short: 'Cuplu', unit: '%', dec: 0, min: 0, max: 100, group: 'motor', icon: 'gauge', src: [{ o: 0x62 }] },
  timing: { name: 'Avans injecție', short: 'Avans', unit: '°', dec: 1, min: -20, max: 30, group: 'motor', icon: 'gauge', src: [{ o: 0x5d }] },
  runtime: { name: 'Timp de la pornire', short: 'Timp', unit: 's', dec: 0, min: 0, max: 3600, group: 'motor', icon: 'gauge', src: [{ o: 0x1f }] },

  boostAct: { name: 'Presiune turbo — actuală', short: 'Turbo actual', unit: 'bar', dec: 2, min: 0.8, max: 2.8, group: 'aer', icon: 'turbo', src: [{ b: '0091', k: 0.001 }, { o: 0x70, k: 0.01 }, { o: 0x87, k: 0.01 }, { o: 0x0b, k: 0.01 }] },
  boostSp: { name: 'Presiune turbo — specificată', short: 'Turbo specificat', unit: 'bar', dec: 2, min: 0.8, max: 2.8, group: 'aer', icon: 'turbo', src: [{ b: '00C6', k: 0.001 }, { o: 0x70, cmd: true, k: 0.01 }] },
  maf: { name: 'Debit aer (debitmetru)', short: 'Debitmetru', unit: 'kg/h', dec: 0, min: 0, max: 900, group: 'aer', icon: 'wind', src: [{ b: '0080' }, { o: 0x66, k: 3.6 }, { o: 0x10, k: 3.6 }] },
  airAct: { name: 'Masă aer / cursă — actuală', short: 'Aer actual', unit: 'mg', dec: 0, min: 0, max: 1300, group: 'aer', icon: 'wind', src: [{ b: '0081' }, { calc: 'airFromMaf' }] },
  airSp: { name: 'Masă aer / cursă — specificată', short: 'Aer specificat', unit: 'mg', dec: 0, min: 0, max: 1300, group: 'aer', icon: 'wind', src: [{ b: '008D' }] },
  egr: { name: 'EGR comandat', short: 'EGR', unit: '%', dec: 0, min: 0, max: 100, group: 'aer', icon: 'egr', src: [{ o: 0x2c }] },
  baro: { name: 'Presiune atmosferică', short: 'Atmosferică', unit: 'hPa', dec: 0, min: 700, max: 1100, group: 'aer', icon: 'mountain', src: [{ b: '008B' }, { o: 0x33, k: 10 }] },

  railAct: { name: 'Presiune rail — actuală', short: 'Rail actual', unit: 'bar', dec: 0, min: 0, max: 1700, group: 'comb', icon: 'rail', src: [{ b: '00DF' }, { o: 0x23, k: 0.01 }] },
  railSp: { name: 'Presiune rail — specificată', short: 'Rail specificat', unit: 'bar', dec: 0, min: 0, max: 1700, group: 'comb', icon: 'rail', src: [{ b: '00E1' }] },
  fuelRate: { name: 'Consum instantaneu', short: 'Consum', unit: 'L/h', dec: 1, min: 0, max: 40, group: 'comb', icon: 'drop', src: [{ o: 0x5e }] },

  coolant: { name: 'Temperatură lichid răcire', short: 'Lichid răcire', unit: '°C', dec: 0, min: -20, max: 120, group: 'temp', icon: 'thermo', src: [{ b: '0095' }, { b: '0005' }, { o: 0x05 }] },
  oil: { name: 'Temperatură ulei motor', short: 'Ulei', unit: '°C', dec: 0, min: -20, max: 140, group: 'temp', icon: 'oil', src: [{ o: 0x5c }, { role: 'oil' }, { adc: 'oil' }] },
  fuelT: { name: 'Temperatură motorină', short: 'Motorină', unit: '°C', dec: 0, min: -20, max: 90, group: 'temp', icon: 'drop', src: [{ b: '00A0' }] },
  iat: { name: 'Temperatură aer admisie', short: 'Aer admisie', unit: '°C', dec: 0, min: -20, max: 90, group: 'temp', icon: 'thermo', src: [{ b: '00AE' }, { o: 0x0f }] },
  ambient: { name: 'Temperatură exterioară', short: 'Exterior', unit: '°C', dec: 0, min: -30, max: 50, group: 'temp', icon: 'thermo', src: [{ b: '15E5' }, { o: 0x46 }] },
  egt: { name: 'Temperatură gaze evacuare', short: 'Gaze evacuare', unit: '°C', dec: 0, min: 0, max: 900, group: 'temp', icon: 'thermo', src: [{ role: 'egt' }, { adc: 'egt' }] },

  speed: { name: 'Viteză', short: 'Viteză', unit: 'km/h', dec: 0, min: 0, max: 180, group: 'diverse', icon: 'gauge', src: [{ b: '00E5' }, { o: 0x0d }] },
  batt: { name: 'Tensiune baterie', short: 'Baterie', unit: 'V', dec: 1, min: 10, max: 15.5, group: 'diverse', icon: 'battery', src: [{ b: '0093' }, { o: 0x42 }] },
  dpf: { name: 'Presiune diferențială DPF', short: 'DPF', unit: 'mbar', dec: 0, min: 0, max: 500, group: 'diverse', icon: 'gauge', src: [{ role: 'dpf' }] },
  adc: { name: 'Intrare analogică ESP32', short: 'ADC', unit: 'mV', dec: 0, min: 0, max: 3300, group: 'diverse', icon: 'bolt', src: [{ adcRaw: true }] },
};

export const GROUPS = {
  motor: 'Motor',
  aer: 'Aer și turbo',
  comb: 'Combustibil',
  temp: 'Temperaturi',
  diverse: 'Diverse',
};

export const METRIC_KEYS = Object.keys(METRICS);

// PID-urile si ID-urile BMW de care depinde fiecare marime (pentru actualizari incrementale).
export function sourceIndex() {
  const idx = new Map();
  const add = (k, m) => {
    if (!idx.has(k)) idx.set(k, new Set());
    idx.get(k).add(m);
  };
  for (const [key, m] of Object.entries(METRICS)) {
    for (const s of m.src) {
      if (s.b) add(`b:${s.b}`, key);
      if (s.o !== undefined) add(`o:${s.o}`, key);
      if (s.calc === 'airFromMaf') {
        add('o:16', key);
        add('o:12', key);
      }
      if (s.role) add('role', key);
      if (s.adc || s.adcRaw) add('adc', key);
    }
  }
  return idx;
}

export function srcLabel(s) {
  if (!s) return '';
  if (s.b) return 'BMW';
  if (s.o !== undefined) return 'OBD';
  if (s.role) return 'BMW';
  if (s.adc || s.adcRaw) return 'ADC';
  return 'calc';
}
