#include "diag.h"

#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "config.h"

namespace pdde {

static const uint32_t T_STD = 900;
static const uint32_t T_BLOCK = 1500;
static const uint32_t T_DTC = 2500;
static const uint32_t T_LONG = 3000;
static const uint32_t SLOW_PERIOD = 2000;
static const uint32_t RECONNECT_PERIOD = 4000;

static void hex4(uint16_t v, char* out) { snprintf(out, 5, "%04X", (unsigned)v); }
static void hex2(uint8_t v, char* out) { snprintf(out, 3, "%02X", (unsigned)v); }

Diag::Diag(IClock& clk, IOut& out, const Links& links, Config& cfg, IConfigStore* store, IAdc* adc)
    : _c(clk),
      _o(out),
      _l(links),
      _cfg(cfg),
      _store(store),
      _adc(adc),
      _main(nullptr),
      _cur(nullptr),
      _obd(nullptr),
      _demo(false),
      _lastWhich('A'),
      _stName("idle"),
      _mode(MD_IDLE),
      _prevMode(MD_IDLE),
      _nb(0),
      _no(0),
      _adcPoll(false),
      _phase(0),
      _oidx(0),
      _sidx(0),
      _bs(BS_DISCOVER),
      _chunk(0),
      _ck(0),
      _rrFails(0),
      _discTo(0),
      _bmwUnsupEmitted(false),
      _obdKnown(false),
      _scanCur(0),
      _scanTo(0),
      _scanFound(0),
      _reconT(0),
      _statT(0),
      _adcT(0),
      _rqT(0),
      _cycles(0),
      _cyclesAtStat(0),
      _reqs(0),
      _errs(0) {
  memset(_obdSup, 0, sizeof _obdSup);
  _jb[0] = 0;
}

// ------------------------------------------------------------------ iesire

void Diag::log(char level, const char* msg) {
  Json j(_jb, sizeof _jb);
  char l[2] = {level, 0};
  j.begin().str("t", "log").str("l", l).str("m", msg).end();
  _o.line(j.c_str());
}

void Diag::emitSimple(const char* t) {
  Json j(_jb, sizeof _jb);
  j.begin().str("t", t).end();
  _o.line(j.c_str());
}

void Diag::emitErr(const char* ctx, const char* msg) {
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "err").str("c", ctx).str("m", msg).end();
  _o.line(j.c_str());
}

void Diag::emitSt(const char* s) {
  _stName = s;
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "st").str("s", s);
  j.str("link", _main ? _main->name() : "");
  j.str("obd", _obd == nullptr ? "none" : (_obd == _main ? "main" : "aux"));
  j.boolean("bmw", _main != nullptr && _main->supportsBmw());
  j.boolean("demo", _demo);
  bool k = _l.kmain && _main == _l.kmain;
  j.num("kp", k ? _l.kmain->profileIndex() : -1);
  j.num("p3", k ? _l.kmain->p3() : 0);
  j.end();
  _o.line(j.c_str());
}

void Diag::emitCfg() {
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "cfg");
  j.num("kf", _cfg.kForce).num("kp", _cfg.kPref).num("p4", _cfg.p4).num("p3", _cfg.p3);
  j.num("echo", _cfg.echo).num("can", _cfg.can).num("aux", _cfg.aux).num("adc", _cfg.adc);
  j.arrOpen("profiles");
  for (int i = 0; i < K_PROFILE_COUNT; i++) {
    j.raw(i ? ",\"" : "\"");
    j.raw(K_PROFILES[i].name);
    j.raw("\"");
  }
  j.arrClose();
  j.end();
  _o.line(j.c_str());
}

void Diag::emitObdSup() {
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "info").str("k", "obdsup");
  j.hex("d", _obdSup, _obdKnown ? 32 : 0);
  j.str("via", _obd == nullptr ? "none" : (_obd == _main ? "main" : "aux"));
  j.end();
  _o.line(j.c_str());
}

void Diag::emitUnsup(char kind, uint16_t id) {
  Json j(_jb, sizeof _jb);
  char k[2] = {kind, 0};
  char h[5];
  if (kind == 'o')
    hex2((uint8_t)id, h);
  else
    hex4(id, h);
  j.begin().str("t", "unsup").str("k", k).str("id", h).end();
  _o.line(j.c_str());
}

void Diag::emitSize(uint16_t id, uint8_t size) {
  Json j(_jb, sizeof _jb);
  char h[5];
  hex4(id, h);
  j.begin().str("t", "bsz").str("id", h).num("sz", size).end();
  _o.line(j.c_str());
}

void Diag::emitStat() {
  uint32_t now = _c.ms();
  uint32_t dt = now - _statT;
  if (dt == 0) dt = 1;
  uint32_t dc = _cycles - _cyclesAtStat;
  _statT = now;
  _cyclesAtStat = _cycles;
  char hz[16];
  unsigned x10 = (unsigned)(dc * 10000u / dt);
  snprintf(hz, sizeof hz, "%u.%u", x10 / 10, x10 % 10);
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "stat").key("hz").raw(hz).unum("rq", _reqs).unum("err", _errs).unum("ms", now).end();
  _o.line(j.c_str());
}

// ------------------------------------------------------------------ comenzi

