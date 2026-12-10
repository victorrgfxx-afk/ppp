// edc16c31_kline.ino - diagnoza K-line BMW DDE (Bosch EDC16C31) cu ESP32 + L9637D
//
//  - date live (OBD mod 01), citire/stergere erori (BMW KWP2000 0x18/0x14 sau OBD 03/07/04)
//  - consola pe USB Serial 115200, comenzi: scrie "help"
//
// Hardware si cablaj: vezi README.md din acelasi folder.

#include <Arduino.h>
#include "driver/uart.h"
#include "KLine.h"
#include "Obd.h"

// ============================ CONFIGURARE ============================
#ifndef KLINE_UART
#define KLINE_UART        2      // UART hardware pentru K-line (ESP32 clasic: 1 sau 2)
#endif
#define KLINE_RX_PIN      16     // <- L9637D pin 1 (RX), prin level shifter 5V->3.3V
#define KLINE_TX_PIN      17     // -> L9637D pin 4 (TX), prin level shifter 3.3V->5V
#ifndef FASTINIT_GPIO
#define FASTINIT_GPIO     0      // 0 = TX inversat in UART (precis); 1 = metoda GPIO (alternativa)
#endif
#define DEFAULT_ECU       0x12   // adresa de diagnoza DDE/DME la BMW
#define AUTO_SCAN_AT_BOOT 1      // cauta automat protocolul la pornire
// =====================================================================

class Esp32Port : public KPort {
public:
  explicit Esp32Port(HardwareSerial& s) : s_(s) {}

  void begin(uint32_t baud) override {
    if (started_) s_.end();
    s_.setRxBufferSize(1024);
    s_.begin(baud, SERIAL_8N1, KLINE_RX_PIN, KLINE_TX_PIN);
    baud_ = baud;
    started_ = true;
  }

  void setTxLow(bool low) override {
#if FASTINIT_GPIO
    if (low) {
      s_.end();
      started_ = false;
      pinMode(KLINE_TX_PIN, OUTPUT);
      digitalWrite(KLINE_TX_PIN, LOW);
    } else {
      digitalWrite(KLINE_TX_PIN, HIGH);
      begin(baud_);
    }
#else
    // Inversarea iesirii TX tine linia in 0 fara sa opreasca UART-ul (timing exact).
    uart_set_line_inverse((uart_port_t)KLINE_UART, low ? UART_SIGNAL_TXD_INV : UART_SIGNAL_INV_DISABLE);
#endif
  }

  void write(const uint8_t* d, size_t n) override { s_.write(d, n); s_.flush(); }
  int read() override { return s_.read(); }
  uint32_t ms() override { return millis(); }
  uint32_t us() override { return micros(); }
  void delayUs(uint32_t u) override { delayMicroseconds(u); }
  void idle() override { delay(1); }

private:
  HardwareSerial& s_;
  uint32_t baud_ = 10400;
  bool started_ = false;
};

HardwareSerial KSerial(KLINE_UART);
Esp32Port port(KSerial);
KLine kl(port);

static uint8_t g_ecu = DEFAULT_ECU;
static bool    g_log = false;
static bool    g_live = false;
static bool    g_pidMapValid = false;
static uint8_t g_pidMap[32];
static char    g_line[160];
static uint8_t g_lineLen = 0;

// ---------------------------------------------------------------------
static void logFrame(const char* dir, const uint8_t* d, size_t n) {
  if (!g_log) return;
  Serial.printf("  %s", dir);
  for (size_t i = 0; i < n; i++) Serial.printf(" %02X", d[i]);
  Serial.println();
}

static void printErr(KErr e) {
  Serial.printf("  EROARE: %s", kerrStr(e));
  if (e == KErr::Negative) Serial.printf(" - NRC 0x%02X %s", kl.lastNrc(), nrcStr(kl.lastNrc()));
  Serial.println();
}

static void printHex(const uint8_t* d, size_t n) {
  for (size_t i = 0; i < n; i++) Serial.printf("%02X ", d[i]);
  Serial.println();
}

static void printAscii(const uint8_t* d, size_t n) {
  Serial.print("  ASCII: ");
  for (size_t i = 0; i < n; i++) Serial.print((d[i] >= 0x20 && d[i] < 0x7F) ? (char)d[i] : '.');
  Serial.println();
}

