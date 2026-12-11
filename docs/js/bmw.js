// Catalog de valori DDE citite prin serviciul BMW 2C 10 (bloc dinamic de ID-uri).
// ID-urile provin dintr-o captura INPA/EDIABAS pe DDE (M57, E6x). Pe DDE5 (EDC16C31) se verifica
// automat la conectare (descoperire); scalarea bruta nu e publica, deci aplicatia o invata singura
// fata de valorile OBD standard (vezi calib.js) - sau o setezi manual in Calibrare.
//
// ref: referinta OBD pentru calibrarea automata. pids = PID-uri mod 01 (valori decodate standard),
//      calc(v, ctx) = valoarea de referinta in unitatea tinta, tol = variatia maxima admisa intre
//      esantioanele OBD vecine (valoare "stabila"), valid(v, ctx) = filtru suplimentar,
//      q = pasul de cuantizare al referintei in unitatea tinta (ex. 1 kPa = 10 hPa).
// inherit: foloseste calibrarea altui ID (ex. specificat <- actual, acelasi senzor/scala).
// family: daca nu are referinta proprie, preia scala unui membru calibrat al familiei (presupunere).

export const BMW = [
  {
    id: '0091', sym: 'IPLAD', name: 'Presiune turbo — actuală', unit: 'hPa', dec: 0, family: 'pressure',
    ref: { pids: [0x0b], tol: [4], q: 10, calc: ([kpa]) => kpa * 10, valid: ([kpa]) => kpa > 20 && kpa < 254 },
    minSpan: 300,
  },
  { id: '00C6', sym: 'SPLAD', name: 'Presiune turbo — specificată', unit: 'hPa', dec: 0, inherit: '0091' },
  { id: '008B', sym: 'IPUMG', name: 'Presiune atmosferică', unit: 'hPa', dec: 0, family: 'pressure', ref: { pids: [0x33], tol: [1], q: 10, calc: ([k]) => k * 10 }, minSpan: 60 },
  {
    id: '0080', sym: 'ILMKG', name: 'Debit aer (debitmetru)', unit: 'kg/h', dec: 0,
    ref: { pids: [0x10], tol: [2.5], q: 0.036, calc: ([gs]) => gs * 3.6 }, minSpan: 120,
  },
  {
    id: '0081', sym: 'ILMMG', name: 'Masă aer / cursă — actuală', unit: 'mg', dec: 0,
    ref: {
      pids: [0x10, 0x0c], tol: [2.5, 80], q: 1,
      calc: ([gs, rpm], ctx) => (gs * 120000) / (rpm * ctx.cyl),
      valid: ([, rpm]) => rpm > 550,
    },
    minSpan: 150, r2: 0.99,
  },
  { id: '008D', sym: 'SLMMG', name: 'Masă aer / cursă — specificată', unit: 'mg', dec: 0, inherit: '0081' },
  { id: '00DF', sym: 'IPRDR', name: 'Presiune rail — actuală', unit: 'bar', dec: 0, ref: { pids: [0x23], tol: [3000], q: 0.1, calc: ([kpa]) => kpa / 100 }, minSpan: 200 },
  { id: '00E1', sym: 'SPRDR', name: 'Presiune rail — specificată', unit: 'bar', dec: 0, inherit: '00DF' },
  { id: '0095', sym: 'ITKUM', name: 'Temperatură lichid răcire', unit: '°C', dec: 0, family: 'temp', ref: { pids: [0x05], tol: [1.5], q: 1, calc: ([c]) => c }, minSpan: 15 },
  { id: '0005', sym: 'CTSCD_tClntLin', name: 'Temperatură lichid răcire (liniarizată)', unit: '°C', dec: 0, family: 'temp', ref: { pids: [0x05], tol: [1.5], q: 1, calc: ([c]) => c }, minSpan: 15 },
  { id: '00A0', sym: 'ITKRS', name: 'Temperatură motorină', unit: '°C', dec: 0, family: 'temp' },
  { id: '00AE', sym: 'ITLAL', name: 'Temperatură aer admisie (după intercooler)', unit: '°C', dec: 0, family: 'temp', ref: { pids: [0x0f], tol: [1.5], q: 1, calc: ([c]) => c }, minSpan: 12 },
  { id: '15E5', sym: 'ITUMG', name: 'Temperatură exterioară', unit: '°C', dec: 0, family: 'temp', ref: { pids: [0x46], tol: [1.5], q: 1, calc: ([c]) => c }, minSpan: 10 },
  { id: '0093', sym: 'IUBAT', name: 'Tensiune baterie', unit: 'V', dec: 2, ref: { pids: [0x42], tol: [0.15], q: 0.001, calc: ([v]) => v }, minSpan: 0.8 },
  { id: '00E5', sym: 'IVKMH', name: 'Viteză vehicul', unit: 'km/h', dec: 0, ref: { pids: [0x0d], tol: [3], q: 1, calc: ([v]) => v }, minSpan: 25 },
  { id: '0086', sym: 'IFPWG', name: 'Pedală accelerație', unit: '%', dec: 0, pedal: true },
  { id: '00C2', sym: 'ITAVO', name: 'Comandă AGR/EGR (?)', unit: '', dec: 0, ref: { pids: [0x2c], tol: [4], q: 0.4, calc: ([p]) => p }, minSpan: 25, r2: 0.99 },
  { id: '00CA', sym: 'ITAVP1', name: 'Comandă actuator (ITAVP1, ?)', unit: '', dec: 0 },
  { id: '00D8', sym: 'IPDIP', name: 'Presiune diferențială DPF (?)', unit: '', dec: 0 },
  { id: '00D1', sym: 'IDSLRE', name: 'IDSLRE (?)', unit: '', dec: 0 },
  { id: '1952', sym: 'IREAN', name: 'IREAN (?)', unit: '', dec: 0 },
  { id: '009B', sym: 'EGT_st', name: 'Stare senzor temperatură gaze (?)', unit: '', dec: 0 },
  { id: '00DD', sym: 'ISRBF', name: 'ISRBF (?)', unit: '', dec: 0 },
  { id: '00BF', sym: 'ISOED', name: 'ISOED (?)', unit: '', dec: 0 },
  { id: '13EC', sym: 'ISBLS', name: 'Contact lumini frână', unit: '', dec: 0 },
  { id: '1A90', sym: 'IAFZG', name: 'IAFZG (?)', unit: '', dec: 0 },
];