void Diag::command(const char* line) {
  char buf[640];
  strncpy(buf, line, sizeof buf - 1);
  buf[sizeof buf - 1] = 0;
  char* s = buf;
  while (*s == ' ' || *s == '\t') s++;
  size_t L = strlen(s);
  while (L && (s[L - 1] == '\r' || s[L - 1] == '\n' || s[L - 1] == ' ' || s[L - 1] == '\t')) s[--L] = 0;
  if (!*s) return;
  char* a = strchr(s, ' ');
  if (a) {
    *a++ = 0;
    while (*a == ' ') a++;
  } else {
    a = s + strlen(s);
  }
  for (char* p = s; *p; p++) *p = (char)toupper((unsigned char)*p);

  if (!strcmp(s, "HELLO")) cmdHello();
  else if (!strcmp(s, "PING")) emitSimple("pong");
  else if (!strcmp(s, "CONNECT")) cmdConnect(a);
  else if (!strcmp(s, "DISCONNECT")) {
    _mode = MD_IDLE;
    disconnectAll();
    emitSt("idle");
  } else if (!strcmp(s, "POLL")) cmdPoll(a);
  else if (!strcmp(s, "STOP")) {
    _mode = MD_IDLE;
    emitSt(connected() ? "connected" : "idle");
  } else if (!strcmp(s, "DTC")) cmdDtc();
  else if (!strcmp(s, "CLEAR")) cmdClear(a);
  else if (!strcmp(s, "FF")) cmdFf(a);
  else if (!strcmp(s, "INFO")) cmdInfo();
  else if (!strcmp(s, "RAW")) cmdRaw(a, false, false);
  else if (!strcmp(s, "RAW!")) cmdRaw(a, true, false);
  else if (!strcmp(s, "RAWO")) cmdRaw(a, false, true);
  else if (!strcmp(s, "SCAN")) cmdScan(a);
  else if (!strcmp(s, "DEMO")) cmdDemo(a);
  else if (!strcmp(s, "CFG")) cmdCfg(a);
  else if (!strcmp(s, "STATUS")) emitSt(_stName);
  else emitErr("cmd", "comanda necunoscuta");
}

void Diag::cmdHello() {
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "hello").str("fw", FW_VERSION).str("dev", DEVICE_NAME).num("proto", 1).boolean("demo", _demo);
  j.end();
  _o.line(j.c_str());
  emitCfg();
  emitSt(_stName);
}

void Diag::cmdConnect(char* a) {
  char w = (char)toupper((unsigned char)a[0]);
  if (w != 'K' && w != 'C' && w != 'S') w = 'A';
  _mode = MD_IDLE;
  if (w == 'S') _demo = true;
  if (w == 'K' || w == 'C') _demo = false;
  doConnect(w);
}

void Diag::cmdDemo(char* a) {
  _mode = MD_IDLE;
  if (a[0] == '1') {
    _demo = true;
    doConnect('S');
  } else {
    _demo = false;
    disconnectAll();
    emitSt("idle");
  }
}

void Diag::cmdCfg(char* a) {
  bool changed = false;
  char* save = nullptr;
  for (char* tok = strtok_r(a, " ", &save); tok; tok = strtok_r(nullptr, " ", &save)) {
    char* eq = strchr(tok, '=');
    if (!eq) continue;
    *eq = 0;
    const char* k = tok;
    long v = strtol(eq + 1, nullptr, 10);
    if (!strcmp(k, "kf")) {
      _cfg.kForce = (int8_t)((v >= -1 && v < K_PROFILE_COUNT) ? v : -1);
      changed = true;
    } else if (!strcmp(k, "kp")) {
      _cfg.kPref = (int8_t)((v >= -1 && v < K_PROFILE_COUNT) ? v : -1);
      changed = true;
    } else if (!strcmp(k, "p4")) {
      _cfg.p4 = (uint8_t)(v < 0 ? 0 : (v > 20 ? 20 : v));
      changed = true;
    } else if (!strcmp(k, "p3")) {
      _cfg.p3 = (uint8_t)(v < 0 ? 0 : (v > 250 ? 250 : v));
      changed = true;
    } else if (!strcmp(k, "echo")) {
      _cfg.echo = v ? 1 : 0;
      changed = true;
    } else if (!strcmp(k, "can")) {
      _cfg.can = (uint8_t)(v < 0 ? 0 : (v > 2 ? 2 : v));
      changed = true;
    } else if (!strcmp(k, "aux")) {
      _cfg.aux = v ? 1 : 0;
      changed = true;
    } else if (!strcmp(k, "adc")) {
      _cfg.adc = v ? 1 : 0;
      changed = true;
    }
  }
  if (changed && _store) _store->save(_cfg);
  emitCfg();
}

// ------------------------------------------------------------------ legatura

void Diag::select(IDiagTransport* t) {
  if (_cur && _cur != t) _cur->suspend();
  _cur = t;
}

