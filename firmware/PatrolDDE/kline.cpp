#include "kline.h"

#include <stdio.h>
#include <string.h>

namespace pdde {

static const uint8_t TESTER = 0xF1;
static const uint8_t OBD_ADDR = 0x33;

// Ordinea conteaza: intai protocoalele BMW (INPA/EDIABAS foloseste KWP2000* pentru DDE5/D50M57),
// apoi OBD generic. Profilul gasit se memoreaza (NVS) si se incearca primul la urmatoarea conectare.
const KProfile K_PROFILES[] = {
    {"KWP2000* 10400 8E1", KF_KWPSTAR, KI_NONE, 10400, true, 0x12, 55},
    {"KWP2000* 9600 8E1", KF_KWPSTAR, KI_NONE, 9600, true, 0x12, 55},
    {"BMW-FAST 10400 8N1", KF_ISO, KI_NONE, 10400, false, 0x12, 55},
    {"KWP2000 fast-init 0x12", KF_ISO, KI_FAST, 10400, false, 0x12, 55},
    {"BMW-FAST 115200 8N1", KF_ISO, KI_NONE, 115200, false, 0x12, 10},
    {"OBD ISO14230-4 fast-init", KF_ISO_FUNC, KI_FAST, 10400, false, OBD_ADDR, 55},
    {"OBD ISO9141-2 5-baud", KF_ISO9141, KI_5BAUD, 10400, false, OBD_ADDR, 55},
};
const int K_PROFILE_COUNT = (int)(sizeof(K_PROFILES) / sizeof(K_PROFILES[0]));

static uint8_t sumXor(const uint8_t* d, int n) {
  uint8_t x = 0;
  for (int i = 0; i < n; i++) x ^= d[i];
  return x;
}
static uint8_t sumAdd(const uint8_t* d, int n) {
  uint8_t s = 0;
  for (int i = 0; i < n; i++) s = (uint8_t)(s + d[i]);
  return s;
}

namespace {
class NullLog : public ILog {
 public:
  void log(char, const char*) override {}
};
NullLog g_null;
}  // namespace

KLine::KLine(IByteLink& link, IClock& clk)
    : _l(link),
      _c(clk),
      _p(&K_PROFILES[0]),
      _pi(-1),
      _pref(-1),
      _forced(-1),
      _mask(K_MASK_ALL),
      _connected(false),
      _active(false),
      _needInit(false),
      _echoOn(true),
      _stopOnSuspend(false),
      _fr(KF_KWPSTAR),
      _target(0x12),
      _p3(55),
      _p3cfg(0),
      _p4(0),
      _p4cfg(0),
      _lastRx(0),
      _lastTx(0),
      _fails(0),
      _kb1(0),
      _kb2(0),
      _lastErr(0),
      _log(&g_null) {
  strcpy(_name, "K-line");
}

uint32_t KLine::lastActivity() const { return (int32_t)(_lastRx - _lastTx) > 0 ? _lastRx : _lastTx; }

void KLine::idleWait(uint32_t ms) {
  uint32_t el = _c.ms() - lastActivity();
  if (el < ms) _c.delayMs(ms - el);
}

void KLine::waitP3() {
  uint32_t el = _c.ms() - _lastRx;
  if (el < _p3) _c.delayMs(_p3 - el);
}

// Verifica cablajul fara ECU: linia trebuie sa fie HIGH in repaus, iar TX=LOW trebuie sa se vada pe RX
// (TX -> L9637D -> K -> comparator -> RX).
int KLine::lineTest() {
  _l.end();
  _active = false;
  _l.setTx(true);
  _c.delayMs(10);
  if (_l.rxLevel() == 0) {
    _c.delayMs(100);
    if (_l.rxLevel() == 0) return LT_STUCK_LOW;
  }
  _l.setTx(false);
  _c.delayMs(3);
  int lv = _l.rxLevel();
  _l.setTx(true);
  _c.delayMs(3);
  _lastTx = _c.ms();
  return lv == 0 ? LT_OK : LT_NO_LOOP;
}

bool KLine::connect(ILog& log) {
  _log = &log;
  disconnect();
  _lastErr = 0;
  int lt = lineTest();
  if (lt == LT_STUCK_LOW) {
    log.log('e',
            "K-line blocata LOW: verifica +12V pe L9637D pin 7 (VS), rezistenta 510R intre K (pin 6) si VS, "
            "masa comuna ESP32-L9637D-masina");
    _lastErr = TR_BUS;
    return false;
  }
  if (lt == LT_NO_LOOP) {
    log.log('e',
            "TX nu se vede pe RX: verifica L9637D pin 4 (TX) <- GPIO TX, pin 1 (RX) -> GPIO RX, pin 3 = 3.3V, "
            "pin 5 = GND, pin 7 = +12V");
    _lastErr = TR_ECHO;
    return false;
  }
  int order[16];
  int n = 0;
  if (_forced >= 0 && _forced < K_PROFILE_COUNT) {
    order[n++] = _forced;
  } else {
    if (_pref >= 0 && _pref < K_PROFILE_COUNT && (_mask & (1u << _pref))) order[n++] = _pref;
    for (int i = 0; i < K_PROFILE_COUNT; i++)
      if (i != _pref && (_mask & (1u << i))) order[n++] = i;
  }
  for (int pass = 0; pass < 2; pass++) {
    // A doua trecere schimba P4 (pauza intre octetii trimisi): unele ECU-uri nu accepta octeti lipiti.
    _p4 = pass == 0 ? _p4cfg : (uint8_t)(_p4cfg >= 5 ? 0 : 6);
    for (int k = 0; k < n; k++) {
      if (connectProfile(order[k], log)) return true;
      if (_lastErr == TR_ECHO) return false;
    }
  }
  log.log('w', "DDE nu raspunde pe K-line. Contact pus (KL15)? K-line legata la DDE? Vezi Ajutor > Depanare.");
  return false;
}

bool KLine::connectProfile(int idx, ILog& log) {
  _log = &log;
  if (idx < 0 || idx >= K_PROFILE_COUNT) return false;
  _connected = false;
  _p = &K_PROFILES[idx];
  _pi = idx;
  _fr = _p->framing;
  _target = _p->target;
  _p3 = _p3cfg ? _p3cfg : _p->p3ms;
  _kb1 = _kb2 = 0;
  _lastErr = 0;
  char m[96];
  snprintf(m, sizeof m, "Incerc %s (P4=%u ms)", _p->name, (unsigned)_p4);
  log.log('i', m);

  _l.end();
  _active = false;
  _l.setTx(true);
  bool ok;
  if (_p->init == KI_FAST) {
    ok = fastInit();
  } else if (_p->init == KI_5BAUD) {
    ok = slowInit();
  } else {
    idleWait(120);
    _l.begin(_p->baud, _p->even);
    _l.clearInput();
    _lastRx = _c.ms();
    ok = true;
  }
  if (!ok) {
    if (_lastErr == TR_ECHO) log.log('e', "Ecou K-line gresit in init: verifica legaturile L9637D");
    _l.end();
    return false;
  }
  _active = true;
  _connected = true;
  _fails = 0;
  _needInit = false;

  uint8_t q[2];
  if (_target == OBD_ADDR) {
    q[0] = 0x01;
    q[1] = 0x00;
  } else {
    q[0] = 0x1A;
    q[1] = 0x80;
  }
  for (int t = 0; t < 2; t++) {
    int r = transact(q, 2, _rx, sizeof _rx, PROBE_TIMEOUT, nullptr, nullptr);
    if (r > 0) {
      bool upgraded = _fr != _p->framing;
      snprintf(_name, sizeof _name, "K-line %s%s", _p->name, upgraded ? " (KWP)" : "");
      snprintf(m, sizeof m, "Conectat: %s", _name);
      log.log('i', m);
      return true;
    }
    _lastErr = r;
    if (r == TR_ECHO) {
      log.log('e',
              "Ecou K-line lipsa/gresit: verifica L9637D (pin 1 RX, pin 4 TX, pin 3 VCC, pin 7 VS) si "
              "conexiunea K");
      break;
    }
  }
  _connected = false;
  _active = false;
  _l.end();
  return false;
}

void KLine::disconnect() {
  if (_active) _l.end();
  _connected = false;
  _active = false;
  _needInit = false;
  strcpy(_name, "K-line");
}

bool KLine::fastInit() {
  _l.end();
  _active = false;
  _l.setTx(true);
  idleWait(W5_IDLE);
  _l.setTx(false);  // TiniL = 25 ms
  _c.delayMs(25);
  _l.setTx(true);  // TWuP - TiniL = 25 ms
  uint32_t t = _c.ms();
  _l.begin(10400, false);
  _l.clearInput();
  while (_c.ms() - t < 25) _c.delayUs(250);
  uint8_t sc = 0x81;  // StartCommunication
  int e = sendFrame(&sc, 1);
  if (e < 0) {
    _lastErr = e;
    return false;
  }
  uint32_t t0 = _c.ms();
  for (;;) {
    uint32_t el = _c.ms() - t0;
    if (el >= 300) break;
    int r = recvFrame(_rx, sizeof _rx, 300 - el);
    if (r == TR_TIMEOUT) break;
    _lastRx = _c.ms();
    if (r >= 1 && _rx[0] == 0xC1) {
      _kb1 = r > 1 ? _rx[1] : 0;
      _kb2 = r > 2 ? _rx[2] : 0;
      return true;
    }
    if (r >= 2 && _rx[0] == 0x7F && _rx[1] == 0x81) break;
  }
  _lastRx = _c.ms();
  _lastErr = TR_TIMEOUT;
  return false;
}

bool KLine::slowInit() {
  _l.end();
  _active = false;
  _l.setTx(true);
  idleWait(W5_IDLE);
  const uint8_t addr = OBD_ADDR;
  _l.setTx(false);  // bit de start, 5 baud = 200 ms/bit
  _c.delayMs(200);
  for (int i = 0; i < 8; i++) {
    _l.setTx(((addr >> i) & 1) != 0);
    _c.delayMs(200);
  }
  _l.setTx(true);  // bit de stop / linie libera
  _l.begin(10400, false);
  _l.clearInput();
  _lastTx = _c.ms();
  int s = _l.read(200 + 330);  // bit stop + W1 (max 300 ms)
  if (s != 0x55) {
    _lastRx = _c.ms();
    _lastErr = TR_TIMEOUT;
    return false;
  }
  int k1 = _l.read(40);
  int k2 = _l.read(40);
  if (k1 < 0 || k2 < 0) {
    _lastRx = _c.ms();
    _lastErr = TR_TIMEOUT;
    return false;
  }
  _kb1 = (uint8_t)k1;
  _kb2 = (uint8_t)k2;
  _c.delayMs(30);  // W4 = 25..50 ms
  uint8_t inv = (uint8_t)~_kb2;
  _l.write(&inv, 1);
  if (_echoOn) {
    int e = _l.read(ECHO_TIMEOUT);
    if (e != inv) {
      _lastErr = TR_ECHO;
      return false;
    }
  } else {
    _l.flush();
  }
  _lastTx = _c.ms();
  int c = _l.read(150);
  _lastRx = _c.ms();
  if (c != (uint8_t)~addr) {
    _lastErr = TR_TIMEOUT;
    return false;
  }
  // KB2 = 0x8F -> ISO 14230-4 (KWP2000) cu init lent; altfel ISO 9141-2.
  _fr = (_kb2 == 0x8F) ? KF_ISO_FUNC : KF_ISO9141;
  return true;
}

int KLine::sendFrame(const uint8_t* d, int n) {
  uint8_t* f = _tf;
  int k = 0;
  if (n <= 0 || n > 255) return TR_OVERFLOW;
  switch (_fr) {
    case KF_KWPSTAR:
      f[k++] = 0xB8;
      f[k++] = _target;
      f[k++] = TESTER;
      f[k++] = (uint8_t)n;
      break;
    case KF_ISO:
    case KF_ISO_FUNC: {
      uint8_t fmt = (_fr == KF_ISO_FUNC) ? 0xC0 : 0x80;
      if (n <= 63) {
        f[k++] = (uint8_t)(fmt | n);
        f[k++] = _target;
        f[k++] = TESTER;
      } else {
        f[k++] = fmt;
        f[k++] = _target;
        f[k++] = TESTER;
        f[k++] = (uint8_t)n;
      }
      break;
    }
    case KF_ISO9141:
      if (n > 7) return TR_OVERFLOW;
      f[k++] = 0x68;
      f[k++] = 0x6A;
      f[k++] = TESTER;
      break;
  }
  memcpy(f + k, d, (size_t)n);
  k += n;
  f[k] = (_fr == KF_KWPSTAR) ? sumXor(f, k) : sumAdd(f, k);
  k++;

  _l.clearInput();
  if (_p4 == 0) {
    _l.write(f, (size_t)k);
  } else {
    for (int i = 0; i < k; i++) {
      _l.write(f + i, 1);
      _l.flush();
      if (i + 1 < k) _c.delayMs(_p4);
    }
  }
  int e = 0;
  if (_echoOn) {
    // L9637D: tot ce trimitem apare si pe RX. Ecoul trebuie sa fie identic (altfel coliziune/cablaj).
    for (int i = 0; i < k; i++) {
      int b = _l.read(ECHO_TIMEOUT);
      if (b < 0 || (uint8_t)b != f[i]) {
        e = TR_ECHO;
        break;
      }
    }
  } else {
    _l.flush();
  }
  _lastTx = _c.ms();
  if (e) {
    _c.delayMs(20);
    _l.clearInput();
  }
  return e;
}

void KLine::drain() {
  for (int i = 0; i < 300; i++)
    if (_l.read(P1_MAX) < 0) break;
}

int KLine::recvFrame(uint8_t* pl, int max, uint32_t firstTimeout) {
  uint8_t* f = _rf;
  int b = _l.read(firstTimeout);
  if (b < 0) return TR_TIMEOUT;
  f[0] = (uint8_t)b;
  int k = 1;

  if (_fr == KF_ISO9141) {
    // Fara camp de lungime: cadrul se termina la o pauza > P1max.
    while (k < (int)sizeof _rf) {
      int x = _l.read(GAP_9141);
      if (x < 0) break;
      f[k++] = (uint8_t)x;
    }
    if (k < 5) return TR_FORMAT;
    if (sumAdd(f, k - 1) != f[k - 1]) return TR_CHECKSUM;
    if (f[2] == TESTER) return TR_FORMAT;  // propriul cadru (ecou neconsumat)
    int n = k - 4;
    if (n > max) return TR_OVERFLOW;
    memcpy(pl, f + 3, (size_t)n);
    return n;
  }

  int hdr, len;
  bool addrOk = true;
  if (_fr == KF_KWPSTAR) {
    for (; k < 4; k++) {
      int x = _l.read(P1_MAX);
      if (x < 0) return TR_FORMAT;
      f[k] = (uint8_t)x;
    }
    if (f[0] != 0xB8) {
      drain();
      return TR_FORMAT;
    }
    hdr = 4;
    len = f[3];
    addrOk = f[1] == TESTER;
  } else {
    uint8_t fmt = f[0];
    int L = fmt & 0x3F;
    bool addr = (fmt & 0xC0) != 0;
    hdr = 1 + (addr ? 2 : 0) + (L == 0 ? 1 : 0);
    for (; k < hdr; k++) {
      int x = _l.read(P1_MAX);
      if (x < 0) return TR_FORMAT;
      f[k] = (uint8_t)x;
    }
    len = L ? L : f[hdr - 1];
    if (addr) addrOk = f[1] == TESTER;
  }
  int total = hdr + len + 1;
  if (total > (int)sizeof _rf) {
    drain();
    return TR_OVERFLOW;
  }
  for (; k < total; k++) {
    int x = _l.read(P1_MAX);
    if (x < 0) return TR_FORMAT;
    f[k] = (uint8_t)x;
  }
  uint8_t cs = (_fr == KF_KWPSTAR) ? sumXor(f, total - 1) : sumAdd(f, total - 1);
  if (cs != f[total - 1]) {
    drain();
    return TR_CHECKSUM;
  }
  if (!addrOk) return TR_FORMAT;
  if (len > max) return TR_OVERFLOW;
  memcpy(pl, f + hdr, (size_t)len);
  return len;
}

int KLine::transact(const uint8_t* req, int n, uint8_t* rsp, int max, uint32_t timeoutMs, PayloadCb cb,
                    void* ctx) {
  waitP3();
  int e = sendFrame(req, n);
  if (e < 0) {
    _lastRx = _c.ms();
    return e;
  }
  _txDone = _c.ms();
  uint32_t start = _c.ms();
  uint32_t limit = timeoutMs;
  int frames = 0;
  int lastErr = TR_TIMEOUT;
  for (;;) {
    uint32_t wait;
    if (frames > 0) {
      wait = MULTI_GAP;
    } else {
      uint32_t el = _c.ms() - start;
      if (el >= limit) break;
      wait = limit - el;
    }
    int r = recvFrame(rsp, max, wait);
    if (r == TR_TIMEOUT) break;
    _lastRx = _c.ms();
    if (r < 0) {
      lastErr = r;
      if (r == TR_FORMAT || frames > 0) continue;
      return r;  // checksum / overflow: cererea se repeta din exec()
    }
    if (r >= 3 && rsp[0] == 0x7F && rsp[1] == req[0] && rsp[2] == 0x78) {
      // responsePending: ECU cere timp suplimentar (ex. stergere erori)
      start = _c.ms();
      limit = PENDING_TIMEOUT;
      continue;
    }
    bool pos = r >= 1 && rsp[0] == (uint8_t)(req[0] + 0x40);
    bool neg = r >= 2 && rsp[0] == 0x7F && rsp[1] == req[0];
    if (!pos && !neg) continue;  // cadru strain
    if (!cb) return r;
    cb(ctx, rsp, r);
    frames++;
    if (neg) break;
  }
  _lastRx = _c.ms();
  return frames > 0 ? frames : lastErr;
}

void KLine::noteResult(int r) {
  if (r > 0) {
    _fails = 0;
    return;
  }
  if (r == TR_TIMEOUT || r == TR_ECHO || r == TR_CHECKSUM || r == TR_FORMAT || r == TR_NOLINK) {
    if (++_fails >= FAILS_TO_DROP) {
      _connected = false;
      _active = false;
      _log->log('w', "Legatura K-line pierduta (prea multe erori consecutive)");
    }
  }
}

bool KLine::reinit() {
  KFraming fr0 = _fr;
  _fr = _p->framing;
  bool ok = true;
  if (_p->init == KI_FAST)
    ok = fastInit();
  else if (_p->init == KI_5BAUD)
    ok = slowInit();
  if (!ok) {
    _fr = fr0;
    return false;
  }
  _needInit = false;
  _active = true;
  return true;
}

bool KLine::activate() {
  _l.end();
  if (_p->init != KI_NONE && (_needInit || _c.ms() - lastActivity() > 4000)) {
    if (!reinit()) return false;
  } else {
    if (_p->init == KI_NONE)
      _l.begin(_p->baud, _p->even);
    else
      _l.begin(10400, false);
    _l.clearInput();
  }
  _active = true;
  return true;
}

int KLine::exec(const uint8_t* req, int n, uint8_t* rsp, int max, uint32_t timeoutMs, PayloadCb cb, void* ctx) {
  if (!_connected) return TR_NOLINK;
  bool resumed = false;
  if (!_active) {
    if (!activate()) {
      noteResult(TR_NOLINK);
      return TR_NOLINK;
    }
    resumed = true;
  }
  int r = transact(req, n, rsp, max, timeoutMs, cb, ctx);
  // busyRepeatRequest / routineNotComplete
  for (int i = 0; i < 3 && !cb && r >= 3 && rsp[0] == 0x7F && rsp[1] == req[0] && (rsp[2] == 0x21 || rsp[2] == 0x23);
       i++) {
    _c.delayMs(60);
    r = transact(req, n, rsp, max, timeoutMs, cb, ctx);
  }
  if (r == TR_CHECKSUM || r == TR_ECHO || r == TR_FORMAT || r == TR_OVERFLOW) {
    _c.delayMs(30);
    r = transact(req, n, rsp, max, timeoutMs, cb, ctx);
  }
  if (r == TR_TIMEOUT && resumed && _p->init != KI_NONE) {
    // sesiunea OBD a expirat cat timp linia a fost folosita de alt protocol -> re-init
    if (reinit()) r = transact(req, n, rsp, max, timeoutMs, cb, ctx);
  }
  noteResult(r);
  return r;
}

int KLine::request(const uint8_t* req, int n, uint8_t* rsp, int max, uint32_t timeoutMs) {
  return exec(req, n, rsp, max, timeoutMs, nullptr, nullptr);
}

int KLine::requestMulti(const uint8_t* req, int n, PayloadCb cb, void* ctx, uint32_t timeoutMs) {
  return exec(req, n, _rx, sizeof _rx, timeoutMs, cb, ctx);
}

void KLine::idle() {
  if (!_connected || !_active || _p->init == KI_NONE) return;
  if (_c.ms() - lastActivity() < 2000) return;
  // TesterPresent: sesiunile cu init expira dupa P3max = 5 s fara trafic.
  // Un raspuns lipsa nu se contorizeaza (unele ECU nu raspund la 3E); urmatoarea cerere reala decide.
  int r;
  if (_fr == KF_ISO9141) {
    uint8_t q[2] = {0x01, 0x00};
    r = transact(q, 2, _rx, sizeof _rx, 300, nullptr, nullptr);
  } else {
    uint8_t q[2] = {0x3E, 0x01};
    r = transact(q, _fr == KF_ISO_FUNC ? 1 : 2, _rx, sizeof _rx, 300, nullptr, nullptr);
  }
  if (r > 0) _fails = 0;
}

void KLine::suspend() {
  if (!_active) return;
  if (_connected && _stopOnSuspend && _p->init != KI_NONE) {
    uint8_t q = 0x82;  // StopCommunication
    transact(&q, 1, _rx, sizeof _rx, 150, nullptr, nullptr);
    _needInit = true;
  }
  _active = false;
}

}  // namespace pdde