export const BMW_BY_ID = Object.fromEntries(BMW.map((d) => [d.id, d]));

// Familii (pentru scala "derivata"): primul membru calibrat cu referinta proprie da scala.
export const FAMILIES = {
  pressure: ['0091', '008B'],
  temp: ['0095', '0005', '00AE', '15E5'],
};

// Roluri pentru ID-urile adaugate de utilizator (din Scanner).
export const ROLES = {
  none: { name: 'fără rol', family: null, unit: '' },
  oil: { name: 'Temperatură ulei motor', family: 'temp', unit: '°C', metric: 'oil' },
  egt: { name: 'Temperatură gaze evacuare', family: null, unit: '°C', metric: 'egt' },
  dpf: { name: 'Presiune diferențială DPF', family: null, unit: 'mbar', metric: 'dpf' },
  rpm: { name: 'Turație motor', family: null, unit: 'rot/min', metric: 'rpm' },
};

export function defFor(id, userIds = []) {
  const d = BMW_BY_ID[id];
  if (d) return d;
  const u = userIds.find((x) => x.id === id);
  if (!u) return { id, sym: id, name: `ID ${id}`, unit: '', dec: 0 };
  const role = ROLES[u.role] || ROLES.none;
  return { id, sym: id, name: u.name || role.name || `ID ${id}`, unit: role.unit, dec: 0, family: role.family, user: true, role: u.role };
}