int Diag::rq(IDiagTransport* t, const uint8_t* q, int n, uint32_t to) {
  if (!t) return TR_NOLINK;
  IDiagTransport* prev = _cur;
  select(t);
  _reqs++;
  int r = t->request(q, n, _rsp, sizeof _rsp, to);
  _rqT = t->txDoneMs();
  if (r < 0) {
    _errs++;
    if (prev && prev != t && _l.kaux && prev == _l.kaux && t == _l.kmain && r == TR_TIMEOUT &&
        !_l.kaux->stopOnSuspend()) {
      log('w', "OBD si BMW pe aceeasi K-line: sesiunea OBD se inchide (StopCommunication) la fiecare comutare");
      _l.kaux->setStopOnSuspend(true);
      _c.delayMs(300);
      r = t->request(q, n, _rsp, sizeof _rsp, to);
      _rqT = t->txDoneMs();
    }
  }
  return r;
}

int Diag::rqMulti(IDiagTransport* t, const uint8_t* q, int n, PayloadCb cb, void* ctx, uint32_t to) {
  if (!t) return TR_NOLINK;
  select(t);
  _reqs++;
  int r = t->requestMulti(q, n, cb, ctx, to);
  if (r < 0) _errs++;
  return r;
}

void Diag::disconnectAll() {
  if (_l.kaux) _l.kaux->disconnect();
  if (_l.kmain) _l.kmain->disconnect();
  if (_l.can) _l.can->disconnect();
  if (_l.sim) _l.sim->disconnect();
  _main = _cur = _obd = nullptr;
  _obdKnown = false;
  memset(_obdSup, 0, sizeof _obdSup);
}

bool Diag::doConnect(char which) {
  disconnectAll();
  _lastWhich = which;
  emitSt("connecting");
  IDiagTransport* m = nullptr;
  if (which == 'S' || (_demo && which == 'A')) {
    if (_l.sim && _l.sim->connect(*this)) {
      m = _l.sim;
      _demo = true;
    }
  } else {
    _demo = false;
    bool tryK = which != 'C' && _cfg.can != 2 && _l.kmain;
    bool tryC = _l.can && (which == 'C' || _cfg.can >= 1);
    if (tryK) {
      KLine* k = _l.kmain;
      k->setForced(_cfg.kForce);
      k->setPreferred(_cfg.kPref);
      k->setP4(_cfg.p4);
      k->setP3(_cfg.p3);
      k->setEcho(_cfg.echo != 0);
      k->setMask(K_MASK_ALL);
      if (k->connect(*this)) {
        m = k;
        int pi = k->profileIndex();
        if (pi >= 0 && pi != _cfg.kPref) {
          _cfg.kPref = (int8_t)pi;
          if (_store) _store->save(_cfg);
        }
      }
    }
    if (!m && tryC && _l.can->connect(*this)) m = _l.can;
  }
  if (!m) {
    _main = _cur = nullptr;
    emitSt("error");
    return false;
  }
  _main = _cur = m;
  emitSt("connected");
  tuneP3();
  probeObd();
  for (int i = 0; i < _no; i++) _oi[i].st = 0;  // suportul OBD se reevalueaza
  _bmwUnsupEmitted = false;
  _bs = BS_DISCOVER;
  _chunk = 0;
  _ck = 0;
  _discTo = 0;
  emitSt(_mode == MD_POLL ? "polling" : "connected");
  return true;
}

// P3 (pauza dupa raspuns) implicit 55 ms e sigur dar lent. Daca utilizatorul nu a fixat P3,
// incercam valori mai mici; ramane prima care merge de 3 ori la rand.
void Diag::tuneP3() {
  if (!_l.kmain || _main != _l.kmain || _cfg.p3) return;
  KLine* k = _l.kmain;
  uint8_t q[2];
  if (k->supportsBmw()) {
    q[0] = 0x1A;
    q[1] = 0x80;
  } else {
    q[0] = 0x01;
    q[1] = 0x00;
  }
  static const uint8_t cand[] = {8, 25};
  for (uint8_t p : cand) {
    if (p >= k->p3()) break;
    uint8_t prev = k->p3();
    k->applyP3(p);
    bool ok = true;
    for (int i = 0; i < 3 && ok; i++) ok = rq(k, q, 2, 400) > 0;
    if (ok) {
      char m[48];
      snprintf(m, sizeof m, "P3 optimizat: %u ms", (unsigned)p);
      log('i', m);
      return;
    }
    k->applyP3(prev);
  }
  k->applyP3(0);
}

bool Diag::ensureConn() {
  if (connected()) return true;
  return doConnect(_demo ? 'S' : _lastWhich);
}

bool Diag::obdSupported(uint8_t pid) const {
  if (pid == 0) return true;
  int i = pid - 1;
  return (_obdSup[i / 8] & (0x80 >> (i % 8))) != 0;
}

bool Diag::readObdSupport(IDiagTransport* t) {
  uint8_t q[2] = {0x01, 0x00};
  int r = rq(t, q, 2, T_STD);
  if (r < 6 || _rsp[0] != 0x41 || _rsp[1] != 0x00) return false;
  memset(_obdSup, 0, sizeof _obdSup);
  memcpy(_obdSup, _rsp + 2, 4);
  for (int base = 0x20; base <= 0xE0; base += 0x20) {
    if (!obdSupported((uint8_t)base)) break;
    q[1] = (uint8_t)base;
    r = rq(t, q, 2, T_STD);
    if (r < 6 || _rsp[0] != 0x41 || _rsp[1] != base) break;
    memcpy(_obdSup + base / 8, _rsp + 2, 4);
  }
  _obdKnown = true;
  return true;
}

