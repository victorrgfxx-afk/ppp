// e2e_test.cpp - ruleaza sketch-ul .ino real pe PC: consola USB simulata + ECU simulat.
// Build (vezi run_tests.sh):
//   g++ -std=c++17 -Imock -I.. -x c++ ../edc16c31_kline.ino -x none e2e_test.cpp ../KLine.cpp ../Obd.cpp
#include <deque>
#include <string>
#include "Arduino.h"
#include "driver/uart.h"
#include "sim_bus.h"

void setup();
void loop();

static SimBus g_bus;
static std::string g_out;
static std::deque<char> g_in;
static bool g_echoStdout = false;

// ---------------- mock Arduino ----------------
HardwareSerial Serial(0);
uint32_t millis() { return (uint32_t)(g_bus.t / 1000); }
uint32_t micros() { return (uint32_t)g_bus.t; }
void delay(uint32_t ms) { g_bus.t += (uint64_t)ms * 1000; }
void delayMicroseconds(uint32_t us) { g_bus.t += us; }
static bool g_gpioMode = false;
void pinMode(uint8_t pin, uint8_t mode) { if (pin == 17 && mode == OUTPUT) g_gpioMode = true; }
void digitalWrite(uint8_t pin, uint8_t val) { if (pin == 17 && g_gpioMode) g_bus.setTxLow(val == LOW); }
int uart_set_line_inverse(uart_port_t n, uint32_t mask) {
  if (n == 2) g_bus.setTxLow((mask & UART_SIGNAL_TXD_INV) != 0);
  return 0;
}

void HardwareSerial::begin(unsigned long baud, uint32_t, int8_t, int8_t) {
  if (uart_) { g_gpioMode = false; g_bus.setBaud((uint32_t)baud); }
}
void HardwareSerial::end() {}
size_t HardwareSerial::write(const uint8_t* d, size_t n) {
  if (uart_) for (size_t i = 0; i < n; i++) g_bus.writeByte(d[i]);
  return n;
}
int HardwareSerial::read() {
  if (uart_) return g_bus.read();
  if (g_in.empty()) return -1;
  char c = g_in.front(); g_in.pop_front(); return (uint8_t)c;
}
int HardwareSerial::available() {
  if (uart_) return (!g_bus.rx.empty() && g_bus.rx.front().at <= g_bus.t) ? 1 : 0;
  return (int)g_in.size();
}
int HardwareSerial::printf(const char* fmt, ...) {
  char b[512];
  va_list ap; va_start(ap, fmt); int n = vsnprintf(b, sizeof b, fmt, ap); va_end(ap);
  g_out += b;
  if (g_echoStdout) fputs(b, stdout);
  return n;
}
size_t HardwareSerial::print(const char* s) { return (size_t)printf("%s", s); }
size_t HardwareSerial::print(char c) { return (size_t)printf("%c", c); }
size_t HardwareSerial::println(const char* s) { return (size_t)printf("%s\n", s); }

// ---------------- utilitare test ----------------
static int g_fail = 0, g_pass = 0;
static void expect(const std::string& out, const char* needle) {
  if (out.find(needle) != std::string::npos) g_pass++;
  else { g_fail++; std::printf("  FAIL: lipseste \"%s\"\n", needle); }
}
static void expectNot(const std::string& out, const char* needle) {
  if (out.find(needle) == std::string::npos) g_pass++;
  else { g_fail++; std::printf("  FAIL: nu trebuia \"%s\"\n", needle); }
}

static std::string cmd(const char* c, int loops = 3) {
  g_out.clear();
  for (const char* p = c; *p; p++) g_in.push_back(*p);
  g_in.push_back('\n');
  for (int i = 0; i < loops; i++) loop();
  return g_out;
}

