#include "Obd.h"

// ======================= BMW DDE (KWP2000) =======================

KErr bmwReadDtc(KLine& k, BmwDtc* out, uint8_t maxN, uint8_t& n, uint8_t& reported) {
  n = 0; reported = 0;
  // readDiagnosticTroubleCodesByStatus: status 0x02, grup 0xFFFF (toate)
  const uint8_t req[] = {0x18, 0x02, 0xFF, 0xFF};
  KFrame f;
  KErr e = k.request(req, sizeof req, f);
  if (e != KErr::Ok) return e;
  if (f.len < 2) return KErr::BadHeader;
  reported = f.data[1];
  const uint16_t avail = (uint16_t)((f.len - 2) / 3);
  for (uint16_t i = 0; i < avail && i < reported && n < maxN; i++) {
    const uint8_t* p = &f.data[2 + i * 3];
    out[n].code   = (uint16_t)((p[0] << 8) | p[1]);
    out[n].status = p[2];
    n++;
  }
  return KErr::Ok;
}

KErr bmwClearDtc(KLine& k) {
  // clearDiagnosticInformation, grup 0xFFFF (BMW); unele ECU-uri cer 0xFF00 (ISO 14230-3)
  const uint8_t reqA[] = {0x14, 0xFF, 0xFF};
  const uint8_t reqB[] = {0x14, 0xFF, 0x00};
  KFrame f;
  KErr e = k.request(reqA, sizeof reqA, f);
  if (e == KErr::Negative && (k.lastNrc() == 0x12 || k.lastNrc() == 0x31))
    e = k.request(reqB, sizeof reqB, f);
  return e;
}

KErr bmwIdent(KLine& k, KFrame& resp) {
  const uint8_t req[] = {0x1A, 0x80};
  return k.request(req, sizeof req, resp);
}

// ======================= OBD (SAE J1979) =======================

static float cPct(const uint8_t* d)    { return d[0] * 100.0f / 255.0f; }
static float cTemp(const uint8_t* d)   { return (float)d[0] - 40.0f; }
static float cByte(const uint8_t* d)   { return (float)d[0]; }
static float cWord(const uint8_t* d)   { return (float)((d[0] << 8) | d[1]); }
static float cRpm(const uint8_t* d)    { return ((d[0] << 8) | d[1]) / 4.0f; }
static float cMaf(const uint8_t* d)    { return ((d[0] << 8) | d[1]) / 100.0f; }
static float cRail(const uint8_t* d)   { return ((d[0] << 8) | d[1]) * 10.0f / 100.0f; } // kPa*10 -> bar
static float cEgrErr(const uint8_t* d) { return d[0] * 100.0f / 128.0f - 100.0f; }
static float cVolt(const uint8_t* d)   { return ((d[0] << 8) | d[1]) / 1000.0f; }
static float cFuel(const uint8_t* d)   { return ((d[0] << 8) | d[1]) / 20.0f; }

const PidDef PID_TABLE[] = {
  {0x0C, 2, "Turatie",               "rpm",  cRpm},
  {0x05, 1, "Temp. lichid racire",   "C",    cTemp},
  {0x0F, 1, "Temp. aer admisie",     "C",    cTemp},
  {0x0B, 1, "Presiune admisie MAP",  "kPa",  cByte},
  {0x33, 1, "Presiune atmosferica",  "kPa",  cByte},
  {0x10, 2, "Debit aer MAF",         "g/s",  cMaf},
  {0x23, 2, "Presiune rampa",        "bar",  cRail},
  {0x04, 1, "Sarcina motor",         "%",    cPct},
  {0x11, 1, "Pozitie clapeta",       "%",    cPct},
  {0x49, 1, "Pedala acceleratie",    "%",    cPct},
  {0x2C, 1, "EGR comandat",          "%",    cPct},
  {0x2D, 1, "Eroare EGR",            "%",    cEgrErr},
  {0x0D, 1, "Viteza",                "km/h", cByte},
  {0x42, 2, "Tensiune modul",        "V",    cVolt},
  {0x46, 1, "Temp. ambientala",      "C",    cTemp},
  {0x5C, 1, "Temp. ulei",            "C",    cTemp},
  {0x5E, 2, "Consum instant",        "L/h",  cFuel},
  {0x1F, 2, "Timp de la pornire",    "s",    cWord},
  {0x21, 2, "Km cu MIL aprins",      "km",   cWord},
  {0x31, 2, "Km de la stergere",     "km",   cWord},
};
const uint8_t PID_COUNT = sizeof(PID_TABLE) / sizeof(PID_TABLE[0]);

const PidDef* pidFind(uint8_t pid) {
  for (uint8_t i = 0; i < PID_COUNT; i++)
    if (PID_TABLE[i].pid == pid) return &PID_TABLE[i];
  return nullptr;
}

