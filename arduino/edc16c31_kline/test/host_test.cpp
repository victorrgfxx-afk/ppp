// host_test.cpp - teste pe PC pentru KLine/Obd cu ECU simulat
// g++ -std=c++17 -Wall -Wextra -Werror -I.. host_test.cpp ../KLine.cpp ../Obd.cpp -o host_test
#include <cmath>
#include <cstdio>
#include <cstring>
#include "sim_bus.h"
#include "../KLine.h"
#include "../Obd.h"

struct SimPort : KPort {
  SimBus& b;
  explicit SimPort(SimBus& bus) : b(bus) {}
  void begin(uint32_t baud) override { b.setBaud(baud); }
  void setTxLow(bool low) override { b.setTxLow(low); }
  void write(const uint8_t* d, size_t n) override { for (size_t i = 0; i < n; i++) b.writeByte(d[i]); }
  int read() override { return b.read(); }
  uint32_t ms() override { return (uint32_t)(b.t / 1000); }
  uint32_t us() override { return (uint32_t)b.t; }
  void delayUs(uint32_t u) override { b.t += u; }
  void idle() override { b.t += 1000; }
};

static int g_fail = 0, g_pass = 0;
#define CHECK(c) do { if (c) g_pass++; else { g_fail++; std::printf("  FAIL %s:%d  %s\n", __FILE__, __LINE__, #c); } } while (0)
#define CHECKF(a, b) CHECK(std::fabs((a) - (b)) < 0.01f)

static void noTimingViolations(const SimBus& s) {
  CHECK(s.p3Viol == 0);
  CHECK(s.p4Viol == 0);
  CHECK(s.w5Viol == 0);
}

static void testEcho() {
  std::puts("[echo]");
  SimBus s; SimPort p(s); KLine k(p);
  CHECK(k.echoTest(10400) == KErr::Ok);
  CHECK(k.echoTest(115200) == KErr::Ok);
  s.echo = false;
  CHECK(k.echoTest(10400) == KErr::NoEcho);
  s.echo = true; s.bmwFast = true;
  CHECK(k.connect(Proto::BmwFast, 0x12) == KErr::Ok);
  s.echo = false;
  KFrame f; const uint8_t r[] = {0x1A, 0x80};
  CHECK(k.request(r, 2, f) == KErr::NoEcho);
}

static void testBmwFast() {
  std::puts("[bmw-fast]");
  SimBus s; s.bmwFast = true; SimPort p(s); KLine k(p);
  CHECK(k.connect(Proto::BmwFast, 0x12) == KErr::Ok);
  CHECK(k.proto() == Proto::BmwFast);

  KFrame f;
  CHECK(bmwIdent(k, f) == KErr::Ok);
  CHECK(f.len == 40 && f.data[0] == 0x5A && f.data[1] == 0x80);
  CHECK(std::memcmp(&f.data[2], "7798250", 7) == 0);

  BmwDtc d[16]; uint8_t n = 0, rep = 0;
  CHECK(bmwReadDtc(k, d, 16, n, rep) == KErr::Ok);
  CHECK(n == 3 && rep == 3);
  CHECK(d[0].code == 0x4A0E && d[0].status == 0x24);
  CHECK(d[2].code == 0x2AAF && d[2].status == 0x20);

  CHECK(bmwReadDtc(k, d, 2, n, rep) == KErr::Ok);      // limitare la maxN
  CHECK(n == 2 && rep == 3);

  CHECK(bmwClearDtc(k) == KErr::Ok);
  CHECK(bmwReadDtc(k, d, 16, n, rep) == KErr::Ok);
  CHECK(n == 0 && rep == 0);
  noTimingViolations(s);
}

static void testFramesAndErrors() {
  std::puts("[cadre lungi / 78 / checksum / NRC]");
  SimBus s; s.bmwFast = true; SimPort p(s); KLine k(p);
  CHECK(k.connect(Proto::BmwFast, 0x12) == KErr::Ok);
  KFrame f;

  s.identLen = 100;                                    // octet de lungime separat
  CHECK(bmwIdent(k, f) == KErr::Ok && f.len == 100);
  s.identLen = 270;                                    // lungime pe 2 octeti (BMW-FAST)
  CHECK(bmwIdent(k, f) == KErr::Ok && f.len == 270 && f.data[269] != 0);
  s.identLen = 40;

  s.pending78 = 3;                                     // ECU raspunde 7F 1A 78 de 3 ori
  CHECK(bmwIdent(k, f) == KErr::Ok && f.data[0] == 0x5A);

  s.corruptNext = true;
  CHECK(bmwIdent(k, f) == KErr::BadChecksum);
  CHECK(bmwIdent(k, f) == KErr::Ok);

  const uint8_t bad[] = {0x31, 0x01};
  CHECK(k.request(bad, 2, f) == KErr::Negative && k.lastNrc() == 0x11);

  s.strictFF00 = true;                                 // fallback 14 FF FF -> 14 FF 00
  CHECK(bmwClearDtc(k) == KErr::Ok);
  CHECK(s.reqLog.back() == std::vector<uint8_t>({0x14, 0xFF, 0x00}));
  noTimingViolations(s);
}

