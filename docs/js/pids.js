// OBD-II mod 01 (SAE J1979 / ISO 15031-5): formule standard. d = octetii de date (A, B, ...).
const u16 = (d, i = 0) => d[i] * 256 + d[i + 1];

// n = numarul minim de octeti de date
export const PIDS = {
  0x01: { n: 4, name: 'Stare MIL / număr coduri', unit: '', dec: 0, f: (d) => d[0] & 0x7f },
  0x04: { n: 1, name: 'Sarcină calculată', unit: '%', dec: 0, f: (d) => (d[0] * 100) / 255 },
  0x05: { n: 1, name: 'Temperatură lichid răcire', unit: '°C', dec: 0, f: (d) => d[0] - 40 },
  0x0b: { n: 1, name: 'Presiune galerie admisie (MAP)', unit: 'kPa', dec: 0, f: (d) => d[0] },
  0x0c: { n: 2, name: 'Turație motor', unit: 'rot/min', dec: 0, f: (d) => u16(d) / 4 },
  0x0d: { n: 1, name: 'Viteză vehicul', unit: 'km/h', dec: 0, f: (d) => d[0] },
  0x0f: { n: 1, name: 'Temperatură aer admisie', unit: '°C', dec: 0, f: (d) => d[0] - 40 },
  0x10: { n: 2, name: 'Debit masic aer (MAF)', unit: 'g/s', dec: 2, f: (d) => u16(d) / 100 },
  0x11: { n: 1, name: 'Poziție clapetă admisie', unit: '%', dec: 1, f: (d) => (d[0] * 100) / 255 },
  0x1c: { n: 1, name: 'Standard OBD', unit: '', dec: 0, f: (d) => d[0] },
  0x1f: { n: 2, name: 'Timp de la pornire', unit: 's', dec: 0, f: (d) => u16(d) },
  0x21: { n: 2, name: 'Distanță cu MIL aprins', unit: 'km', dec: 0, f: (d) => u16(d) },
  0x23: { n: 2, name: 'Presiune rail (relativă)', unit: 'kPa', dec: 0, f: (d) => u16(d) * 10 },
  0x2c: { n: 1, name: 'EGR comandat', unit: '%', dec: 0, f: (d) => (d[0] * 100) / 255 },
  0x2d: { n: 1, name: 'Eroare EGR', unit: '%', dec: 0, f: (d) => (d[0] * 100) / 128 - 100 },
  0x30: { n: 1, name: 'Încălziri de la ștergerea codurilor', unit: '', dec: 0, f: (d) => d[0] },
  0x31: { n: 2, name: 'Distanță de la ștergerea codurilor', unit: 'km', dec: 0, f: (d) => u16(d) },
  0x33: { n: 1, name: 'Presiune atmosferică', unit: 'kPa', dec: 0, f: (d) => d[0] },
  0x42: { n: 2, name: 'Tensiune modul de control', unit: 'V', dec: 2, f: (d) => u16(d) / 1000 },
  0x43: { n: 2, name: 'Sarcină absolută', unit: '%', dec: 0, f: (d) => (u16(d) * 100) / 255 },
  0x46: { n: 1, name: 'Temperatură exterioară', unit: '°C', dec: 0, f: (d) => d[0] - 40 },
  0x49: { n: 1, name: 'Pedală accelerație (senzor D)', unit: '%', dec: 1, f: (d) => (d[0] * 100) / 255 },
  0x4a: { n: 1, name: 'Pedală accelerație (senzor E)', unit: '%', dec: 1, f: (d) => (d[0] * 100) / 255 },
  0x51: { n: 1, name: 'Tip combustibil', unit: '', dec: 0, f: (d) => d[0] },
  0x5c: { n: 1, name: 'Temperatură ulei motor', unit: '°C', dec: 0, f: (d) => d[0] - 40 },
  0x5d: { n: 2, name: 'Avans injecție', unit: '°', dec: 1, f: (d) => u16(d) / 128 - 210 },
  0x5e: { n: 2, name: 'Consum instantaneu', unit: 'L/h', dec: 1, f: (d) => u16(d) / 20 },
  0x61: { n: 1, name: 'Cuplu cerut de șofer', unit: '%', dec: 0, f: (d) => d[0] - 125 },
  0x62: { n: 1, name: 'Cuplu actual', unit: '%', dec: 0, f: (d) => d[0] - 125 },
  0x63: { n: 2, name: 'Cuplu de referință', unit: 'Nm', dec: 0, f: (d) => u16(d) },
  // PID-uri cu mai multi senzori (octetul A spune care exista)
  0x66: { n: 5, name: 'Debitmetru (senzor A)', unit: 'g/s', dec: 2, f: (d) => (d[0] & 1 ? u16(d, 1) / 32 : NaN) },
  0x70: { n: 9, name: 'Presiune turbo actuală (senzor A)', unit: 'kPa', dec: 0, f: (d) => (d[0] & 2 ? u16(d, 3) * 0.03125 : NaN) },
  0x87: { n: 5, name: 'Presiune galerie admisie (senzor A)', unit: 'kPa', dec: 1, f: (d) => (d[0] & 1 ? u16(d, 1) / 32 : NaN) },
};

// Valoarea "comandata" din PID 70 (turbo specificat), daca ECU o raporteaza.
export function boostCommanded70(d) {
  return d.length >= 9 && d[0] & 1 ? u16(d, 1) * 0.03125 : null;
}

export const pidHex = (p) => p.toString(16).toUpperCase().padStart(2, '0');

export function decodePid(pid, bytes) {
  const def = PIDS[pid];
  if (!def || bytes.length < def.n) return null;
  const v = def.f(bytes);
  return Number.isFinite(v) ? v : null;
}

// Bitmap-ul de PID-uri suportate (01 00/20/40/...) -> Set de PID-uri.
export function supportedFromHex(hex) {
  const s = new Set();
  if (!hex) return s;
  for (let i = 0; i < hex.length / 2; i++) {
    const byte = parseInt(hex.substr(i * 2, 2), 16);
    for (let b = 0; b < 8; b++) if (byte & (0x80 >> b)) s.add(i * 8 + b + 1);
  }
  return s;
}