static bool needConn() {
  if (kl.connected()) return true;
  Serial.println("  Nu exista conexiune. Foloseste 'scan' sau 'proto bmw|kwp|obd'.");
  return false;
}

static int hexVal(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}

// "18 02 FF FF", "1802FFFF" sau "0x18 0x02" -> octeti
static int parseHex(const char* s, uint8_t* out, int maxN) {
  int n = 0, hi = -1;
  for (; *s; s++) {
    if (s[0] == '0' && (s[1] == 'x' || s[1] == 'X') && hi < 0) { s++; continue; }
    int v = hexVal(*s);
    if (v < 0) {
      if (*s == ' ' || *s == ',') continue;
      return -1;
    }
    if (hi < 0) hi = v;
    else {
      if (n >= maxN) return -1;
      out[n++] = (uint8_t)((hi << 4) | v);
      hi = -1;
    }
  }
  return (hi < 0) ? n : -1;
}

static void printInfo() {
  Serial.printf("  Protocol : %s\n", protoName(kl.proto()));
  Serial.printf("  ECU tinta: 0x%02X", g_ecu);
  if (kl.connected() && kl.responder()) Serial.printf("  (a raspuns: 0x%02X)", kl.responder());
  Serial.println();
  if (kl.connected() && kl.proto() != Proto::BmwFast)
    Serial.printf("  Key bytes: %02X %02X\n", kl.keyBytes()[0], kl.keyBytes()[1]);
}

static void printHelp() {
  Serial.println(F(
    "\nComenzi:\n"
    "  scan               cauta protocolul: BMW-FAST -> KWP2000 -> OBD ISO 14230-4\n"
    "  proto bmw|kwp|obd  conectare pe un protocol anume\n"
    "  addr <hex>         adresa ECU (implicit 12 = DDE)\n"
    "  info               starea conexiunii\n"
    "  id                 identificare ECU (1A 80)\n"
    "  dtc                citire erori (BMW 18 / OBD 03+07)\n"
    "  clr                stergere erori (cere confirmare: 'clr da')\n"
    "  pids               PID-uri OBD suportate de ECU\n"
    "  live               date live (orice tasta opreste)\n"
    "  raw <hex...>       cerere bruta (doar citire), ex: raw 1A 80 | raw 21 01\n"
    "  rawx <hex...>      cerere bruta fara protectie (servicii de scriere/reset!)\n"
    "  test               test hardware L9637D (ecou, fara ECU)\n"
    "  log on|off         afiseaza cadrele trimise/primite\n"
    "  disc               inchide sesiunea\n"));
}

// ---------------------------------------------------------------------
static void cmdScan() {
  Serial.printf("  Caut ECU 0x%02X...\n", g_ecu);
  g_pidMapValid = false;
  Proto p = kl.scan(g_ecu);
  if (p == Proto::None) {
    Serial.println("  Niciun protocol nu a raspuns. Verifica: contact pus (KL15), masa comuna, linia K, 'test'.");
    return;
  }
  Serial.printf("  CONECTAT: %s\n", protoName(p));
  printInfo();
}

static void cmdProto(const char* a) {
  Proto p = Proto::None;
  if (!strcmp(a, "bmw")) p = Proto::BmwFast;
  else if (!strcmp(a, "kwp")) p = Proto::Kwp2000;
  else if (!strcmp(a, "obd")) p = Proto::ObdKwp;
  if (p == Proto::None) { Serial.println("  Foloseste: proto bmw|kwp|obd"); return; }
  g_pidMapValid = false;
  KErr e = kl.connect(p, g_ecu);
  if (e != KErr::Ok) { printErr(e); return; }
  Serial.printf("  CONECTAT: %s\n", protoName(p));
  printInfo();
}

static void cmdId() {
  if (!needConn()) return;
  KFrame f;
  KErr e = bmwIdent(kl, f);
  if (e != KErr::Ok) { printErr(e); return; }
  Serial.printf("  Ident (%u octeti): ", f.len);
  printHex(f.data, f.len);
  printAscii(f.data, f.len);
}

