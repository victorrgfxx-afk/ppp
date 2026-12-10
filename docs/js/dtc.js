// Coduri de eroare: OBD (SAE J2012, coduri generice) si BMW DDE (cod hex intern + octet de stare).

export function obdCode(hex4) {
  const v = parseInt(hex4, 16);
  const sys = 'PCBU'[(v >> 14) & 3];
  const d1 = (v >> 12) & 3;
  return `${sys}${d1}${(v & 0xfff).toString(16).toUpperCase().padStart(3, '0')}`;
}

const CYL = (n, txt) => Object.fromEntries(Array.from({ length: 6 }, (_, i) => [n(i + 1), txt(i + 1)]));

// Selectie de coduri generice (relevante pentru diesel common-rail), definitii SAE J2012.
export const OBD_TEXT = {
  P0001: 'Regulator volum combustibil — circuit întrerupt',
  P0002: 'Regulator volum combustibil — plajă/funcționare',
  P0003: 'Regulator volum combustibil — semnal scăzut',
  P0004: 'Regulator volum combustibil — semnal ridicat',
  P0016: 'Corelație poziție arbore cotit / ax cu came (bancul 1, senzor A)',
  P0045: 'Comandă turbo (supapă/actuator A) — circuit întrerupt',
  P0046: 'Comandă turbo A — plajă/funcționare',
  P0047: 'Comandă turbo A — semnal scăzut',
  P0048: 'Comandă turbo A — semnal ridicat',
  P0069: 'Corelație presiune admisie (MAP) — presiune atmosferică',
  P0087: 'Presiune rail/sistem combustibil prea mică',
  P0088: 'Presiune rail/sistem combustibil prea mare',
  P0089: 'Regulator presiune combustibil 1 — funcționare',
  P0090: 'Regulator presiune combustibil 1 — circuit comandă',
  P0091: 'Regulator presiune combustibil 1 — semnal scăzut',
  P0092: 'Regulator presiune combustibil 1 — semnal ridicat',
  P0093: 'Scurgere mare în sistemul de combustibil',
  P0100: 'Debitmetru aer (MAF) — circuit',
  P0101: 'Debitmetru aer (MAF) — plajă/funcționare',
  P0102: 'Debitmetru aer (MAF) — semnal scăzut',
  P0103: 'Debitmetru aer (MAF) — semnal ridicat',
  P0104: 'Debitmetru aer (MAF) — intermitent',
  P0105: 'Senzor presiune admisie/atmosferică — circuit',
  P0106: 'Senzor presiune admisie/atmosferică — plajă/funcționare',
  P0107: 'Senzor presiune admisie/atmosferică — semnal scăzut',
  P0108: 'Senzor presiune admisie/atmosferică — semnal ridicat',
  P0110: 'Senzor temperatură aer admisie — circuit',
  P0111: 'Senzor temperatură aer admisie — plajă/funcționare',
  P0112: 'Senzor temperatură aer admisie — semnal scăzut',
  P0113: 'Senzor temperatură aer admisie — semnal ridicat',
  P0115: 'Senzor temperatură lichid răcire — circuit',
  P0116: 'Senzor temperatură lichid răcire — plajă/funcționare',
  P0117: 'Senzor temperatură lichid răcire — semnal scăzut',
  P0118: 'Senzor temperatură lichid răcire — semnal ridicat',
  P0128: 'Termostat: temperatura lichidului de răcire sub cea de reglare',
  P0180: 'Senzor temperatură combustibil A — circuit',
  P0181: 'Senzor temperatură combustibil A — plajă/funcționare',
  P0182: 'Senzor temperatură combustibil A — semnal scăzut',
  P0183: 'Senzor temperatură combustibil A — semnal ridicat',
  P0190: 'Senzor presiune rail — circuit',
  P0191: 'Senzor presiune rail — plajă/funcționare',
  P0192: 'Senzor presiune rail — semnal scăzut',
  P0193: 'Senzor presiune rail — semnal ridicat',
  P0195: 'Senzor temperatură ulei motor — circuit',
  P0196: 'Senzor temperatură ulei motor — plajă/funcționare',
  P0197: 'Senzor temperatură ulei motor — semnal scăzut',
  P0198: 'Senzor temperatură ulei motor — semnal ridicat',
  P0200: 'Circuit injectoare',
  ...CYL((i) => `P020${i}`, (i) => `Injector cilindrul ${i} — circuit`),
  P0219: 'Turație motor peste limită',
  P0234: 'Suprapresiune turbo',
  P0235: 'Senzor presiune turbo A — circuit',
  P0236: 'Senzor presiune turbo A — plajă/funcționare',
  P0237: 'Senzor presiune turbo A — semnal scăzut',
  P0238: 'Senzor presiune turbo A — semnal ridicat',
  P0243: 'Electrovalvă wastegate turbo A — circuit',
  P0251: 'Comandă dozare pompă de injecție A',
  P0263: 'Cilindrul 1 — contribuție/echilibru',
  P0266: 'Cilindrul 2 — contribuție/echilibru',
  P0269: 'Cilindrul 3 — contribuție/echilibru',
  P0272: 'Cilindrul 4 — contribuție/echilibru',
  P0275: 'Cilindrul 5 — contribuție/echilibru',
  P0278: 'Cilindrul 6 — contribuție/echilibru',
  P0299: 'Presiune turbo prea mică (subpresiune)',
  P0300: 'Rateuri aleatorii / pe mai mulți cilindri',
  ...CYL((i) => `P030${i}`, (i) => `Rateuri cilindrul ${i}`),
  P0335: 'Senzor poziție arbore cotit A — circuit',
  P0336: 'Senzor poziție arbore cotit A — plajă/funcționare',
  P0340: 'Senzor poziție ax cu came — circuit',
  P0341: 'Senzor poziție ax cu came — plajă/funcționare',
  P0380: 'Bujii incandescente — circuit A',
  P0381: 'Martor bujii incandescente — circuit',
  P0382: 'Bujii incandescente — circuit B',
  P0400: 'Recirculare gaze (EGR) — debit',
  P0401: 'Debit EGR insuficient',
  P0402: 'Debit EGR excesiv',
  P0403: 'EGR — circuit comandă',
  P0404: 'EGR — circuit comandă, plajă/funcționare',
  P0405: 'Senzor EGR A — semnal scăzut',
  P0406: 'Senzor EGR A — semnal ridicat',
  P0409: 'Senzor EGR A — circuit',
  P0470: 'Senzor presiune gaze evacuare — circuit',
  P0471: 'Senzor presiune gaze evacuare — plajă/funcționare',
  P0480: 'Ventilator răcire 1 — circuit comandă',
  P0487: 'Clapetă EGR — circuit comandă poziție',
  P0488: 'Clapetă EGR — plajă/funcționare',
  P0500: 'Senzor viteză vehicul',
  P0501: 'Senzor viteză vehicul — plajă/funcționare',
  P0504: 'Contact frână A/B — corelație',
  P0520: 'Senzor/contact presiune ulei — circuit',
  P0560: 'Tensiune sistem',
  P0562: 'Tensiune sistem scăzută',
  P0563: 'Tensiune sistem ridicată',
  P0571: 'Contact frână A — circuit',
  P0600: 'Legătură de comunicație serială',
  P0601: 'Calculator — eroare sumă de control memorie',
  P0602: 'Calculator — eroare de programare',
  P0603: 'Calculator — eroare memorie KAM',
  P0604: 'Calculator — eroare RAM',
  P0605: 'Calculator — eroare ROM',
  P0606: 'Calculator — procesor',
  P0641: 'Tensiune de referință senzori A — circuit',
  P0651: 'Tensiune de referință senzori B — circuit',
  P0670: 'Modul bujii incandescente — circuit comandă',
  ...CYL((i) => `P067${i}`, (i) => `Bujie incandescentă cilindrul ${i} — circuit`),
  P0683: 'Comunicație modul bujii incandescente — calculator motor',
  P0700: 'Sistem control transmisie (cerere aprindere martor)',
  P2002: 'Filtru de particule (DPF) — eficiență sub prag',
  P2120: 'Senzor poziție pedală/clapetă D — circuit',
  P2122: 'Senzor poziție pedală/clapetă D — semnal scăzut',
  P2123: 'Senzor poziție pedală/clapetă D — semnal ridicat',
  P2125: 'Senzor poziție pedală/clapetă E — circuit',
  P2127: 'Senzor poziție pedală/clapetă E — semnal scăzut',
  P2128: 'Senzor poziție pedală/clapetă E — semnal ridicat',
  P2138: 'Senzori poziție pedală D/E — corelație tensiuni',
  P2146: 'Alimentare grup injectoare A — circuit',
  P2149: 'Alimentare grup injectoare B — circuit',
  P2263: 'Sistem turbo — performanță',
  P2264: 'Senzor apă în motorină — circuit',
  P2413: 'Sistem EGR — performanță',
  P2452: 'Senzor presiune DPF A — circuit',
  P2453: 'Senzor presiune DPF A — plajă/funcționare',
  P2454: 'Senzor presiune DPF A — semnal scăzut',
  P2455: 'Senzor presiune DPF A — semnal ridicat',
  P2463: 'DPF — acumulare funingine',
  U0001: 'Magistrala CAN de mare viteză',
  U0073: 'Magistrala de comunicație A oprită',
  U0100: 'Comunicație pierdută cu calculatorul motor',
  U0101: 'Comunicație pierdută cu calculatorul transmisiei',
  U0121: 'Comunicație pierdută cu ABS',
  U0155: 'Comunicație pierdută cu bordul',
};

