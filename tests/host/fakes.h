// Simulatoare pentru testarea pe PC a logicii de protocol (fara ESP32 si fara masina).
// FakeKLine imita la nivel de octet: transceiverul L9637D (ecou), UART-ul (baud/paritate),
// si un DDE cu una sau mai multe "personalitati" de protocol (KWP2000*, BMW-FAST, fast-init, 5-baud).
#pragma once
#include <stdint.h>
#include <string.h>

#include <algorithm>
#include <deque>
#include <string>
#include <vector>

#include "diag.h"
#include "ecusim.h"
#include "hal.h"

namespace fake {

using namespace pdde;

struct Clock : public IClock {
  uint64_t us = 5000000;  // pornim de la 5 s
  uint32_t ms() override { return (uint32_t)(us / 1000); }
  void delayMs(uint32_t m) override { us += (uint64_t)m * 1000; }
  void delayUs(uint32_t u) override { us += u; }
};

struct Persona {
  bool kwpStar = false;
  uint32_t kwpBaud = 10400;
  bool isoNoInit = false;
  uint32_t isoBaud = 10400;
  bool fastInit = false;      // ISO 14230 fast init (fizic 0x12 sau functional 0x33)
  bool slowInit = false;      // 5 baud la 0x33
  uint8_t kb1 = 0x94, kb2 = 0x94;
  bool obdOnBmw = true;       // serviciile OBD raspund si pe legatura BMW (KWP*/ISO fizic)
  bool sessionBlocksKwp = false;  // cat timp sesiunea ISO e activa, cadrele KWP* sunt ignorate
  uint32_t minGapUs = 0;      // ECU cere pauza minima intre octetii testerului (P4)
  uint32_t minP3Us = 0;       // ECU ignora cererile venite prea repede dupa raspunsul sau (P3min)
};

class FakeKLine : public IByteLink {
 public:
  FakeKLine(Clock& c, EcuSim& s) : _c(c), _s(s) {}

  Persona p;
  bool echo = true, stuckLow = false, noLoop = false;
  int corruptNext = 0, busyNext = 0;
  bool pendingOnClear = false;
  int validFrames = 0, ignoredFrames = 0, startComms = 0, stopComms = 0, slowInits = 0;

  void begin(uint32_t baud, bool even) override {
    _on = true;
    _baud = baud;
    _even = even;
    dropBefore(_c.us);
    detectInit();
    _tx.clear();
  }
  void end() override {
    _on = false;
    if (_txLevel != 1) mark(1);
    _txLevel = 1;
  }
  void setTx(bool h) override {
    if ((int)h != _txLevel) mark(h ? 1 : 0);
    _txLevel = h ? 1 : 0;
  }
  int rxLevel() override {
    if (stuckLow) return 0;
    if (noLoop) return 1;
    return _txLevel;
  }
  void write(const uint8_t* d, size_t n) override {
    uint64_t t = std::max(_c.us, _txBusy);
    uint64_t bt = byteUs(_baud, _even);
    for (size_t i = 0; i < n; i++) {
      uint64_t end = t + bt;
      if (echo && !noLoop && !stuckLow) push(end, d[i]);
      ecuRx(d[i], t, end);
      t = end;
    }
    _txBusy = t;
  }
  void flush() override {
    if (_txBusy > _c.us) _c.us = _txBusy;
  }
  int read(uint32_t timeoutMs) override {
    uint64_t deadline = _c.us + (uint64_t)timeoutMs * 1000;
    if (_on && !_rxq.empty() && _rxq.front().t <= deadline) {
      if (_rxq.front().t > _c.us) _c.us = _rxq.front().t;
      int b = _rxq.front().b;
      _rxq.pop_front();
      return b;
    }
    _c.us = deadline;
    return -1;
  }
  void clearInput() override { dropBefore(_c.us); }

  bool sessionActive() const { return _sess != 0 && (_c.us < _sessLast || _c.us - _sessLast < 5000000ull); }