void Diag::probeObd() {
  _obd = nullptr;
  _obdKnown = false;
  memset(_obdSup, 0, sizeof _obdSup);
  if (readObdSupport(_main)) {
    _obd = _main;
  } else if (_cfg.aux && _l.kmain && _l.kaux && _main == _l.kmain && _main->supportsBmw()) {
    log('i', "DDE nu raspunde la OBD pe legatura BMW: incerc o sesiune OBD separata (ISO 14230-4 / 9141-2)");
    KLine* a = _l.kaux;
    a->setForced(-1);
    a->setPreferred(-1);
    a->setMask(K_MASK_OBD);
    a->setP4(_cfg.p4);
    a->setP3(_cfg.p3);
    a->setEcho(_cfg.echo != 0);
    a->setStopOnSuspend(false);
    select(a);
    if (a->connect(*this)) {
      if (readObdSupport(a))
        _obd = a;
      else
        a->disconnect();
    }
    if (!_obd) log('w', "OBD indisponibil: raman doar valorile BMW (2C 10)");
  }
  emitObdSup();
}

// ------------------------------------------------------------------ citire ciclica

void Diag::cmdPoll(char* a) {
  BItem oldB[MAX_B];
  int oldNb = _nb;
  memcpy(oldB, _b, sizeof(BItem) * (size_t)_nb);
  _nb = 0;
  _no = 0;
  _adcPoll = false;
  char* s1 = nullptr;
  for (char* tok = strtok_r(a, " ", &s1); tok; tok = strtok_r(nullptr, " ", &s1)) {
    char kind = tok[0];
    if (!kind || tok[1] != '=') continue;
    char* s2 = nullptr;
    for (char* it = strtok_r(tok + 2, ",", &s2); it; it = strtok_r(nullptr, ",", &s2)) {
      uint16_t v;
      if (!parseHex16(it, &v)) continue;
      if (kind == 'B' || kind == 'b') {
        bool dup = false;
        for (int i = 0; i < _nb; i++) dup |= _b[i].id == v;
        if (dup || _nb >= MAX_B) continue;
        BItem& b = _b[_nb++];
        b.id = v;
        b.size = 0;
        b.st = 0;
        b.tries = 0;
        for (int i = 0; i < oldNb; i++)
          if (oldB[i].id == v) b = oldB[i];
      } else if (kind == 'O' || kind == 'o') {
        bool dup = false;
        for (int i = 0; i < _no; i++) dup |= _oi[i].pid == (uint8_t)v;
        if (dup || _no >= MAX_O || v > 0xFF) continue;
        OItem& o = _oi[_no++];
        o.pid = (uint8_t)v;
        o.fast = kind == 'O';
        o.st = 0;
        o.fails = 0;
        o.last = 0;
      } else if (kind == 'A' || kind == 'a') {
        _adcPoll = v != 0;
      }
    }
  }
  resetPoll();
  _mode = MD_POLL;
  _statT = _c.ms();
  _cyclesAtStat = _cycles;
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "poll").num("nb", _nb).num("no", _no).objOpen("sz");
  for (int i = 0; i < _nb; i++)  // dimensiunile deja cunoscute (aplicatia le foloseste la decodare)
    if (_b[i].st == 1) j.hex16key(_b[i].id).raw(_b[i].size == 1 ? "1" : (_b[i].size == 2 ? "2" : (_b[i].size == 3 ? "3" : "4")));
  j.objClose().end();
  _o.line(j.c_str());
  if (!connected()) {
    _reconT = 0;  // pollStep() se conecteaza
  } else {
    emitSt("polling");
  }
}

void Diag::resetPoll() {
  _phase = 0;
  _oidx = 0;
  _sidx = 0;
  _bs = BS_DISCOVER;
  _chunk = 0;
  _ck = 0;
  _rrFails = 0;
  _discTo = 0;
  _bmwUnsupEmitted = false;
}

void Diag::invalidateBlock() {
  if (_bs == BS_REREAD) _bs = BS_DEFINE;
}

int Diag::okCount() const {
  int n = 0;
  for (int i = 0; i < _nb; i++)
    if (_b[i].st == 1) n++;
  return n;
}

void Diag::emitBlock(const int* idx, int cnt, const uint8_t* data) {
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "b").objOpen("v");
  int off = 0;
  for (int k = 0; k < cnt; k++) {
    const BItem& b = _b[idx[k]];
    uint32_t v = 0;
    for (int i = 0; i < b.size; i++) v = (v << 8) | data[off + i];
    off += b.size;
    j.hex16key(b.id);
    char t[16];
    snprintf(t, sizeof t, "%lu", (unsigned long)v);
    j.raw(t);
  }
  j.objClose().unum("ms", _rqT).end();
  _o.line(j.c_str());
}

// Trimite 2C 10 + ID-urile suportate din intervalul [from, from+cnt) (in ordinea listei).
// 1 = OK, 0 = refuzat (raspuns negativ / lungime gresita), -1 = fara raspuns.
int Diag::sendDefine(int from, int cnt) {
  int idx[MAX_B];
  uint8_t q[2 + 2 * MAX_B];
  int k = 0, n = 0, pos = 0, expect = 2;
  q[k++] = 0x2C;
  q[k++] = 0x10;
  for (int i = 0; i < _nb && n < cnt; i++) {
    if (_b[i].st != 1) continue;
    if (pos++ < from) continue;
    idx[n++] = i;
    q[k++] = (uint8_t)(_b[i].id >> 8);
    q[k++] = (uint8_t)_b[i].id;
    expect += _b[i].size;
  }
  if (n == 0) return 1;
  int r = rq(_main, q, k, T_BLOCK);
  if (r == expect && _rsp[0] == 0x6C && _rsp[1] == 0x10) {
    emitBlock(idx, n, _rsp + 2);
    return 1;
  }
  if (r > 0) return 0;
  return -1;
}