export function obdText(code) {
  if (OBD_TEXT[code]) return { text: OBD_TEXT[code], exact: true };
  const sys = code[0];
  const d1 = code[1];
  const d2 = code[2];
  if (sys === 'P') {
    if (d1 === '1' || d1 === '3') return { text: 'Cod specific producătorului (motor/transmisie)', exact: false };
    const area = {
      0: 'Măsurare combustibil și aer / control auxiliar emisii',
      1: 'Măsurare combustibil și aer',
      2: 'Măsurare combustibil și aer (circuit injectoare)',
      3: 'Sistem de aprindere / rateuri',
      4: 'Control auxiliar emisii',
      5: 'Viteză, ralanti, intrări auxiliare',
      6: 'Calculator și ieșiri auxiliare',
      7: 'Transmisie',
      8: 'Transmisie',
      9: 'Transmisie',
      A: 'Propulsie hibridă',
    }[d2];
    return { text: area ? `${area} (cod generic)` : 'Cod generic grup motopropulsor', exact: false };
  }
  if (sys === 'U') return { text: d1 === '0' ? 'Rețea de comunicație (cod generic)' : 'Rețea de comunicație (cod producător)', exact: false };
  if (sys === 'C') return { text: 'Șasiu', exact: false };
  if (sys === 'B') return { text: 'Caroserie', exact: false };
  return { text: '', exact: false };
}