 private:
  struct RB {
    uint64_t t;
    int b;
  };
  static uint64_t byteUs(uint32_t baud, bool even) { return (uint64_t)((even ? 11 : 10) * 1000000ull / baud); }
  void push(uint64_t t, int b) {
    RB x{t, b};
    auto it = std::upper_bound(_rxq.begin(), _rxq.end(), x, [](const RB& a, const RB& b2) { return a.t < b2.t; });
    _rxq.insert(it, x);
  }
  void dropBefore(uint64_t t) {
    while (!_rxq.empty() && _rxq.front().t <= t) _rxq.pop_front();
  }
  void mark(int lv) { _tx.push_back({_c.us, lv}); }
  int levelAt(uint64_t t) const {
    int lv = 1;
    for (auto& e : _tx)
      if (e.t <= t) lv = e.b;
    return lv;
  }

  // --- detectie init (analizeaza tranzitiile pinului TX cat timp UART-ul a fost oprit)
  void detectInit() {
    if (_tx.size() < 2) return;
    // fast init: ultimul front cazator + front crescator dupa ~25 ms
    for (int i = (int)_tx.size() - 2; i >= 0; i--) {
      if (_tx[i].b == 0 && _tx[i + 1].b == 1) {
        uint64_t low = _tx[i + 1].t - _tx[i].t;
        if (i + 2 == (int)_tx.size() && low >= 23000 && low <= 27000 && p.fastInit) {
          _wakeAt = _tx[i + 1].t;
          return;
        }
        break;
      }
    }
    // 5 baud: primul front cazator, apoi celule de 200 ms
    for (size_t i = 0; i < _tx.size(); i++) {
      if (_tx[i].b != 0) continue;
      uint64_t tf = _tx[i].t;
      if (_c.us < tf + 1790000ull) return;
      uint8_t a = 0;
      for (int bit = 0; bit < 8; bit++)
        if (levelAt(tf + 300000ull + 200000ull * bit)) a |= (uint8_t)(1 << bit);
      if (levelAt(tf + 100000ull) != 0) return;
      if (a == 0x33 && p.slowInit) {
        slowInits++;
        uint64_t t0 = tf + 2000000ull + 60000ull;
        uint64_t bt = byteUs(10400, false);
        push(t0 + bt, 0x55);
        push(t0 + bt * 2 + 10000, p.kb1);
        push(t0 + bt * 3 + 20000, p.kb2);
        _slowPending = true;
        _ecuBuf.clear();
      }
      return;
    }
  }

  // --- partea de ECU
  bool ecuListens(uint32_t& baud, bool& even) const {
    bool waking = _wakeAt && _c.us < _wakeAt + 100000ull;
    if (sessionActive() || waking || _slowPending) {
      baud = 10400;
      even = false;
      if (sessionActive() && p.kwpStar && !p.sessionBlocksKwp && _even) {  // KWP* in paralel
        baud = p.kwpBaud;
        even = true;
      }
      return true;
    }
    if (p.kwpStar) {
      baud = p.kwpBaud;
      even = true;
      return true;
    }
    if (p.isoNoInit) {
      baud = p.isoBaud;
      even = false;
      return true;
    }
    return false;
  }

  void ecuRx(uint8_t b, uint64_t start, uint64_t end) {
    uint32_t baud;
    bool even;
    bool ok = ecuListens(baud, even) && baud == _baud && even == _even && _on;
    if (_slowPending) {
      if (ok && b == (uint8_t)~p.kb2) {
        uint64_t bt = byteUs(10400, false);
        push(end + 30000 + bt, 0xCC);
        _sess = p.kb2 == 0x8F ? 2 : 3;  // 2 = ISO functional, 3 = ISO 9141
        _sessLast = end + 30000 + bt;
      }
      _slowPending = false;
      return;
    }
    if (!_ecuBuf.empty() && start - _lastByteEnd > 30000) _ecuBuf.clear();  // pauza > P1/P4 max: cadru nou
    if (!ok) {
      _ecuBuf.clear();
      _garbage = true;
      _lastByteEnd = end;
      return;
    }
    if (!_ecuBuf.empty()) {
      uint64_t gap = start - _lastByteEnd;
      if (gap < p.minGapUs) _tooFast = true;
    } else {
      _tooFast = p.minP3Us && start < _lastEcuTx + p.minP3Us;
      _frameStart = start;
    }
    _ecuBuf.push_back(b);
    _lastByteEnd = end;
    tryFrame(end);
  }