// Cerere mod 01 cu verificarea PID-ului din raspuns (pe adresare functionala pot raspunde mai multe ECU)
static KErr mode01(KLine& k, uint8_t pid, KFrame& f) {
  const uint8_t req[] = {0x01, pid};
  KErr e = k.request(req, sizeof req, f);
  for (int i = 0; i < 4 && e == KErr::Ok; i++) {
    if (f.len >= 2 && f.data[0] == 0x41 && f.data[1] == pid) return KErr::Ok;
    e = k.receiveMore(f, 100);
  }
  return (e == KErr::Ok) ? KErr::BadHeader : e;
}

bool obdSupported(const uint8_t bitmap[32], uint8_t pid) {
  return (bitmap[pid >> 3] >> (pid & 7)) & 1;
}

static void setBit(uint8_t bitmap[32], uint8_t pid) { bitmap[pid >> 3] |= (uint8_t)(1u << (pid & 7)); }

KErr obdReadSupport(KLine& k, uint8_t bitmap[32]) {
  for (int i = 0; i < 32; i++) bitmap[i] = 0;
  for (uint16_t base = 0x00; base <= 0xE0; base += 0x20) {
    KFrame f;
    KErr e = mode01(k, (uint8_t)base, f);
    if (e != KErr::Ok) return (base == 0) ? e : KErr::Ok;
    if (f.len < 6) return KErr::BadHeader;
    for (uint8_t i = 0; i < 32; i++)
      if ((f.data[2 + i / 8] >> (7 - (i % 8))) & 1) setBit(bitmap, (uint8_t)(base + 1 + i));
    if (base == 0xE0 || !obdSupported(bitmap, (uint8_t)(base + 0x20))) break;
  }
  return KErr::Ok;
}

KErr obdReadPid(KLine& k, uint8_t pid, uint8_t* raw, uint8_t maxRaw, uint8_t& rawLen) {
  rawLen = 0;
  KFrame f;
  KErr e = mode01(k, pid, f);
  if (e != KErr::Ok) return e;
  for (uint16_t i = 2; i < f.len && rawLen < maxRaw; i++) raw[rawLen++] = f.data[i];
  return KErr::Ok;
}

KErr obdReadValue(KLine& k, const PidDef& d, float& value) {
  uint8_t raw[8], n = 0;
  KErr e = obdReadPid(k, d.pid, raw, sizeof raw, n);
  if (e != KErr::Ok) return e;
  if (n < d.bytes) return KErr::BadHeader;
  value = d.conv(raw);
  return KErr::Ok;
}

KErr obdMilStatus(KLine& k, bool& milOn, uint8_t& dtcCount) {
  uint8_t raw[4], n = 0;
  KErr e = obdReadPid(k, 0x01, raw, sizeof raw, n);
  if (e != KErr::Ok) return e;
  if (n < 1) return KErr::BadHeader;
  milOn = (raw[0] & 0x80) != 0;
  dtcCount = raw[0] & 0x7F;
  return KErr::Ok;
}

static void addDtcs(const KFrame& f, uint16_t* out, uint8_t maxN, uint8_t& n) {
  // K-line (ISO 9141/14230): fara octet de numar, perechi de 2 octeti, umplutura 0x0000
  for (uint16_t i = 1; i + 1 < f.len && n < maxN; i += 2) {
    uint16_t c = (uint16_t)((f.data[i] << 8) | f.data[i + 1]);
    if (c) out[n++] = c;
  }
}

KErr obdReadDtc(KLine& k, uint8_t mode, uint16_t* out, uint8_t maxN, uint8_t& n) {
  n = 0;
  KFrame f;
  KErr e = k.request(&mode, 1, f);
  if (e != KErr::Ok) return e;
  addDtcs(f, out, maxN, n);
  // ECU-ul poate trimite mai multe cadre (3 erori/cadru)
  while (k.receiveMore(f, 100) == KErr::Ok)
    if (f.len >= 1 && f.data[0] == (uint8_t)(mode + 0x40)) addDtcs(f, out, maxN, n);
  return KErr::Ok;
}

KErr obdClearDtc(KLine& k) {
  const uint8_t req = 0x04;
  KFrame f;
  return k.request(&req, 1, f);
}

void dtcToStr(uint16_t code, char out[6]) {
  static const char L[4] = {'P', 'C', 'B', 'U'};
  static const char H[] = "0123456789ABCDEF";
  out[0] = L[(code >> 14) & 3];
  out[1] = H[(code >> 12) & 3];
  out[2] = H[(code >> 8) & 0xF];
  out[3] = H[(code >> 4) & 0xF];
  out[4] = H[code & 0xF];
  out[5] = 0;
}