static void cmdDtcObd() {
  bool mil = false; uint8_t cnt = 0;
  if (obdMilStatus(kl, mil, cnt) == KErr::Ok)
    Serial.printf("  MIL: %s, erori confirmate raportate: %u\n", mil ? "APRINS" : "stins", cnt);

  const uint8_t modes[2] = {0x03, 0x07};
  const char* names[2] = {"memorate (mod 03)", "in asteptare (mod 07)"};
  for (int m = 0; m < 2; m++) {
    uint16_t codes[32]; uint8_t n = 0;
    KErr e = obdReadDtc(kl, modes[m], codes, 32, n);
    if (e != KErr::Ok) { Serial.printf("  Erori %s: ", names[m]); printErr(e); continue; }
    Serial.printf("  Erori %s: %u\n", names[m], n);
    for (uint8_t i = 0; i < n; i++) {
      char s[6]; dtcToStr(codes[i], s);
      Serial.printf("    %s\n", s);
    }
  }
}

static void cmdDtcBmw() {
  BmwDtc d[64]; uint8_t n = 0, rep = 0;
  KErr e = bmwReadDtc(kl, d, 64, n, rep);
  if (e != KErr::Ok) { printErr(e); return; }
  Serial.printf("  Erori BMW memorate: %u\n", rep);
  for (uint8_t i = 0; i < n; i++)
    Serial.printf("    %2u. cod 0x%04X  (%u)  stare 0x%02X\n", i + 1, d[i].code, d[i].code, d[i].status);
  if (n) Serial.println("  Codurile BMW sunt interne (hex). Textul lor: ISTA/INPA/lista DDE6.");
}

static void cmdDtc() {
  if (!needConn()) return;
  if (kl.proto() == Proto::ObdKwp) cmdDtcObd();
  else cmdDtcBmw();
}

static void cmdClr(const char* a) {
  if (!needConn()) return;
  if (strcmp(a, "da") != 0) {
    Serial.println("  ATENTIE: sterge memoria de erori (contact pus, motor oprit).");
    Serial.println("  Confirma cu: clr da");
    return;
  }
  KErr e = (kl.proto() == Proto::ObdKwp) ? obdClearDtc(kl) : bmwClearDtc(kl);
  if (e != KErr::Ok) { printErr(e); return; }
  Serial.println("  Erori sterse. Recitire:");
  cmdDtc();
}

static bool ensurePidMap() {
  if (g_pidMapValid) return true;
  KErr e = obdReadSupport(kl, g_pidMap);
  if (e != KErr::Ok) {
    printErr(e);
    if (kl.proto() != Proto::ObdKwp)
      Serial.println("  ECU nu accepta OBD mod 01 pe acest protocol. Incearca: proto obd");
    return false;
  }
  g_pidMapValid = true;
  return true;
}

static void cmdPids() {
  if (!needConn() || !ensurePidMap()) return;
  Serial.print("  Suportate:");
  int cnt = 0;
  for (int p = 1; p < 256; p++)
    if (obdSupported(g_pidMap, (uint8_t)p) && (p & 0x1F)) { Serial.printf(" %02X", p); cnt++; }
  Serial.printf("\n  Total %d. Afisate in 'live':\n", cnt);
  for (uint8_t i = 0; i < PID_COUNT; i++)
    if (obdSupported(g_pidMap, PID_TABLE[i].pid))
      Serial.printf("    %02X  %s [%s]\n", PID_TABLE[i].pid, PID_TABLE[i].name, PID_TABLE[i].unit);
}

static void liveCycle() {
  Serial.printf("--- %.1f s ---\n", millis() / 1000.0f);
  int shown = 0;
  for (uint8_t i = 0; i < PID_COUNT; i++) {
    const PidDef& d = PID_TABLE[i];
    if (!obdSupported(g_pidMap, d.pid)) continue;
    float v = 0;
    KErr e = obdReadValue(kl, d, v);
    if (e == KErr::Ok) Serial.printf("  %-22s %9.1f %s\n", d.name, v, d.unit);
    else Serial.printf("  %-22s  ---  (%s)\n", d.name, kerrStr(e));
    shown++;
    if (Serial.available()) return;
    if (!kl.connected()) break;
  }
  if (!shown) { Serial.println("  Niciun PID cunoscut suportat."); g_live = false; }
  if (!kl.connected()) { Serial.println("  Conexiune pierduta."); g_live = false; }
}

static void cmdLive() {
  if (!needConn() || !ensurePidMap()) return;
  Serial.println("  Date live - apasa orice tasta + Enter pentru stop.");
  g_live = true;
}

