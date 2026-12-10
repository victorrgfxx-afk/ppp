// sim_bus.h - linie K simulata + ECU simulat (pentru teste pe PC, fara hardware)
// Modeleaza: ecoul L9637D, timpul fiecarui octet la baud-ul curent, fast init
// (W5 >= 300 ms, 25 ms jos / 25 ms sus), P2 = 30 ms, P3min = 55 ms, P4min = 5 ms,
// expirarea sesiunii KWP dupa 5 s, NRC 0x78, cadre lungi BMW-FAST.
#pragma once
#include <cstdint>
#include <cstdio>
#include <deque>
#include <string>
#include <utility>
#include <vector>

struct SimBus {
  // ---------------- configurare ECU ----------------
  bool echo = true;          // L9637D intoarce pe RX ce emite
  bool bmwFast = false;      // raspunde BMW-FAST la 115200, fara init
  bool kwpPhys = false;      // accepta fast init fizic la 10400
  bool obdFunc = false;      // accepta fast init functional 0x33 la 10400
  bool obdServices = true;   // raspunde la serviciile OBD 01/03/04/07
  uint8_t addr = 0x12;
  bool strictFF00 = false;   // 14 FF FF -> NRC 0x12 (accepta doar 14 FF 00)
  int pending78 = 0;         // cate raspunsuri 7F xx 78 inainte de cel pozitiv
  bool corruptNext = false;  // urmatorul cadru are checksum gresit
  int identLen = 40;
  std::vector<std::pair<uint16_t, uint8_t>> bmwDtcs = {{0x4A0E, 0x24}, {0x4B91, 0x64}, {0x2AAF, 0x20}};
  std::vector<uint16_t> obdDtcs = {0x0101, 0x0401, 0x2263, 0x0670};
  std::vector<uint16_t> obdPending = {0x0234};

  // ---------------- stare ----------------
  uint64_t t = 0;            // timp simulat (us)
  uint32_t baud = 0;
  struct RxB { uint64_t at; uint8_t b; };
  std::deque<RxB> rx;
  bool txLow = false, w5ok = true, wakeArmed = false;
  uint64_t lowStart = 0, highStart = 0;
  uint64_t lastLine = 0;        // sfarsitul ultimei activitati pe linie
  uint64_t lastRespEnd = 0;
  uint64_t lastTesterEnd = 0;
  uint64_t frameStart = 0;
  bool frameP4Bad = false;
  bool session = false;
  uint64_t sessionLast = 0;
  std::vector<uint8_t> in;

  // ---------------- statistici ----------------
  int p3Viol = 0, p4Viol = 0, w5Viol = 0, wakeBad = 0, initOk = 0, requests = 0, keepalives = 0;
  std::vector<std::vector<uint8_t>> reqLog;

  uint64_t byteUs() const { return baud ? (10000000ull / baud) : 1000; }

  void setBaud(uint32_t b) { baud = b; rx.clear(); in.clear(); }

  void setTxLow(bool low) {
    if (low && !txLow) {
      lowStart = t;
      w5ok = (t - lastLine) >= 300000;
      if (!w5ok) w5Viol++;
      txLow = true;
    } else if (!low && txLow) {
      txLow = false;
      uint64_t d = t - lowStart;
      wakeArmed = w5ok && d >= 24000 && d <= 26000;
      if (!wakeArmed) wakeBad++;
      highStart = t;
      lastLine = t;
      if (echo) rx.push_back({t, 0x00});       // ecoul impulsului (break)
      in.clear();
    }
  }

  int read() {
    if (!rx.empty() && rx.front().at <= t) { int b = rx.front().b; rx.pop_front(); return b; }
    return -1;
  }

  bool listening() const {
    return (baud == 115200 && bmwFast) || (baud == 10400 && (kwpPhys || obdFunc));
  }

  void writeByte(uint8_t b) {
    const uint64_t start = t;
    const bool p4bad = baud == 10400 && !in.empty() && start - lastTesterEnd < 5000;
    t += byteUs();
    lastTesterEnd = t;
    lastLine = t;
    if (echo) rx.push_back({t, b});
    if (!listening()) return;
    if (in.empty()) { frameStart = start; frameP4Bad = false; }
    if (p4bad) frameP4Bad = true;
    in.push_back(b);
    tryParse();
  }