static int nextChunk(int c) { return c > 10 ? 10 : (c > 5 ? 5 : 1); }

// Un pas din citirea blocului BMW (cel mult o cerere). true = faza BMW din ciclul curent s-a terminat.
bool Diag::bmwStep() {
  if (!_main->supportsBmw()) {
    if (!_bmwUnsupEmitted) {
      _bmwUnsupEmitted = true;
      for (int i = 0; i < _nb; i++) {
        if (_b[i].st != 2) emitUnsup('b', _b[i].id);
        _b[i].st = 2;
      }
    }
    return true;
  }
  switch (_bs) {
    case BS_DISCOVER: {
      int i = -1;
      for (int k = 0; k < _nb; k++)
        if (_b[k].st == 0) {
          i = k;
          break;
        }
      if (i < 0) {
        _bs = BS_DEFINE;
        _chunk = 0;
        return false;
      }
      BItem& it = _b[i];
      uint8_t q[4] = {0x2C, 0x10, (uint8_t)(it.id >> 8), (uint8_t)it.id};
      int r = rq(_main, q, 4, T_STD);
      if (r >= 3 && r <= 6 && _rsp[0] == 0x6C && _rsp[1] == 0x10) {
        it.st = 1;
        it.size = (uint8_t)(r - 2);
        _discTo = 0;
        emitSize(it.id, it.size);
        int one = i;
        emitBlock(&one, 1, _rsp + 2);
      } else if (r > 0) {
        it.st = 2;
        _discTo = 0;
        emitUnsup('b', it.id);
      } else {
        if (++it.tries >= 2) {
          it.st = 2;
          emitUnsup('b', it.id);
        }
        if (++_discTo >= 4) {
          log('w', "DDE nu raspunde la 2C 10 (bloc de valori BMW): raman doar valorile OBD");
          for (int k = 0; k < _nb; k++)
            if (_b[k].st == 0) {
              _b[k].st = 2;
              emitUnsup('b', _b[k].id);
            }
        }
      }
      return true;  // o descoperire pe ciclu: valorile OBD continua sa curga
    }
    case BS_DEFINE: {
      int n = okCount();
      if (n == 0) {
        _bs = BS_OFF;
        return true;
      }
      if (_chunk == 0) _chunk = n > MAX_IDS_PER_REQ ? MAX_IDS_PER_REQ : n;
      if (_chunk >= n) {
        int r = sendDefine(0, n);
        if (r == 1) {
          _bs = BS_REREAD;
          _rrFails = 0;
        } else if (r == 0) {
          _chunk = nextChunk(_chunk);
          _bs = BS_CHUNKS;
          _ck = 0;
        }
        return true;
      }
      _bs = BS_CHUNKS;
      _ck = 0;
      return false;
    }
    case BS_REREAD: {
      uint8_t q[2] = {0x2C, 0x10};
      int idx[MAX_B];
      int n = 0, expect = 2;
      for (int i = 0; i < _nb; i++)
        if (_b[i].st == 1) {
          idx[n++] = i;
          expect += _b[i].size;
        }
      int r = rq(_main, q, 2, T_BLOCK);
      if (r == expect && _rsp[0] == 0x6C && _rsp[1] == 0x10) {
        emitBlock(idx, n, _rsp + 2);
        _rrFails = 0;
        return true;
      }
      if (r > 0 || ++_rrFails >= 2) {
        log('d', "Re-citirea scurta (2C 10) nu merge: trimit definitia completa la fiecare ciclu");
        _bs = BS_CHUNKS;
        _ck = 0;
        if (_chunk == 0 || _chunk > n) _chunk = n;
      }
      return true;
    }
    case BS_CHUNKS: {
      int n = okCount();
      if (n == 0) {
        _bs = BS_OFF;
        return true;
      }
      if (_chunk <= 0) _chunk = 1;
      int from = _ck * _chunk;
      if (from >= n) {
        _ck = 0;
        from = 0;
      }
      int cnt = n - from < _chunk ? n - from : _chunk;
      int r = sendDefine(from, cnt);
      if (r == 0) {
        if (_chunk > 1) {
          _chunk = nextChunk(_chunk);
          _ck = 0;
          return false;
        }
        int pos = 0;  // un singur ID refuzat acum -> nesuportat
        for (int i = 0; i < _nb; i++) {
          if (_b[i].st != 1) continue;
          if (pos++ == from) {
            _b[i].st = 2;
            emitUnsup('b', _b[i].id);
            break;
          }
        }
        return false;
      }
      _ck++;
      if (_ck * _chunk >= n) {
        _ck = 0;
        return true;
      }
      return false;
    }
    case BS_OFF:
    default:
      return true;
  }
}