// Servicii care pot modifica/reseta ECU-ul: permise doar cu 'rawx'
static bool isWriteService(uint8_t sid) {
  static const uint8_t w[] = {0x11, 0x27, 0x2E, 0x2F, 0x30, 0x31, 0x34, 0x35, 0x36, 0x37, 0x3B, 0x3D};
  for (uint8_t x : w) if (x == sid) return true;
  return false;
}

static void cmdRaw(const char* a, bool allowWrite) {
  if (!needConn()) return;
  uint8_t req[255];
  int n = parseHex(a, req, sizeof req);
  if (n <= 0) { Serial.println("  Format: raw 1A 80"); return; }
  if (!allowWrite && isWriteService(req[0])) {
    Serial.printf("  Serviciul 0x%02X poate modifica/reseta ECU-ul. Daca stii ce faci: rawx ...\n", req[0]);
    return;
  }
  KFrame f;
  KErr e = kl.request(req, (size_t)n, f);
  if (e != KErr::Ok) { printErr(e); return; }
  Serial.printf("  Raspuns (%u octeti): ", f.len);
  printHex(f.data, f.len);
  printAscii(f.data, f.len);
}

static void cmdTest() {
  const uint32_t bauds[2] = {10400, 115200};
  for (int i = 0; i < 2; i++) {
    KErr e = kl.echoTest(bauds[i]);
    Serial.printf("  Ecou la %lu baud: %s\n", (unsigned long)bauds[i], e == KErr::Ok ? "OK" : kerrStr(e));
  }
  Serial.println("  (Conexiunea a fost inchisa; foloseste 'scan'.)");
  g_pidMapValid = false;
}

static void handleLine(char* s) {
  while (*s == ' ') s++;
  char* arg = strchr(s, ' ');
  if (arg) { *arg++ = 0; while (*arg == ' ') arg++; } else arg = s + strlen(s);
  for (char* p = s; *p; p++) *p = (char)tolower(*p);

  if (!*s) return;
  if (!strcmp(s, "help") || !strcmp(s, "?")) printHelp();
  else if (!strcmp(s, "scan")) cmdScan();
  else if (!strcmp(s, "proto")) cmdProto(arg);
  else if (!strcmp(s, "addr")) {
    uint8_t a[1];
    if (parseHex(arg, a, 1) == 1) { g_ecu = a[0]; Serial.printf("  ECU = 0x%02X (reconecteaza cu 'scan')\n", g_ecu); }
    else Serial.println("  Format: addr 12");
  }
  else if (!strcmp(s, "info")) printInfo();
  else if (!strcmp(s, "id")) cmdId();
  else if (!strcmp(s, "dtc")) cmdDtc();
  else if (!strcmp(s, "clr")) cmdClr(arg);
  else if (!strcmp(s, "pids")) cmdPids();
  else if (!strcmp(s, "live")) cmdLive();
  else if (!strcmp(s, "raw")) cmdRaw(arg, false);
  else if (!strcmp(s, "rawx")) cmdRaw(arg, true);
  else if (!strcmp(s, "test")) cmdTest();
  else if (!strcmp(s, "log")) { g_log = !strcmp(arg, "on"); Serial.printf("  log %s\n", g_log ? "on" : "off"); }
  else if (!strcmp(s, "disc")) { kl.disconnect(); Serial.println("  Deconectat."); }
  else Serial.println("  Comanda necunoscuta. Scrie 'help'.");
}

// ---------------------------------------------------------------------
void setup() {
  Serial.begin(115200);
  delay(300);
  kl.setLog(logFrame);
  Serial.println("\n=== ESP32 + L9637D : diagnoza K-line BMW EDC16C31 (DDE6) ===");
  printHelp();
#if AUTO_SCAN_AT_BOOT
  cmdScan();
#endif
  Serial.print("> ");
}

void loop() {
  while (Serial.available()) {
    char c = (char)Serial.read();
    if (g_live) {                             // orice tasta opreste live
      g_live = false;
      while (Serial.available()) Serial.read();
      Serial.println("  Live oprit.");
      Serial.print("> ");
      return;
    }
    if (c == '\r' || c == '\n') {
      if (g_lineLen) {
        g_line[g_lineLen] = 0;
        Serial.println(g_line);
        handleLine(g_line);
        g_lineLen = 0;
        if (!g_live) Serial.print("> ");
      }
    } else if (g_lineLen < sizeof(g_line) - 1) {
      g_line[g_lineLen++] = c;
    }
  }

  if (g_live) liveCycle();
  else kl.tick();
}