  static uint8_t sumAdd(const uint8_t* d, size_t n) {
    uint8_t s = 0;
    for (size_t i = 0; i < n; i++) s = (uint8_t)(s + d[i]);
    return s;
  }
  static uint8_t sumXor(const uint8_t* d, size_t n) {
    uint8_t s = 0;
    for (size_t i = 0; i < n; i++) s ^= d[i];
    return s;
  }

  void tryFrame(uint64_t end) {
    std::vector<uint8_t>& f = _ecuBuf;
    if (_wakeAt && _frameStart > _wakeAt + 100000ull) _wakeAt = 0;
    bool isoMode = sessionActive() || _wakeAt || (!p.kwpStar && p.isoNoInit);
    bool kwpMode = p.kwpStar && _even;
    if (kwpMode) {
      if (f.size() < 4) return;
      size_t total = 4 + f[3] + 1;
      if (f.size() < total) return;
      bool good = f[0] == 0xB8 && sumXor(f.data(), total - 1) == f[total - 1] && f[1] == 0x12 && f[2] == 0xF1;
      std::vector<uint8_t> pl(f.begin() + 4, f.begin() + 4 + f[3]);
      f.clear();
      if (sessionActive() && p.sessionBlocksKwp) good = false;
      if (!good || _tooFast) {
        ignoredFrames++;
        return;
      }
      handle(pl, end, 'K', 0x12);
      return;
    }
    if (_sess == 3 && sessionActive()) {  // ISO 9141: fara lungime
      if (f.size() < 5) return;
      if (f[0] != 0x68 || f[1] != 0x6A || f[2] != 0xF1) {
        f.clear();
        ignoredFrames++;
        return;
      }
      if (sumAdd(f.data(), f.size() - 1) != f.back()) return;  // poate mai vin octeti
      std::vector<uint8_t> pl(f.begin() + 3, f.end() - 1);
      f.clear();
      handle(pl, end, '9', 0x33);
      return;
    }
    if (!isoMode) {
      f.clear();
      return;
    }
    uint8_t fmt = f[0];
    size_t L = fmt & 0x3F;
    bool addr = (fmt & 0xC0) != 0;
    size_t hdr = 1 + (addr ? 2 : 0) + (L == 0 ? 1 : 0);
    if (f.size() < hdr) return;
    size_t len = L ? L : f[hdr - 1];
    size_t total = hdr + len + 1;
    if (f.size() < total) return;
    bool good = sumAdd(f.data(), total - 1) == f[total - 1] && addr && f[2] == 0xF1;
    uint8_t tgt = f[1];
    bool func = (fmt & 0xC0) == 0xC0;
    std::vector<uint8_t> pl(f.begin() + hdr, f.begin() + hdr + len);
    f.clear();
    if (!good || _tooFast || (func && tgt != 0x33) || (!func && tgt != 0x12)) {
      ignoredFrames++;
      return;
    }
    if (_wakeAt) {
      uint64_t wake = _wakeAt;
      _wakeAt = 0;
      bool timing = _frameStart >= wake + 15000 && _frameStart <= wake + 60000;
      if (!timing || pl.size() != 1 || pl[0] != 0x81) {
        ignoredFrames++;
        return;
      }
      startComms++;
      _sess = func ? 2 : 1;  // 1 = ISO fizic
      _sessLast = end;
      std::vector<uint8_t> r = {0xC1, 0xEF, 0x8F};
      sendIso(r, end + 30000);
      return;
    }
    if (!sessionActive() && !p.isoNoInit) {
      ignoredFrames++;
      return;
    }
    handle(pl, end, func ? 'F' : 'I', tgt);
  }