bool Diag::obdReady(OItem& it) {
  if (it.st == 2) return false;
  if (it.st == 0) {
    if (!_obd || (_obdKnown && !obdSupported(it.pid))) {
      it.st = 2;
      emitUnsup('o', it.pid);
      return false;
    }
    it.st = 1;
  }
  return true;
}

void Diag::readPid(OItem& it) {
  uint8_t q[2] = {0x01, it.pid};
  int r = rq(_obd, q, 2, T_STD);
  it.last = _c.ms();
  if (r >= 3 && _rsp[0] == 0x41 && _rsp[1] == it.pid) {
    it.fails = 0;
    Json j(_jb, sizeof _jb);
    char p[3];
    hex2(it.pid, p);
    j.begin().str("t", "o").str("p", p).hex("d", _rsp + 2, r - 2).unum("ms", _rqT).end();
    _o.line(j.c_str());
  } else if (r >= 2 && _rsp[0] == 0x7F) {
    it.st = 2;
    emitUnsup('o', it.pid);
  } else if (r < 0) {
    it.fails++;
  }
}

bool Diag::obdFastStep() {
  while (_oidx < _no) {
    OItem& it = _oi[_oidx++];
    if (!it.fast || !obdReady(it)) continue;
    readPid(it);
    return _oidx >= _no;
  }
  return true;
}

void Diag::obdSlowStep() {
  uint32_t now = _c.ms();
  for (int k = 0; k < _no; k++) {
    int i = (_sidx + k) % _no;
    OItem& it = _oi[i];
    if (it.fast) continue;
    if (it.last && now - it.last < SLOW_PERIOD) continue;
    if (!obdReady(it)) continue;
    _sidx = (i + 1) % _no;
    readPid(it);
    return;
  }
}

void Diag::adcStep() {
  if (!_adc || !(_adcPoll || _cfg.adc)) return;
  uint32_t now = _c.ms();
  if (_adcT && now - _adcT < 500) return;
  _adcT = now ? now : 1;
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "adc").num("mv", _adc->readMv()).unum("ms", now).end();
  _o.line(j.c_str());
}

void Diag::pollStep() {
  if (!connected()) {
    uint32_t now = _c.ms();
    if (_reconT == 0 || now - _reconT >= RECONNECT_PERIOD) {
      _reconT = now ? now : 1;
      if (_main) emitSt("lost");
      if (doConnect(_lastWhich)) resetPoll();
    }
    return;
  }
  switch (_phase) {
    case 0:
      if (_nb == 0 || bmwStep()) {
        _phase = 1;
        _oidx = 0;
      }
      break;
    case 1:
      if (obdFastStep()) _phase = 2;
      break;
    case 2:
      obdSlowStep();
      _phase = 3;
      break;
    default:
      adcStep();
      _phase = 0;
      _cycles++;
      break;
  }
}

void Diag::service() {
  if (_mode == MD_POLL)
    pollStep();
  else if (_mode == MD_SCAN)
    scanStep();
  else if (_cur && _cur->connected())
    _cur->idle();
  if (_mode != MD_IDLE && _c.ms() - _statT >= 2000) emitStat();
}

// ------------------------------------------------------------------ scanare ID-uri BMW

void Diag::cmdScan(char* a) {
  uint16_t from = 0x0000, to = 0x00FF;
  char* s = nullptr;
  char* t1 = strtok_r(a, " ", &s);
  char* t2 = t1 ? strtok_r(nullptr, " ", &s) : nullptr;
  if (t1 && !parseHex16(t1, &from)) {
    emitErr("scan", "interval invalid");
    return;
  }
  if (t2 && !parseHex16(t2, &to)) {
    emitErr("scan", "interval invalid");
    return;
  }
  if (to < from) {
    uint16_t x = to;
    to = from;
    from = x;
  }
  if (!ensureConn()) return;
  if (!_main->supportsBmw()) {
    emitErr("scan", "legatura curenta e doar OBD");
    return;
  }
  _scanCur = from;
  _scanTo = to;
  _scanFound = 0;
  if (_mode != MD_SCAN) _prevMode = _mode;
  _mode = MD_SCAN;
  emitSt("scanning");
}

void Diag::scanStep() {
  if (!connected()) {
    emitErr("scan", "legatura pierduta");
    _mode = MD_IDLE;
    emitSt("idle");
    return;
  }
  uint16_t id = _scanCur;
  uint8_t q[4] = {0x2C, 0x10, (uint8_t)(id >> 8), (uint8_t)id};
  int r = rq(_main, q, 4, 600);
  char h[5];
  hex4(id, h);
  if (r >= 3 && _rsp[0] == 0x6C && _rsp[1] == 0x10) {
    _scanFound++;
    Json j(_jb, sizeof _jb);
    j.begin().str("t", "scanp").str("id", h).num("sz", r - 2).hex("d", _rsp + 2, r - 2).end();
    _o.line(j.c_str());
  }
  bool done = id >= _scanTo;
  if ((id & 0x0F) == 0x0F || done) {
    char h2[5];
    hex4(_scanTo, h2);
    Json j(_jb, sizeof _jb);
    j.begin().str("t", "scan").str("at", h).str("to", h2).num("n", _scanFound).end();
    _o.line(j.c_str());
  }
  if (done) {
    Json j(_jb, sizeof _jb);
    j.begin().str("t", "scand").num("n", _scanFound).end();
    _o.line(j.c_str());
    invalidateBlock();
    _bs = (_bs == BS_OFF) ? BS_OFF : BS_DEFINE;
    _mode = _prevMode == MD_POLL ? MD_POLL : MD_IDLE;
    emitSt(_mode == MD_POLL ? "polling" : "connected");
    return;
  }
  _scanCur++;
}