  void tryParse() {
    if (in.size() < 3) return;
    const uint8_t fmt = in[0];
    if ((fmt & 0xC0) == 0) { in.clear(); return; }
    size_t len = fmt & 0x3F, hdr = 3;
    if (len == 0) { if (in.size() < 4) return; len = in[3]; hdr = 4; }
    if (in.size() < hdr + len + 1) return;
    uint8_t cs = 0;
    for (size_t i = 0; i < hdr + len; i++) cs += in[i];
    std::vector<uint8_t> data(in.begin() + hdr, in.begin() + hdr + len);
    const uint8_t tgt = in[1];
    const bool ok = (cs == in[hdr + len]);
    in.clear();
    if (ok && frameP4Bad) { p4Viol++; return; }   // ECU strict: respinge cadrul
    if (ok) handle(fmt, tgt, data);
  }

  // ------------- programarea raspunsurilor (cu timpi reali pe linie) -------------
  void schedule(const std::vector<std::vector<uint8_t>>& frames, uint64_t gapFirst = 30000) {
    uint64_t at = t + gapFirst;
    for (size_t fi = 0; fi < frames.size(); fi++) {
      const auto& d = frames[fi];
      std::vector<uint8_t> f;
      if (d.size() <= 63) { f = {(uint8_t)(0x80 | d.size()), 0xF1, addr}; }
      else if (d.size() <= 255) { f = {0x80, 0xF1, addr, (uint8_t)d.size()}; }
      else { f = {0x80, 0xF1, addr, 0x00, (uint8_t)(d.size() >> 8), (uint8_t)d.size()}; }
      f.insert(f.end(), d.begin(), d.end());
      uint8_t cs = 0;
      for (uint8_t b : f) cs += b;
      if (corruptNext) { cs ^= 0x5A; corruptNext = false; }
      f.push_back(cs);
      for (size_t i = 0; i < f.size(); i++) {
        at += byteUs() + (i ? 500 : 0);         // P1 = 0.5 ms intre octeti
        rx.push_back({at, f[i]});
      }
      lastRespEnd = at;
      if (fi + 1 < frames.size()) at += (frames[fi][0] == 0x7F && frames[fi].size() == 3 && frames[fi][2] == 0x78) ? 300000 : 30000;
    }
    lastLine = lastRespEnd;
    sessionLast = lastRespEnd;
  }

  static void put16(std::vector<uint8_t>& v, uint16_t x) { v.push_back((uint8_t)(x >> 8)); v.push_back((uint8_t)x); }

  void dtcFrames(uint8_t sid, const std::vector<uint16_t>& list, std::vector<std::vector<uint8_t>>& out) {
    size_t i = 0;
    do {
      std::vector<uint8_t> f = {(uint8_t)(sid + 0x40)};
      for (int k = 0; k < 3; k++, i++) put16(f, i < list.size() ? list[i] : 0);
      out.push_back(f);
    } while (i < list.size());
  }

  bool obdPid(uint8_t pid, std::vector<uint8_t>& r) {
    r = {0x41, pid};
    switch (pid) {
      case 0x00: r.insert(r.end(), {0x98, 0x3B, 0x80, 0x11}); return true;  // 01 04 05 0B 0C 0D 0F 10 11 1C 20
      case 0x20: r.insert(r.end(), {0xA0, 0x10, 0xA0, 0x01}); return true;  // 21 23 2C 31 33 40
      case 0x40: r.insert(r.end(), {0x44, 0x80, 0x00, 0x14}); return true;  // 42 46 49 5C 5E
      case 0x01: r.insert(r.end(), {(uint8_t)(0x80 | obdDtcs.size()), 0x07, 0x65, 0x00}); return true;
      case 0x0C: r.insert(r.end(), {0x0C, 0x80}); return true;   // 800 rpm
      case 0x05: r.push_back(0x7D); return true;                // 85 C
      case 0x0F: r.push_back(0x46); return true;                // 30 C
      case 0x0B: r.push_back(0x65); return true;                // 101 kPa
      case 0x33: r.push_back(0x63); return true;                // 99 kPa
      case 0x10: r.insert(r.end(), {0x01, 0xF4}); return true;  // 5.00 g/s
      case 0x23: r.insert(r.end(), {0x27, 0x10}); return true;  // 10000*10 kPa = 1000 bar
      case 0x42: r.insert(r.end(), {0x37, 0x6E}); return true;  // 14.19 V
      case 0x04: case 0x11: case 0x2C: case 0x49: case 0x0D: case 0x46: case 0x5C:
        r.push_back(0x40); return true;
      case 0x1C: r.push_back(0x06); return true;
      case 0x21: case 0x31: case 0x5E: r.insert(r.end(), {0x00, 0x64}); return true;
      default: return false;
    }
  }

