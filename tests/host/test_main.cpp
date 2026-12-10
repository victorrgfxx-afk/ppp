// Teste automate pentru logica de protocol (ruleaza pe PC: make -C tests/host).
#include <stdio.h>
#include <string.h>

#include <functional>
#include <string>
#include <vector>

#include "cantp.h"
#include "diag.h"
#include "ecusim.h"
#include "fakes.h"
#include "kline.h"
#include "util.h"

using namespace pdde;
using namespace fake;

static int g_pass = 0, g_fail = 0;
static const char* g_cur = "";
#define CHECK(c)                                                              \
  do {                                                                        \
    if (c) {                                                                  \
      g_pass++;                                                               \
    } else {                                                                  \
      g_fail++;                                                               \
      printf("  FAIL [%s] %s:%d: %s\n", g_cur, __FILE__, __LINE__, #c);       \
    }                                                                         \
  } while (0)

struct TestReg {
  const char* name;
  void (*fn)();
};
static std::vector<TestReg>& reg() {
  static std::vector<TestReg> r;
  return r;
}
struct Adder {
  Adder(const char* n, void (*f)()) { reg().push_back({n, f}); }
};
#define TEST(name)                         \
  static void name();                      \
  static Adder add_##name(#name, name);    \
  static void name()

static std::string hexs(const uint8_t* d, int n) {
  char b[4];
  std::string s;
  for (int i = 0; i < n; i++) {
    snprintf(b, sizeof b, "%02X", d[i]);
    s += b;
  }
  return s;
}

// ---------------------------------------------------------------- util

TEST(util_parse_hex) {
  uint8_t b[8];
  CHECK(parseHex("2C 10 00 91", b, 8) == 4 && b[0] == 0x2C && b[3] == 0x91);
  CHECK(parseHex("1a80", b, 8) == 2 && b[0] == 0x1A && b[1] == 0x80);
  CHECK(parseHex("1A 8", b, 8) == -1);
  CHECK(parseHex("1 A80", b, 8) == -1);
  CHECK(parseHex("ZZ", b, 8) == -1);
  CHECK(parseHex("01 02 03", b, 2) == -1);
  uint16_t v;
  CHECK(parseHex16("00C6", &v) && v == 0xC6);
  CHECK(!parseHex16("12345", &v));
  CHECK(!parseHex16("", &v));
}

TEST(util_json) {
  char buf[128];
  Json j(buf, sizeof buf);
  j.begin().str("t", "a\"b\\c\n").num("n", -5).boolean("x", true).arrOpen("l");
  j.elemObjOpen().str("c", "1").elemObjClose().elemObjOpen().num("s", 2).elemObjClose().arrClose();
  j.objOpen("v").hex16key(0x91).raw("15480").objClose().end();
  CHECK(j.ok());
  CHECK(std::string(buf) ==
        "{\"t\":\"a\\\"b\\\\c\\u000a\",\"n\":-5,\"x\":true,\"l\":[{\"c\":\"1\"},{\"s\":2}],\"v\":{\"0091\":15480}}");
  char small[8];
  Json k(small, sizeof small);
  k.begin().str("long", "value").end();
  CHECK(!k.ok());
  CHECK(strlen(small) < sizeof small);
}

// ---------------------------------------------------------------- K-line

struct KRig {
  Clock clk;
  EcuSim sim{clk};
  FakeKLine link{clk, sim};
  KLine k{link, clk};
  PrintLog log;
};

static int kreq(KLine& k, std::vector<uint8_t> q, uint8_t* rsp, uint32_t to = 900) {
  return k.request(q.data(), (int)q.size(), rsp, 300, to);
}

TEST(kline_kwpstar_10400) {
  KRig r;
  r.link.p.kwpStar = true;
  CHECK(r.k.connect(r.log));
  CHECK(r.k.profileIndex() == 0);
  CHECK(r.k.supportsBmw());
  uint8_t rsp[300];
  int n = kreq(r.k, {0x1A, 0x80}, rsp);
  CHECK(n > 8 && rsp[0] == 0x5A && rsp[1] == 0x80);
  n = kreq(r.k, {0x2C, 0x10, 0x00, 0x91, 0x00, 0xC6}, rsp);
  CHECK(n == 6 && rsp[0] == 0x6C && rsp[1] == 0x10);
  n = kreq(r.k, {0x2C, 0x10}, rsp);  // re-citire scurta
  CHECK(n == 6 && rsp[0] == 0x6C);
  n = kreq(r.k, {0x18, 0x02, 0xFF, 0xFF}, rsp, 2500);
  CHECK(n == 8 && rsp[0] == 0x58 && rsp[1] == 2 && rsp[2] == 0x42 && rsp[3] == 0x32);
  n = kreq(r.k, {0x2C, 0x10, 0x00, 0xD8}, rsp);  // ID nesuportat -> raspuns negativ
  CHECK(n == 3 && rsp[0] == 0x7F && rsp[1] == 0x2C);
  CHECK(r.k.connected());
}

TEST(kline_kwpstar_9600) {
  KRig r;
  r.link.p.kwpStar = true;
  r.link.p.kwpBaud = 9600;
  CHECK(r.k.connect(r.log));
  CHECK(r.k.profileIndex() == 1);
}

TEST(kline_bmwfast_10400) {
  KRig r;
  r.link.p.isoNoInit = true;
  CHECK(r.k.connect(r.log));
  CHECK(r.k.profileIndex() == 2);
  uint8_t rsp[300];
  // raspuns > 63 octeti -> antet cu octet de lungime
  std::vector<uint8_t> q = {0x2C, 0x10};
  const uint16_t ids[] = {0x0093, 0x0095, 0x00A0, 0x0080, 0x0081, 0x008D, 0x15E5, 0x0091, 0x00C6, 0x00AE,
                          0x008B, 0x00DF, 0x00E1, 0x00C2, 0x00CA, 0x0086, 0x00E5, 0x0005, 0x00D1, 0x1A90,
                          0x0093, 0x0095, 0x00A0, 0x0080, 0x0081, 0x008D, 0x15E5, 0x0091, 0x00C6, 0x00AE,
                          0x008B, 0x00DF, 0x00E1};
  for (uint16_t id : ids) {
    q.push_back((uint8_t)(id >> 8));
    q.push_back((uint8_t)id);
  }
  int n = kreq(r.k, q, rsp, 1500);
  CHECK(n == 2 + 2 * (int)(sizeof ids / sizeof ids[0]));
}

TEST(kline_fastinit_physical) {
  KRig r;
  r.link.p.fastInit = true;
  CHECK(r.k.connect(r.log));
  CHECK(r.k.profileIndex() == 3);
  CHECK(r.link.startComms >= 1);
  CHECK(r.k.keyByte2() == 0x8F);
  uint8_t rsp[300];
  CHECK(kreq(r.k, {0x1A, 0x80}, rsp) > 8);
  // keep-alive: dupa 2.5 s de liniste se trimite TesterPresent si sesiunea ramane activa
  int before = r.link.validFrames;
  r.clk.delayMs(2500);
  r.k.idle();
  CHECK(r.link.validFrames == before + 1);
  r.clk.delayMs(2500);
  r.k.idle();
  CHECK(r.link.sessionActive());
  CHECK(kreq(r.k, {0x1A, 0x80}, rsp) > 8);
  // sesiune expirata (6 s fara trafic) -> cererea esueaza o data, legatura nu cade imediat
  r.clk.delayMs(6000);
  CHECK(!r.link.sessionActive());
}

TEST(kline_bmwfast_115200) {
  KRig r;
  r.link.p.isoNoInit = true;
  r.link.p.isoBaud = 115200;
  CHECK(r.k.connect(r.log));
  CHECK(r.k.profileIndex() == 4);
}

static void dtcCollect(void* ctx, const uint8_t* p, int n) {
  ((std::vector<std::string>*)ctx)->push_back(hexs(p, n));
}

TEST(kline_obd_fastinit_functional) {
  KRig r;
  r.link.p.fastInit = true;
  r.k.setMask(K_MASK_OBD);
  CHECK(r.k.connect(r.log));
  CHECK(r.k.profileIndex() == 5);
  CHECK(!r.k.supportsBmw());
  uint8_t rsp[300];
  int n = kreq(r.k, {0x01, 0x0C}, rsp);
  CHECK(n == 4 && rsp[0] == 0x41 && rsp[1] == 0x0C);
  std::vector<std::string> frames;
  uint8_t q[1] = {0x03};
  int f = r.k.requestMulti(q, 1, dtcCollect, &frames, 2500);
  CHECK(f == 1 && frames.size() == 1 && frames[0] == "43029904010000");
}

TEST(kline_obd_5baud_iso9141) {
  KRig r;
  r.link.p.slowInit = true;
  r.link.p.kb1 = 0x08;
  r.link.p.kb2 = 0x08;
  CHECK(r.k.connect(r.log));
  CHECK(r.k.profileIndex() == 6);
  CHECK(r.link.slowInits >= 1);
  uint8_t rsp[300];
  int n = kreq(r.k, {0x01, 0x05}, rsp);
  CHECK(n == 3 && rsp[0] == 0x41 && rsp[1] == 0x05);
  // keep-alive 01 00 pe 9141
  r.clk.delayMs(3000);
  int before = r.link.validFrames;
  r.k.idle();
  CHECK(r.link.validFrames == before + 1);
}

TEST(kline_obd_5baud_kwp) {
  KRig r;
  r.link.p.slowInit = true;
  r.link.p.kb1 = 0xE9;
  r.link.p.kb2 = 0x8F;
  CHECK(r.k.connect(r.log));
  CHECK(r.k.profileIndex() == 6);
  uint8_t rsp[300];
  CHECK(kreq(r.k, {0x01, 0x0C}, rsp) == 4);
  CHECK(std::string(r.k.name()).find("(KWP)") != std::string::npos);
}

TEST(kline_no_echo_is_wiring_error) {
  KRig r;
  r.link.p.kwpStar = true;
  r.link.echo = false;  // RX nu vede ce trimitem -> L9637D gresit legat
  CHECK(!r.k.connect(r.log));
  CHECK(r.k.lastError() == TR_ECHO);
}

TEST(kline_line_stuck_low) {
  KRig r;
  r.link.p.kwpStar = true;
  r.link.stuckLow = true;
  CHECK(r.k.lineTest() == LT_STUCK_LOW);
  CHECK(!r.k.connect(r.log));
  bool msg = false;
  for (auto& m : r.log.msgs) msg |= m.find("pin 7") != std::string::npos;
  CHECK(msg);
}

TEST(kline_no_loopback) {
  KRig r;
  r.link.noLoop = true;
  CHECK(r.k.lineTest() == LT_NO_LOOP);
}

TEST(kline_no_ecu_fails_cleanly) {
  KRig r;  // nicio personalitate: ECU oprit
  uint32_t t0 = r.clk.ms();
  CHECK(!r.k.connect(r.log));
  uint32_t dt = r.clk.ms() - t0;
  CHECK(dt < 30000);  // detectia completa (2 treceri) dureaza sub 30 s
}

TEST(kline_pending_0x78) {
  KRig r;
  r.link.p.kwpStar = true;
  r.link.pendingOnClear = true;
  CHECK(r.k.connect(r.log));
  uint8_t rsp[300];
  int n = kreq(r.k, {0x14, 0xFF, 0xFF}, rsp, 900);
  CHECK(n == 3 && rsp[0] == 0x54);
}

TEST(kline_busy_0x21_retry) {
  KRig r;
  r.link.p.kwpStar = true;
  CHECK(r.k.connect(r.log));
  r.link.busyNext = 2;
  uint8_t rsp[300];
  CHECK(kreq(r.k, {0x1A, 0x80}, rsp) > 8 && rsp[0] == 0x5A);
}

TEST(kline_checksum_retry) {
  KRig r;
  r.link.p.kwpStar = true;
  CHECK(r.k.connect(r.log));
  r.link.corruptNext = 1;
  uint8_t rsp[300];
  CHECK(kreq(r.k, {0x1A, 0x80}, rsp) > 8 && rsp[0] == 0x5A);
}

TEST(kline_needs_p4) {
  KRig r;
  r.link.p.kwpStar = true;
  r.link.p.minGapUs = 4000;  // ECU care nu accepta octeti lipiti
  CHECK(r.k.connect(r.log));
  CHECK(r.k.profileIndex() == 0);
  uint8_t rsp[300];
  CHECK(kreq(r.k, {0x1A, 0x80}, rsp) > 8);
}

TEST(kline_preferred_profile_first) {
  KRig r;
  r.link.p.isoNoInit = true;
  r.k.setPreferred(2);
  uint32_t t0 = r.clk.ms();
  CHECK(r.k.connect(r.log));
  CHECK(r.k.profileIndex() == 2);
  CHECK(r.clk.ms() - t0 < 1500);
}

TEST(kline_drops_after_failures) {
  KRig r;
  r.link.p.kwpStar = true;
  CHECK(r.k.connect(r.log));
  r.link.p.kwpStar = false;  // ECU oprit (contact luat)
  uint8_t rsp[300];
  for (int i = 0; i < KLine::FAILS_TO_DROP; i++) kreq(r.k, {0x1A, 0x80}, rsp, 200);
  CHECK(!r.k.connected());
}

// ---------------------------------------------------------------- CAN

TEST(can_isotp_single_and_multi) {
  Clock clk;
  EcuSim sim(clk);
  FakeCan port(clk, sim);
  BmwCan can(port, clk);
  PrintLog log;
  CHECK(can.connect(log));
  uint8_t rsp[300];
  uint8_t q1[2] = {0x1A, 0x80};
  int n = can.request(q1, 2, rsp, sizeof rsp, 500);  // raspuns multi-cadru (24 octeti)
  CHECK(n == 24 && rsp[0] == 0x5A);
  std::vector<uint8_t> q = {0x2C, 0x10};
  for (uint16_t id : {0x0091, 0x00C6, 0x0081, 0x008D, 0x00DF, 0x00E1, 0x0095, 0x00A0}) {
    q.push_back((uint8_t)(id >> 8));
    q.push_back((uint8_t)id);
  }
  n = can.request(q.data(), (int)q.size(), rsp, sizeof rsp, 800);  // cerere multi-cadru (18 octeti)
  CHECK(n == 18 && rsp[0] == 0x6C);
  uint8_t q2[2] = {0x01, 0x0C};
  n = can.request(q2, 2, rsp, sizeof rsp, 500);
  CHECK(n == 4 && rsp[0] == 0x41);
  port.pendingOnClear = true;
  uint8_t q3[3] = {0x14, 0xFF, 0xFF};
  n = can.request(q3, 3, rsp, sizeof rsp, 500);
  CHECK(n == 3 && rsp[0] == 0x54);
}

// ---------------------------------------------------------------- Diag (motorul complet)

struct MemStore : public IConfigStore {
  int saves = 0;
  Config last;
  void save(const Config& c) override {
    saves++;
    last = c;
  }
};
struct FixedAdc : public IAdc {
  int readMv() override { return 1234; }
};

static const char* POLL_SPEC =
    "POLL B=0093,0095,00A0,0080,0081,008D,15E5,0091,00C6,00AE,008B,00DF,00E1,00C2,00CA,00D8,00D1,1952,009B,"
    "00DD,00BF,13EC,0086,00E5,1A90 O=0C,0B,10,0D,49 o=05,0F,23,33,42,46,5C,2C,04,11";

static void runFor(Diag& d, Clock& clk, uint32_t ms) {
  uint32_t end = clk.ms() + ms;
  int guard = 0;
  while (clk.ms() < end && guard++ < 200000) {
    d.service();
    clk.delayMs(1);
  }
}

TEST(diag_demo_poll) {
  Clock clk;
  EcuSim sim(clk);
  SimTransport st(sim, clk, 20);
  Links L;
  L.sim = &st;
  Config cfg;
  MemStore store;
  FixedAdc adc;
  CaptureOut out;
  Diag d(clk, out, L, cfg, &store, &adc);
  d.command("HELLO");
  CHECK(out.count("\"t\":\"hello\"") == 1);
  CHECK(out.count("\"t\":\"cfg\"") == 1);
  d.command("DEMO 1");
  CHECK(d.connected() && d.demo());
  CHECK(out.count("\"s\":\"connected\"") >= 1);
  CHECK(out.last("obdsup").find("\"via\":\"main\"") != std::string::npos);
  std::string spec = POLL_SPEC;
  spec += " A=1";
  d.command(spec.c_str());
  runFor(d, clk, 20000);
  CHECK(out.count("\"t\":\"b\"") > 20);
  CHECK(out.count("\"p\":\"0C\"") > 20);
  CHECK(out.count("\"p\":\"05\"") >= 5);
  CHECK(out.count("\"k\":\"b\",\"id\":\"00D8\"") == 1);  // ID nesuportat raportat o singura data
  CHECK(out.count("\"k\":\"b\",\"id\":\"1952\"") == 1);
  CHECK(out.count("\"k\":\"o\",\"id\":\"11\"") == 1);    // PID nesuportat
  CHECK(out.count("\"t\":\"adc\"") > 5);
  CHECK(out.count("\"t\":\"stat\"") >= 5);
  std::string blk = out.last("\"t\":\"b\"");
  CHECK(blk.find("\"0091\":") != std::string::npos && blk.find("\"00E1\":") != std::string::npos);
  CHECK(blk.find("\"00D8\"") == std::string::npos);
  std::string stat = out.last("\"t\":\"stat\"");
  CHECK(stat.find("\"hz\":") != std::string::npos);
  // dimensiunea fiecarei valori BMW: o data la descoperire si in confirmarea unui POLL ulterior
  CHECK(out.count("\"t\":\"bsz\",\"id\":\"0091\",\"sz\":2") == 1);
  CHECK(out.count("\"t\":\"bsz\",\"id\":\"13EC\",\"sz\":1") == 1);
  d.command(spec.c_str());
  std::string pl = out.last("\"t\":\"poll\"");
  CHECK(pl.find("\"sz\":{\"0093\":2") != std::string::npos);
  CHECK(pl.find("\"13EC\":1") != std::string::npos && pl.find("\"00D8\"") == std::string::npos);
  runFor(d, clk, 3000);
  CHECK(out.count("\"t\":\"bsz\",\"id\":\"0091\"") == 1);  // fara redescoperire
  d.command("STOP");
  CHECK(!d.polling());
}

TEST(diag_block_chunking) {
  Clock clk;
  EcuSim sim(clk);
  sim.maxBlockIds = 5;  // DDE care accepta max 5 ID-uri intr-o definitie
  SimTransport st(sim, clk, 20);
  Links L;
  L.sim = &st;
  Config cfg;
  CaptureOut out;
  Diag d(clk, out, L, cfg, nullptr, nullptr);
  d.command("DEMO 1");
  d.command("POLL B=0093,0095,00A0,0080,0081,008D,15E5,0091,00C6,00AE,008B,00DF");
  runFor(d, clk, 15000);
  // fiecare ID trebuie sa apara in continuare in valorile emise
  std::string all;
  for (auto& l : out.lines)
    if (l.find("\"t\":\"b\"") != std::string::npos) all += l;
  for (const char* id : {"0093", "0095", "00A0", "0080", "0081", "008D", "15E5", "0091", "00C6", "00AE", "008B", "00DF"})
    CHECK(all.find(std::string("\"") + id + "\":") != std::string::npos);
  int blocks = 0;
  for (size_t i = out.lines.size() / 2; i < out.lines.size(); i++)
    if (out.lines[i].find("\"t\":\"b\"") != std::string::npos) blocks++;
  CHECK(blocks > 10);
}

TEST(diag_dtc_read_clear) {
  Clock clk;
  EcuSim sim(clk);
  SimTransport st(sim, clk, 20);
  Links L;
  L.sim = &st;
  Config cfg;
  CaptureOut out;
  Diag d(clk, out, L, cfg, nullptr, nullptr);
  d.command("DEMO 1");
  d.command("DTC");
  std::string bmw = out.last("\"src\":\"bmw\"");
  CHECK(bmw.find("\"c\":\"4232\",\"s\":36") != std::string::npos);
  CHECK(bmw.find("\"c\":\"481E\",\"s\":161") != std::string::npos);
  std::string obd = out.last("\"mode\":3");
  CHECK(obd.find("\"list\":[\"0299\",\"0401\"]") != std::string::npos);
  CHECK(out.last("\"mode\":7").find("\"list\":[]") != std::string::npos);
  d.command("FF 4232");
  CHECK(out.last("\"t\":\"ff\"").find("\"d\":\"57014232") != std::string::npos);
  d.command("CLEAR");
  CHECK(out.last("\"t\":\"clr\",\"src\":\"bmw\"").find("\"ok\":true") != std::string::npos);
  CHECK(out.last("\"t\":\"clr\",\"src\":\"obd\"").find("\"ok\":true") != std::string::npos);
  d.command("DTC");
  CHECK(out.last("\"src\":\"bmw\"").find("\"n\":0") != std::string::npos);
  CHECK(out.last("\"mode\":3").find("\"list\":[]") != std::string::npos);
}

TEST(diag_raw_and_info) {
  Clock clk;
  EcuSim sim(clk);
  SimTransport st(sim, clk, 20);
  Links L;
  L.sim = &st;
  Config cfg;
  CaptureOut out;
  Diag d(clk, out, L, cfg, nullptr, nullptr);
  d.command("DEMO 1");
  d.command("RAW 11 01");  // reset ECU -> blocat
  CHECK(out.last("\"t\":\"err\"").find("blocat") != std::string::npos);
  d.command("RAW 1A80");
  CHECK(out.last("\"t\":\"raw\"").find("\"r\":\"5A80") != std::string::npos);
  d.command("RAW zz");
  CHECK(out.last("\"t\":\"err\"").find("hex invalid") != std::string::npos);
  d.command("INFO");
  CHECK(out.last("\"k\":\"ident\"").find("\"d\":\"5A80000007791234") != std::string::npos);
  d.command("bogus");
  CHECK(out.last("\"t\":\"err\"").find("necunoscuta") != std::string::npos);
  d.command("PING");
  CHECK(out.lines.back() == "{\"t\":\"pong\"}");
}

TEST(diag_scan) {
  Clock clk;
  EcuSim sim(clk);
  SimTransport st(sim, clk, 10);
  Links L;
  L.sim = &st;
  Config cfg;
  CaptureOut out;
  Diag d(clk, out, L, cfg, nullptr, nullptr);
  d.command("DEMO 1");
  d.command("SCAN 0080 0095");
  runFor(d, clk, 5000);
  CHECK(out.count("\"t\":\"scand\"") == 1);
  // ID-uri suportate de simulator in 0080..0095: 80, 81, 86, 8B, 8D, 91, 93, 95
  CHECK(out.last("\"t\":\"scand\"") == "{\"t\":\"scand\",\"n\":8}");
  CHECK(out.count("\"t\":\"scanp\",\"id\":\"0091\"") == 1);
}

TEST(diag_cfg_persist) {
  Clock clk;
  Links L;
  Config cfg;
  MemStore store;
  CaptureOut out;
  Diag d(clk, out, L, cfg, &store, nullptr);
  d.command("CFG kf=2 p4=5 p3=70 can=1 echo=0 aux=0 adc=1");
  CHECK(store.saves == 1);
  CHECK(cfg.kForce == 2 && cfg.p4 == 5 && cfg.p3 == 70 && cfg.can == 1 && cfg.echo == 0 && cfg.aux == 0 && cfg.adc == 1);
  CHECK(out.last("\"t\":\"cfg\"").find("\"kf\":2") != std::string::npos);
  d.command("CFG kf=99");
  CHECK(cfg.kForce == -1);
}

// K-line real: DDE care vorbeste BMW pe KWP2000* dar OBD doar intr-o sesiune ISO 14230-4 separata.
struct DualRig {
  Clock clk;
  EcuSim sim{clk};
  FakeKLine link{clk, sim};
  KLine kmain{link, clk};
  KLine kaux{link, clk};
  Config cfg;
  CaptureOut out;
  Links L;
  Diag* d = nullptr;
  DualRig() {
    link.p.kwpStar = true;
    link.p.fastInit = true;
    link.p.obdOnBmw = false;
    L.kmain = &kmain;
    L.kaux = &kaux;
    d = new Diag(clk, out, L, cfg, nullptr, nullptr);
  }
  ~DualRig() { delete d; }
};

TEST(diag_kline_bmw_plus_separate_obd_session) {
  DualRig r;
  r.d->command("CONNECT");
  CHECK(r.d->connected());
  CHECK(r.out.last("obdsup").find("\"via\":\"aux\"") != std::string::npos);
  CHECK(r.out.last("\"t\":\"st\"").find("KWP2000* 10400") != std::string::npos);
  r.d->command("POLL B=0091,00C6,0081,008D O=0C,0B o=05");
  runFor(*r.d, r.clk, 15000);
  int b = r.out.count("\"t\":\"b\""), o = r.out.count("\"p\":\"0C\"");
  CHECK(b > 5);
  CHECK(o > 5);
  CHECK(r.d->connected());
  printf("    rata K-line BMW + sesiune OBD separata: %s\n", r.out.last("\"t\":\"stat\"").c_str());
  r.d->command("DTC");
  CHECK(r.out.last("\"src\":\"bmw\"").find("4232") != std::string::npos);
  CHECK(r.out.last("\"mode\":3").find("0299") != std::string::npos);
}

TEST(diag_kline_session_blocks_kwp_adapts) {
  DualRig r;
  r.link.p.sessionBlocksKwp = true;  // ECU ignora KWP* cat timp sesiunea OBD e deschisa
  r.d->command("CONNECT");
  CHECK(r.d->connected());
  r.d->command("POLL B=0091,00C6 O=0C,0B");
  runFor(*r.d, r.clk, 30000);
  CHECK(r.kaux.stopOnSuspend());
  CHECK(r.link.stopComms > 3);
  printf("    rata cu StopCommunication la comutare: %s\n", r.out.last("\"t\":\"stat\"").c_str());
  // dupa adaptare, ambele surse continua sa produca valori
  size_t half = r.out.lines.size() / 2;
  int b = 0, o = 0;
  for (size_t i = half; i < r.out.lines.size(); i++) {
    if (r.out.lines[i].find("\"t\":\"b\"") != std::string::npos) b++;
    if (r.out.lines[i].find("\"p\":\"0C\"") != std::string::npos) o++;
  }
  CHECK(b > 3);
  CHECK(o > 3);
}

TEST(diag_kline_single_link_rate) {
  Clock clk;
  EcuSim sim(clk);
  FakeKLine link(clk, sim);
  link.p.kwpStar = true;  // DDE raspunde si la OBD pe KWP2000*
  KLine k(link, clk);
  Links L;
  L.kmain = &k;
  Config cfg;
  CaptureOut out;
  Diag d(clk, out, L, cfg, nullptr, nullptr);
  d.command("CONNECT");
  CHECK(out.last("obdsup").find("\"via\":\"main\"") != std::string::npos);
  d.command(POLL_SPEC);
  runFor(d, clk, 20000);
  printf("    rata K-line (25 ID BMW + 5 PID rapide): %s\n", out.last("\"t\":\"stat\"").c_str());
  CHECK(out.count("\"t\":\"b\"") > 20);
  CHECK(link.ignoredFrames == 0);
}

TEST(diag_p3_autotune) {
  for (uint32_t minP3 : {0u, 15000u, 40000u}) {
    Clock clk;
    EcuSim sim(clk);
    FakeKLine link(clk, sim);
    link.p.kwpStar = true;
    link.p.minP3Us = minP3;
    KLine k(link, clk);
    Links L;
    L.kmain = &k;
    Config cfg;
    CaptureOut out;
    Diag d(clk, out, L, cfg, nullptr, nullptr);
    d.command("CONNECT");
    CHECK(d.connected());
    unsigned expect = minP3 == 0 ? 8 : (minP3 <= 25000 ? 25 : 55);
    CHECK(k.p3() == expect);
    d.command("POLL B=0091,00C6 O=0C");
    runFor(d, clk, 8000);
    CHECK(d.connected());
    CHECK(out.count("\"t\":\"b\"") > 5);
    if (minP3 == 0) printf("    rata cu P3=8 ms (2 ID + 1 PID): %s\n", out.last("\"t\":\"stat\"").c_str());
  }
}

TEST(diag_kline_reconnect_after_ignition_cycle) {
  Clock clk;
  EcuSim sim(clk);
  FakeKLine link(clk, sim);
  link.p.kwpStar = true;
  KLine k(link, clk);
  Links L;
  L.kmain = &k;
  Config cfg;
  MemStore store;
  CaptureOut out;
  Diag d(clk, out, L, cfg, &store, nullptr);
  d.command("POLL B=0091 O=0C");  // pornit fara conexiune: se conecteaza singur
  runFor(d, clk, 6000);
  CHECK(d.connected());
  CHECK(store.last.kPref == 0);  // profilul gasit e memorat
  link.p.kwpStar = false;        // contact luat
  runFor(d, clk, 12000);
  CHECK(!d.connected());
  CHECK(out.count("\"s\":\"lost\"") >= 1);
  link.p.kwpStar = true;  // contact pus din nou
  runFor(d, clk, 15000);
  CHECK(d.connected());
  size_t n = out.lines.size();
  runFor(d, clk, 3000);
  int b = 0;
  for (size_t i = n; i < out.lines.size(); i++)
    if (out.lines[i].find("\"t\":\"b\"") != std::string::npos) b++;
  CHECK(b > 3);
}

int main(int argc, char** argv) {
  const char* only = argc > 1 ? argv[1] : nullptr;
  for (auto& t : reg()) {
    if (only && !strstr(t.name, only)) continue;
    g_cur = t.name;
    int f0 = g_fail;
    t.fn();
    printf("%s %s\n", g_fail == f0 ? "ok  " : "FAIL", t.name);
  }
  printf("\n%d verificari trecute, %d esuate\n", g_pass, g_fail);
  return g_fail ? 1 : 0;
}