// ------------------------------------------------------------------ erori

void Diag::cmdDtc() {
  if (!ensureConn()) return;
  if (_main->supportsBmw())
    readBmwDtc();
  else
    emitErr("dtc", "legatura doar OBD: coduri BMW indisponibile");
  if (_obd) {
    readObdDtc(0x03);
    readObdDtc(0x07);
  } else {
    Json j(_jb, sizeof _jb);
    j.begin().str("t", "dtc").str("src", "obd").num("mode", 3).str("err", "obd indisponibil").end();
    _o.line(j.c_str());
  }
}

void Diag::readBmwDtc() {
  uint8_t q[4] = {0x18, 0x02, 0xFF, 0xFF};
  int r = rq(_main, q, 4, T_DTC);
  invalidateBlock();
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "dtc").str("src", "bmw");
  if (r >= 2 && _rsp[0] == 0x58) {
    int n = _rsp[1];
    int avail = (r - 2) / 3;
    if (n > avail) n = avail;
    if (n > 60) n = 60;
    j.num("n", _rsp[1]).arrOpen("list");
    for (int i = 0; i < n; i++) {
      const uint8_t* p = _rsp + 2 + 3 * i;
      char c[5];
      hex4((uint16_t)((p[0] << 8) | p[1]), c);
      j.elemObjOpen().str("c", c).num("s", p[2]).elemObjClose();
    }
    j.arrClose();
  } else if (r >= 3 && _rsp[0] == 0x7F) {
    char n[3];
    hex2(_rsp[2], n);
    j.str("nrc", n);
  } else {
    j.str("err", trText(r));
  }
  j.end();
  _o.line(j.c_str());
}

namespace {
struct DtcCtx {
  uint8_t mode;
  uint16_t codes[48];
  int n;
  int nrc;
};
void dtcCb(void* ctx, const uint8_t* p, int len) {
  DtcCtx* c = (DtcCtx*)ctx;
  if (len >= 3 && p[0] == 0x7F) {
    c->nrc = p[2];
    return;
  }
  if (len < 1 || p[0] != (uint8_t)(c->mode + 0x40)) return;
  const uint8_t* d = p + 1;
  int dl = len - 1;
  if (dl % 2 == 1) {  // octet de numar (stil CAN / KWP lung)
    d++;
    dl--;
  }
  for (int i = 0; i + 1 < dl; i += 2) {
    uint16_t code = (uint16_t)((d[i] << 8) | d[i + 1]);
    if (!code) continue;
    bool dup = false;
    for (int k = 0; k < c->n; k++) dup |= c->codes[k] == code;
    if (!dup && c->n < 48) c->codes[c->n++] = code;
  }
}
}  // namespace

void Diag::readObdDtc(uint8_t mode) {
  DtcCtx ctx;
  ctx.mode = mode;
  ctx.n = 0;
  ctx.nrc = -1;
  uint8_t q[1] = {mode};
  int r = rqMulti(_obd, q, 1, dtcCb, &ctx, T_DTC);
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "dtc").str("src", "obd").num("mode", mode);
  if (r > 0 && ctx.nrc < 0) {
    j.arrOpen("list");
    for (int i = 0; i < ctx.n; i++) {
      char c[5];
      hex4(ctx.codes[i], c);
      j.raw(i ? ",\"" : "\"").raw(c).raw("\"");
    }
    j.arrClose();
  } else if (ctx.nrc >= 0) {
    char n[3];
    hex2((uint8_t)ctx.nrc, n);
    j.str("nrc", n);
  } else {
    j.str("err", trText(r));
  }
  j.end();
  _o.line(j.c_str());
}

void Diag::cmdClear(char* a) {
  char w = (char)toupper((unsigned char)a[0]);
  if (w != 'B' && w != 'O') w = 'A';
  if (!ensureConn()) return;
  if ((w == 'A' || w == 'B') && _main->supportsBmw()) {
    uint8_t q[3] = {0x14, 0xFF, 0xFF};
    int r = rq(_main, q, 3, T_LONG);
    invalidateBlock();
    Json j(_jb, sizeof _jb);
    j.begin().str("t", "clr").str("src", "bmw").boolean("ok", r >= 1 && _rsp[0] == 0x54);
    if (r >= 3 && _rsp[0] == 0x7F) {
      char n[3];
      hex2(_rsp[2], n);
      j.str("nrc", n);
    } else if (r < 0) {
      j.str("err", trText(r));
    }
    j.end();
    _o.line(j.c_str());
  }
  if ((w == 'A' || w == 'O') && _obd) {
    uint8_t q[1] = {0x04};
    int r = rq(_obd, q, 1, T_LONG);
    Json j(_jb, sizeof _jb);
    j.begin().str("t", "clr").str("src", "obd").boolean("ok", r >= 1 && _rsp[0] == 0x44);
    if (r >= 3 && _rsp[0] == 0x7F) {
      char n[3];
      hex2(_rsp[2], n);
      j.str("nrc", n);
    } else if (r < 0) {
      j.str("err", trText(r));
    }
    j.end();
    _o.line(j.c_str());
  }
}