  void handle(uint8_t fmt, uint8_t tgt, const std::vector<uint8_t>& d) {
    const bool functional = (fmt & 0xC0) == 0xC0;
    const bool addressed = functional ? (tgt == 0x33 && obdFunc) : (tgt == addr && (bmwFast || kwpPhys));
    if (!addressed || d.empty()) return;
    if (lastRespEnd && frameStart - lastRespEnd < 55000) { p3Viol++; return; }   // ECU strict

    if (baud == 10400) {
      if (d[0] == 0x81) {
        const uint64_t hi = frameStart - highStart;
        if (!wakeArmed || hi < 24000 || hi > 27000) { wakeArmed = false; return; }
        if (functional && !obdFunc) return;
        if (!functional && !kwpPhys) return;
        wakeArmed = false;
        session = true;
        initOk++;
        schedule({{0xC1, 0xEF, 0x8F}}, 25000);
        return;
      }
      wakeArmed = false;
      if (session && frameStart - sessionLast > 5000000) session = false;     // P3max expirat
      if (!session) return;
    }

    requests++;
    reqLog.push_back(d);
    std::vector<std::vector<uint8_t>> out;
    const uint8_t sid = d[0];
    for (int i = 0; i < pending78; i++) out.push_back({0x7F, sid, 0x78});
    pending78 = 0;

    auto neg = [&](uint8_t nrc) { out.push_back({0x7F, sid, nrc}); };
    switch (sid) {
      case 0x1A: {
        std::vector<uint8_t> r = {0x5A, 0x80};
        const char* txt = "7798250 DDE6.0 EDC16C31 SIM ";
        for (int i = 0; (int)r.size() < identLen; i++) r.push_back((uint8_t)txt[i % 28]);
        out.push_back(r);
        break;
      }
      case 0x18: {
        if (d.size() != 4 || d[1] != 0x02) { neg(0x12); break; }
        std::vector<uint8_t> r = {0x58, (uint8_t)bmwDtcs.size()};
        for (auto& x : bmwDtcs) { put16(r, x.first); r.push_back(x.second); }
        out.push_back(r);
        break;
      }
      case 0x14: {
        if (d.size() != 3) { neg(0x12); break; }
        if (strictFF00 && !(d[1] == 0xFF && d[2] == 0x00)) { neg(0x12); break; }
        bmwDtcs.clear();
        out.push_back({0x54, d[1], d[2]});
        break;
      }
      case 0x3E: keepalives++; out.push_back({0x7E}); break;
      case 0x82: out.push_back({0xC2}); session = false; break;
      case 0x01: {
        if (!obdServices || d.size() != 2) { neg(0x11); break; }
        if (d[1] == 0x00) keepalives++;
        std::vector<uint8_t> r;
        if (obdPid(d[1], r)) out.push_back(r); else neg(0x12);
        break;
      }
      case 0x03: if (!obdServices) { neg(0x11); break; } dtcFrames(0x03, obdDtcs, out); break;
      case 0x07: if (!obdServices) { neg(0x11); break; } dtcFrames(0x07, obdPending, out); break;
      case 0x04: if (!obdServices) { neg(0x11); break; } obdDtcs.clear(); obdPending.clear(); out.push_back({0x44}); break;
      default: neg(0x11); break;
    }
    schedule(out);
  }
};