static void testKwpPhys() {
  std::puts("[kwp2000 fast init]");
  SimBus s; s.kwpPhys = true; SimPort p(s); KLine k(p);
  CHECK(k.connect(Proto::BmwFast, 0x12) == KErr::Timeout);   // ECU-ul nu vorbeste BMW-FAST
  CHECK(k.connect(Proto::Kwp2000, 0x12) == KErr::Ok);
  CHECK(s.initOk == 1 && s.wakeBad == 0);
  CHECK(k.keyBytes()[0] == 0xEF && k.keyBytes()[1] == 0x8F);
  CHECK(k.responder() == 0x12);

  BmwDtc d[16]; uint8_t n = 0, rep = 0;
  CHECK(bmwReadDtc(k, d, 16, n, rep) == KErr::Ok && n == 3);

  // keep-alive: 4.5 s fara cereri; tick() trebuie sa tina sesiunea (P3max = 5 s)
  for (int i = 0; i < 4500; i++) { p.idle(); k.tick(); }
  CHECK(s.keepalives >= 2);
  CHECK(k.connected());
  for (int i = 0; i < 3000; i++) { p.idle(); k.tick(); }
  CHECK(bmwReadDtc(k, d, 16, n, rep) == KErr::Ok && n == 3);

  // fara keep-alive sesiunea expira in ECU
  for (int i = 0; i < 6000; i++) p.idle();
  CHECK(bmwReadDtc(k, d, 16, n, rep) == KErr::Timeout);

  k.disconnect();
  CHECK(k.connect(Proto::Kwp2000, 0x12) == KErr::Ok);       // re-init dupa W5
  CHECK(s.initOk == 2);
  noTimingViolations(s);
}

static void testObd() {
  std::puts("[iso 14230-4 obd]");
  SimBus s; s.obdFunc = true; s.addr = 0x10; SimPort p(s); KLine k(p);
  CHECK(k.connect(Proto::ObdKwp, 0x12) == KErr::Ok);
  CHECK(k.responder() == 0x10);

  uint8_t bm[32];
  CHECK(obdReadSupport(k, bm) == KErr::Ok);
  CHECK(obdSupported(bm, 0x0C) && obdSupported(bm, 0x05) && obdSupported(bm, 0x23));
  CHECK(obdSupported(bm, 0x42) && obdSupported(bm, 0x5E));
  CHECK(!obdSupported(bm, 0x0E) && !obdSupported(bm, 0x60));

  float v = 0;
  CHECK(obdReadValue(k, *pidFind(0x0C), v) == KErr::Ok); CHECKF(v, 800.0f);
  CHECK(obdReadValue(k, *pidFind(0x05), v) == KErr::Ok); CHECKF(v, 85.0f);
  CHECK(obdReadValue(k, *pidFind(0x0F), v) == KErr::Ok); CHECKF(v, 30.0f);
  CHECK(obdReadValue(k, *pidFind(0x10), v) == KErr::Ok); CHECKF(v, 5.0f);
  CHECK(obdReadValue(k, *pidFind(0x23), v) == KErr::Ok); CHECKF(v, 1000.0f);
  CHECK(obdReadValue(k, *pidFind(0x42), v) == KErr::Ok); CHECKF(v, 14.19f);

  bool mil = false; uint8_t cnt = 0;
  CHECK(obdMilStatus(k, mil, cnt) == KErr::Ok && mil && cnt == 4);

  uint16_t c[32]; uint8_t n = 0;
  CHECK(obdReadDtc(k, 0x03, c, 32, n) == KErr::Ok);         // 4 erori -> 2 cadre
  CHECK(n == 4 && c[0] == 0x0101 && c[3] == 0x0670);
  CHECK(obdReadDtc(k, 0x07, c, 32, n) == KErr::Ok && n == 1 && c[0] == 0x0234);
  char str[6];
  dtcToStr(0x0101, str); CHECK(!std::strcmp(str, "P0101"));
  dtcToStr(0x4123, str); CHECK(!std::strcmp(str, "C0123"));
  dtcToStr(0x9ABC, str); CHECK(!std::strcmp(str, "B1ABC"));
  dtcToStr(0xC001, str); CHECK(!std::strcmp(str, "U0001"));

  CHECK(obdClearDtc(k) == KErr::Ok);
  CHECK(obdReadDtc(k, 0x03, c, 32, n) == KErr::Ok && n == 0);

  for (int i = 0; i < 4500; i++) { p.idle(); k.tick(); }   // keep-alive cu 01 00
  CHECK(k.connected());
  CHECK(obdReadValue(k, *pidFind(0x0C), v) == KErr::Ok);
  noTimingViolations(s);
}

static void testScan() {
  std::puts("[scan]");
  { SimBus s; s.bmwFast = true; SimPort p(s); KLine k(p); CHECK(k.scan(0x12) == Proto::BmwFast); }
  { SimBus s; s.kwpPhys = true; SimPort p(s); KLine k(p); CHECK(k.scan(0x12) == Proto::Kwp2000); noTimingViolations(s); }
  { SimBus s; s.obdFunc = true; SimPort p(s); KLine k(p); CHECK(k.scan(0x12) == Proto::ObdKwp); noTimingViolations(s); }
  { SimBus s; SimPort p(s); KLine k(p); CHECK(k.scan(0x12) == Proto::None); }   // nimic conectat
  { SimBus s; s.kwpPhys = true; s.addr = 0x13; SimPort p(s); KLine k(p); CHECK(k.scan(0x12) == Proto::None); }
}

int main() {
  testEcho();
  testBmwFast();
  testFramesAndErrors();
  testKwpPhys();
  testObd();
  testScan();
  std::printf("\n%d verificari OK, %d esuate\n", g_pass, g_fail);
  return g_fail ? 1 : 0;
}