// Octetul de stare BMW/KWP2000 (statusOfDTC, ISO 14230-3) — interpretare orientativa.
export function bmwStatus(s) {
  const storage = (s >> 5) & 3;
  return {
    present: storage === 3,
    text: ['fără defect în acest moment', 'memorată (nu e prezentă acum)', 'intermitentă (în maturare)', 'prezentă acum'][storage],
    mil: !!(s & 0x80),
    hex: s.toString(16).toUpperCase().padStart(2, '0'),
  };
}

export function searchUrl(q) {
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}

// Raspunsurile negative (NRC) ISO 14230-3 frecvente.
export const NRC = {
  10: 'cerere respinsă (general)',
  11: 'serviciu nesuportat',
  12: 'subfuncție nesuportată / format invalid',
  13: 'lungime mesaj invalidă',
  21: 'ECU ocupat — reîncearcă',
  22: 'condiții nepotrivite (ex. motorul pornit)',
  23: 'rutină neterminată',
  31: 'valoare în afara intervalului',
  33: 'acces securizat necesar',
  78: 'răspuns întârziat (în lucru)',
  79: 'cod de eroare incorect',
  80: 'serviciu nesuportat în sesiunea curentă',
};

export function nrcText(hex) {
  const k = String(hex).toUpperCase().replace(/^0+(?=.)/, '');
  return NRC[k] || NRC[hex] || `cod NRC 0x${hex}`;
}