  void sendFramed(const std::vector<uint8_t>& pl, uint64_t at, char kind) {
    std::vector<uint8_t> f;
    if (kind == 'K') {
      f = {0xB8, 0xF1, 0x12, (uint8_t)pl.size()};
      f.insert(f.end(), pl.begin(), pl.end());
      f.push_back(sumXor(f.data(), f.size()));
    } else if (kind == '9') {
      f = {0x48, 0x6B, 0x12};
      f.insert(f.end(), pl.begin(), pl.end());
      f.push_back(sumAdd(f.data(), f.size()));
    } else {
      if (pl.size() <= 63) {
        f = {(uint8_t)(0x80 | pl.size()), 0xF1, 0x12};
      } else {
        f = {0x80, 0xF1, 0x12, (uint8_t)pl.size()};
      }
      f.insert(f.end(), pl.begin(), pl.end());
      f.push_back(sumAdd(f.data(), f.size()));
    }
    if (corruptNext > 0) {
      corruptNext--;
      f.back() ^= 0x5A;
    }
    uint32_t baud = kind == 'K' ? p.kwpBaud : (sessionActive() ? 10400 : p.isoBaud);
    uint64_t bt = byteUs(baud, kind == 'K');
    uint64_t t = at;
    for (uint8_t b : f) {
      t += bt;
      push(t, b);
      t += 1000;  // P1 ~1 ms
    }
    _lastEcuTx = t;
    if (_sess) _sessLast = t;
  }
  void sendIso(const std::vector<uint8_t>& pl, uint64_t at) { sendFramed(pl, at, 'I'); }

  void handle(const std::vector<uint8_t>& q, uint64_t end, char kind, uint8_t tgt) {
    validFrames++;
    if (_sess) _sessLast = end;
    uint64_t at = end + 30000;  // P2
    uint8_t sid = q.empty() ? 0 : q[0];
    if (sid == 0x82 && _sess) {
      stopComms++;
      sendFramed({0xC2}, at, kind);
      _sess = 0;
      return;
    }
    if (busyNext > 0) {
      busyNext--;
      sendFramed({0x7F, sid, 0x21}, at, kind);
      return;
    }
    bool obdSvc = sid >= 0x01 && sid <= 0x0A;
    if ((kind == 'K' || (kind == 'I' && tgt == 0x12)) && obdSvc && !p.obdOnBmw) {
      sendFramed({0x7F, sid, 0x11}, at, kind);
      return;
    }
    if ((kind == 'F' || kind == '9') && !obdSvc && sid != 0x3E) {
      sendFramed({0x7F, sid, 0x11}, at, kind);
      return;
    }
    if (sid == 0x14 && pendingOnClear) {
      sendFramed({0x7F, 0x14, 0x78}, at, kind);
      at += 400000;
    }
    struct Ctx {
      FakeKLine* self;
      uint64_t at;
      char kind;
    } ctx{this, at, kind};
    _s.handleMulti(
        q.data(), (int)q.size(),
        [](void* c, const uint8_t* p2, int n) {
          Ctx* x = (Ctx*)c;
          x->self->sendFramed(std::vector<uint8_t>(p2, p2 + n), x->at, x->kind);
          x->at = x->self->_lastEcuTx + 30000;
        },
        &ctx);
  }

  Clock& _c;
  EcuSim& _s;
  bool _on = false;
  uint32_t _baud = 10400;
  bool _even = false;
  int _txLevel = 1;
  uint64_t _txBusy = 0;
  std::deque<RB> _rxq;
  std::vector<RB> _tx;
  std::vector<uint8_t> _ecuBuf;
  uint64_t _lastByteEnd = 0, _frameStart = 0, _lastEcuTx = 0;
  bool _garbage = false, _tooFast = false;
  uint64_t _wakeAt = 0;
  bool _slowPending = false;
  int _sess = 0;
  uint64_t _sessLast = 0;
};

// --- CAN: DDE pe 0x612, tester pe 0x6F1, ISO-TP cu octet de adresa
class FakeCan : public ICanPort {
 public:
  FakeCan(Clock& c, EcuSim& s) : _c(c), _s(s) {}
  bool pendingOnClear = false;
  bool started = false;
  int framesFromTester = 0;