int main(int argc, char** argv) {
  const std::string sc = argc > 1 ? argv[1] : "obd";
  g_echoStdout = argc > 2;
  std::printf("[e2e %s, FASTINIT_GPIO=%d]\n", sc.c_str(), FASTINIT_GPIO);
  std::string o;

  if (sc == "obd") {
    g_bus.obdFunc = true; g_bus.addr = 0x10;
    setup();
    o = g_out;
    expect(o, "CONECTAT: ISO 14230-4 OBD");
    expect(o, "a raspuns: 0x10");
    expect(o, "Key bytes: EF 8F");

    o = cmd("pids");
    expect(o, " 0C"); expect(o, "Presiune rampa [bar]");

    o = cmd("live", 4);
    expect(o, "Turatie");
    expect(o, "800.0 rpm");
    expect(o, "85.0 C");
    expect(o, "1000.0 bar");
    expect(o, "14.2 V");
    expectNot(o, "---  (");
    o = cmd("x", 2);
    expect(o, "Live oprit");

    o = cmd("dtc");
    expect(o, "MIL: APRINS, erori confirmate raportate: 4");
    expect(o, "P0101"); expect(o, "P0401"); expect(o, "P2263"); expect(o, "P0670");
    expect(o, "in asteptare (mod 07): 1");
    expect(o, "P0234");

    o = cmd("clr");
    expect(o, "Confirma cu: clr da");
    expectNot(o, "Erori sterse");
    o = cmd("clr da");
    expect(o, "Erori sterse");
    expect(o, "memorate (mod 03): 0");

    o = cmd("log on");
    o = cmd("raw 01 0C");
    expect(o, ">> C2 33 F1 01 0C F3");          // cadru functional, checksum corect
    expect(o, "<< 84 F1 10 41 0C 0C 80");
    expect(o, "Raspuns (4 octeti): 41 0C 0C 80");
    cmd("log off");

    o = cmd("raw 0x23 0x01");
    expect(o, "NRC 0x11 serviceNotSupported");
    o = cmd("raw 31 01 02");
    expect(o, "Serviciul 0x31 poate modifica");
    o = cmd("rawx 31 01 02");
    expect(o, "NRC 0x11");
    o = cmd("raw 1G");
    expect(o, "Format: raw 1A 80");

    for (int i = 0; i < 4000; i++) loop();       // 4 s idle: keep-alive din loop()
    o = cmd("raw 01 05");
    expect(o, "41 05 7D");

    o = cmd("test");
    expect(o, "Ecou la 10400 baud: OK");
    expect(o, "Ecou la 115200 baud: OK");
    o = cmd("scan");
    expect(o, "CONECTAT: ISO 14230-4 OBD");
  } else if (sc == "bmw") {
    g_bus.bmwFast = true; g_bus.obdServices = false;
    setup();
    o = g_out;
    expect(o, "CONECTAT: BMW-FAST 115200");

    o = cmd("id");
    expect(o, "7798250 DDE6.0 EDC16C31");

    o = cmd("dtc");
    expect(o, "Erori BMW memorate: 3");
    expect(o, "cod 0x4A0E");
    expect(o, "stare 0x24");
    expect(o, "cod 0x2AAF");

    o = cmd("pids");
    expect(o, "ECU nu accepta OBD mod 01 pe acest protocol");

    o = cmd("clr da");
    expect(o, "Erori sterse");
    expect(o, "Erori BMW memorate: 0");

    o = cmd("disc");
    o = cmd("dtc");
    expect(o, "Nu exista conexiune");
  } else if (sc == "kwp") {
    g_bus.kwpPhys = true; g_bus.obdServices = false; g_bus.strictFF00 = true;
    setup();
    o = g_out;
    expect(o, "CONECTAT: KWP2000 fast-init 10400");
    o = cmd("dtc");
    expect(o, "Erori BMW memorate: 3");
    o = cmd("clr da");
    expect(o, "Erori sterse");                   // prin fallback 14 FF 00
    expect(o, "Erori BMW memorate: 0");
    o = cmd("proto obd");
    expect(o, "EROARE: ECU nu raspunde");
    o = cmd("proto kwp");
    expect(o, "CONECTAT: KWP2000");
  } else if (sc == "none") {
    g_bus.echo = false;
    setup();
    o = g_out;
    expect(o, "Niciun protocol nu a raspuns");
    o = cmd("test");
    expect(o, "Ecou la 10400 baud: fara ecou");
  }

  if (g_bus.p3Viol || g_bus.p4Viol || g_bus.w5Viol) {
    g_fail++;
    std::printf("  FAIL timing: P3=%d P4=%d W5=%d\n", g_bus.p3Viol, g_bus.p4Viol, g_bus.w5Viol);
  }
  std::printf("  %d OK, %d esuate (init reusite: %d, wake-up invalide: %d)\n",
              g_pass, g_fail, g_bus.initOk, g_bus.wakeBad);
  return g_fail ? 1 : 0;
}