void Diag::cmdFf(char* a) {
  uint16_t code;
  if (!parseHex16(a, &code)) {
    emitErr("ff", "cod invalid (ex: FF 4232)");
    return;
  }
  if (!ensureConn()) return;
  if (!_main->supportsBmw()) {
    emitErr("ff", "legatura doar OBD");
    return;
  }
  uint8_t q[3] = {0x17, (uint8_t)(code >> 8), (uint8_t)code};
  int r = rq(_main, q, 3, T_DTC);
  invalidateBlock();
  char c[5];
  hex4(code, c);
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "ff").str("c", c);
  if (r > 0)
    j.hex("d", _rsp, r);
  else
    j.str("err", trText(r));
  j.end();
  _o.line(j.c_str());
}

// ------------------------------------------------------------------ identificare

namespace {
struct VinCtx {
  char v[24];
  uint8_t k[20];
  bool have;
  bool can;
};
void vinCb(void* ctx, const uint8_t* p, int len) {
  VinCtx* c = (VinCtx*)ctx;
  if (len < 4 || p[0] != 0x49 || p[1] != 0x02) return;
  if (len >= 20) {  // stil CAN: 49 02 01 + 17 caractere
    memcpy(c->v, p + 3, 17);
    c->v[17] = 0;
    c->can = true;
    c->have = true;
    return;
  }
  int idx = p[2];  // stil K-line: 5 mesaje a cate 4 octeti
  if (idx < 1 || idx > 5 || len < 7) return;
  memcpy(c->k + (idx - 1) * 4, p + 3, 4);
  c->have = true;
}
}  // namespace

void Diag::readVin() {
  VinCtx ctx;
  memset(&ctx, 0, sizeof ctx);
  uint8_t q[2] = {0x09, 0x02};
  int r = rqMulti(_obd, q, 2, vinCb, &ctx, T_STD);
  if (r <= 0 || !ctx.have) return;
  if (!ctx.can) {
    memcpy(ctx.v, ctx.k + 3, 17);
    ctx.v[17] = 0;
  }
  for (int i = 0; i < 17; i++)
    if ((unsigned char)ctx.v[i] < 0x20 || (unsigned char)ctx.v[i] > 0x7E) return;
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "info").str("k", "vin").str("v", ctx.v).end();
  _o.line(j.c_str());
}

void Diag::cmdInfo() {
  if (!ensureConn()) return;
  if (_main->supportsBmw()) {
    uint8_t q[2] = {0x1A, 0x80};
    int r = rq(_main, q, 2, T_STD);
    Json j(_jb, sizeof _jb);
    j.begin().str("t", "info").str("k", "ident");
    if (r > 0)
      j.hex("d", _rsp, r);
    else
      j.str("err", trText(r));
    j.end();
    _o.line(j.c_str());
  }
  if (_l.kmain && _main == _l.kmain) {
    uint8_t kb[2] = {_l.kmain->keyByte1(), _l.kmain->keyByte2()};
    Json j(_jb, sizeof _jb);
    j.begin().str("t", "info").str("k", "kb").hex("d", kb, 2).num("kp", _l.kmain->profileIndex()).end();
    _o.line(j.c_str());
  }
  emitObdSup();
  if (_obd) readVin();
}

// ------------------------------------------------------------------ RAW

static bool rawAllowed(uint8_t sid) {
  if (sid >= 0x01 && sid <= 0x0A) return true;  // OBD (inclusiv 04 = stergere coduri)
  switch (sid) {
    case 0x12:  // freeze frame (KWP)
    case 0x14:  // stergere erori
    case 0x17:  // freeze frame BMW
    case 0x18:  // citire erori
    case 0x19:
    case 0x1A:  // identificare
    case 0x21:  // citire dupa local ID
    case 0x22:  // citire dupa common ID
    case 0x23:  // citire memorie (doar citire)
    case 0x2C:  // bloc dinamic de valori
    case 0x3E:  // tester present
      return true;
    default:
      return false;
  }
}

void Diag::cmdRaw(char* a, bool expert, bool viaObd) {
  uint8_t q[255];
  int n = parseHex(a, q, sizeof q);
  if (n <= 0) {
    emitErr("raw", "hex invalid (ex: RAW 1A 80)");
    return;
  }
  if (!expert && !rawAllowed(q[0])) {
    emitErr("raw", "serviciu blocat ca masura de siguranta (scriere/rutina/reset); RAW! il permite");
    return;
  }
  if (!ensureConn()) return;
  IDiagTransport* t = viaObd ? _obd : _main;
  if (!t) {
    emitErr("raw", "legatura OBD indisponibila");
    return;
  }
  int r = rq(t, q, n, T_LONG);
  if (q[0] == 0x2C || q[0] == 0x18 || q[0] == 0x14 || q[0] == 0x17) invalidateBlock();
  Json j(_jb, sizeof _jb);
  j.begin().str("t", "raw").hex("q", q, n);
  if (r > 0)
    j.hex("r", _rsp, r);
  else
    j.str("e", trText(r));
  j.end();
  _o.line(j.c_str());
}

}  // namespace pdde