  bool start() override {
    started = true;
    _q.clear();
    return true;
  }
  void stop() override { started = false; }
  bool send(uint32_t id, const uint8_t* d, uint8_t len) override {
    if (!started || id != 0x6F1 || len < 2 || d[0] != 0x12) return started;
    framesFromTester++;
    uint8_t pci = d[1] >> 4;
    uint64_t t = _c.us + 300;
    if (pci == 0) {
      int n = d[1] & 0x0F;
      process(std::vector<uint8_t>(d + 2, d + 2 + n), t);
    } else if (pci == 1) {
      _total = ((d[1] & 0x0F) << 8) | d[2];
      _req.assign(d + 3, d + 8);
      _sn = 1;
      uint8_t fc[8] = {0xF1, 0x30, 0x00, 0x00, 0, 0, 0, 0};
      push(t, fc);
    } else if (pci == 2) {
      if ((d[1] & 0x0F) != (_sn & 0x0F)) return true;
      _sn++;
      int k = std::min<int>(6, _total - (int)_req.size());
      _req.insert(_req.end(), d + 2, d + 2 + k);
      if ((int)_req.size() >= _total) process(_req, t);
    } else if (pci == 3 && !_rsp.empty()) {
      uint64_t tt = t;
      uint8_t sn = 1;
      while (_rpos < (int)_rsp.size()) {
        uint8_t f[8] = {0xF1, (uint8_t)(0x20 | (sn & 0x0F)), 0, 0, 0, 0, 0, 0};
        int k = std::min<int>(6, (int)_rsp.size() - _rpos);
        memcpy(f + 2, _rsp.data() + _rpos, (size_t)k);
        _rpos += k;
        sn++;
        tt += 500;
        push(tt, f);
      }
      _rsp.clear();
    }
    return true;
  }
  bool recv(uint32_t* id, uint8_t* d, uint8_t* len, uint32_t timeoutMs) override {
    uint64_t deadline = _c.us + (uint64_t)timeoutMs * 1000;
    if (!_q.empty() && _q.front().t <= deadline) {
      if (_q.front().t > _c.us) _c.us = _q.front().t;
      *id = 0x612;
      memcpy(d, _q.front().d, 8);
      *len = 8;
      _q.pop_front();
      return true;
    }
    _c.us = deadline;
    return false;
  }

 private:
  struct F {
    uint64_t t;
    uint8_t d[8];
  };
  void push(uint64_t t, const uint8_t* d) {
    F f;
    f.t = t;
    memcpy(f.d, d, 8);
    _q.push_back(f);
  }
  void sendPayload(const std::vector<uint8_t>& r, uint64_t t) {
    if (r.size() <= 6) {
      uint8_t f[8] = {0xF1, (uint8_t)r.size(), 0, 0, 0, 0, 0, 0};
      memcpy(f + 2, r.data(), r.size());
      push(t, f);
      return;
    }
    uint8_t f[8] = {0xF1, (uint8_t)(0x10 | (r.size() >> 8)), (uint8_t)r.size(), r[0], r[1], r[2], r[3], r[4]};
    push(t, f);
    _rsp = r;
    _rpos = 5;
  }
  void process(const std::vector<uint8_t>& q, uint64_t t) {
    if (!q.empty() && q[0] == 0x14 && pendingOnClear) {
      sendPayload({0x7F, 0x14, 0x78}, t + 2000);
      t += 300000;
    }
    uint8_t r[300];
    int n = _s.handle(q.data(), (int)q.size(), r, sizeof r);
    if (n > 0) sendPayload(std::vector<uint8_t>(r, r + n), t + 5000);
  }
  Clock& _c;
  EcuSim& _s;
  std::deque<F> _q;
  std::vector<uint8_t> _req, _rsp;
  int _total = 0, _rpos = 0;
  uint8_t _sn = 1;
};

struct CaptureOut : public IOut {
  std::vector<std::string> lines;
  bool echo = false;
  void line(const char* s) override {
    lines.push_back(s);
    if (echo) printf("    > %s\n", s);
  }
  int count(const char* needle) const {
    int n = 0;
    for (auto& l : lines)
      if (l.find(needle) != std::string::npos) n++;
    return n;
  }
  std::string last(const char* needle) const {
    for (auto it = lines.rbegin(); it != lines.rend(); ++it)
      if (it->find(needle) != std::string::npos) return *it;
    return "";
  }
  void clear() { lines.clear(); }
};

struct PrintLog : public ILog {
  bool quiet = true;
  std::vector<std::string> msgs;
  void log(char l, const char* m) override {
    msgs.push_back(std::string(1, l) + ":" + m);
    if (!quiet) printf("    [%c] %s\n", l, m);
  }
};

}  // namespace fake
