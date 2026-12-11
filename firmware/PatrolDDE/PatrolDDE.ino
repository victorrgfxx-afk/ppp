// Patrol DDE - punte de diagnoza ESP32 pentru BMW DDE5 (Bosch EDC16C31, motor M57) montat pe Nissan Patrol.
//
// Hardware: ESP32 DevKit (WROOM-32) + L9637D pe K-line. Vezi docs/ si aplicatia web (sectiunea Ajutor).
//   L9637D pin 1 RX  -> GPIO16      pin 5 GND -> GND
//   L9637D pin 3 VCC <- 3.3V        pin 6 K   -> K-line DDE / OBD pin 7 (+ 510R catre pin 7 VS)
//   L9637D pin 4 TX  <- GPIO17      pin 7 VS  <- +12V prin dioda 1N4007 (+100nF la masa)
//
// Biblioteci: placa "esp32" de la Espressif (3.x) si NimBLE-Arduino (2.x).
// Placa in Arduino IDE: "ESP32 Dev Module". Comunicare: Bluetooth LE (aplicatia web) sau USB serial 115200.

#include "config.h"
#include "cantp.h"
#include "diag.h"
#include "ecusim.h"
#include "kline.h"
#include "platform_esp32.h"

using namespace pdde;

static EspClock g_clk;
static UartLink g_uart(Serial1, KLINE_RX_PIN, KLINE_TX_PIN);
static KLine g_kline(g_uart, g_clk);
static KLine g_klineObd(g_uart, g_clk);
static TwaiPort g_twai(CAN_TX_PIN, CAN_RX_PIN);
static BmwCan g_can(g_twai, g_clk);
static EcuSim g_sim(g_clk);
static SimTransport g_simT(g_sim, g_clk, 30);
static NvsStore g_nvs;
static EspAdc g_adc(ADC_PIN);
static Config g_cfg;
static QueueHandle_t g_cmdq = nullptr;

class Out : public IOut {
 public:
  void line(const char* s) override {
    Serial.println(s);
    ble::send(s);
  }
};
static Out g_out;
static Diag* g_diag = nullptr;

static char g_serLine[ble::kLineMax];
static size_t g_serLen = 0;

static void pollSerial() {
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n' || c == '\r') {
      if (g_serLen) {
        g_serLine[g_serLen] = 0;
        g_diag->command(g_serLine);
      }
      g_serLen = 0;
    } else if (g_serLen < sizeof(g_serLine) - 1) {
      g_serLine[g_serLen++] = c;
    }
  }
}

static void updateLed() {
#if STATUS_LED_PIN >= 0
  static uint32_t lastCycles = 0, t = 0;
  uint32_t now = millis();
  bool on;
  if (g_diag->connected()) {
    on = true;
    if (g_diag->cycles() != lastCycles) {  // clipeste la fiecare ciclu de citire
      lastCycles = g_diag->cycles();
      t = now;
    }
    if (now - t < 40) on = false;
  } else {
    on = (now % 2000) < 60;  // semn de viata
  }
  digitalWrite(STATUS_LED_PIN, on ? HIGH : LOW);
#endif
}

void setup() {
  Serial.setTxBufferSize(4096);
  Serial.begin(115200);
#if STATUS_LED_PIN >= 0
  pinMode(STATUS_LED_PIN, OUTPUT);
#endif
  g_uart.end();  // TX in repaus (HIGH) cat timp nu comunicam
  g_nvs.load(g_cfg);

  Links links;
  links.kmain = &g_kline;
  links.kaux = &g_klineObd;
  links.can = &g_can;
  links.sim = &g_simT;
  g_diag = new Diag(g_clk, g_out, links, g_cfg, &g_nvs, &g_adc);

  g_cmdq = xQueueCreate(6, sizeof(ble::Line));
  ble::begin(DEVICE_NAME, g_cmdq);
  Serial.println("{\"t\":\"log\",\"l\":\"i\",\"m\":\"PatrolDDE " FW_VERSION " pornit. Comenzi: HELLO, CONNECT, POLL ..., DTC, CLEAR, INFO\"}");
}

void loop() {
  ble::Line l;
  while (g_cmdq && xQueueReceive(g_cmdq, &l, 0) == pdTRUE) g_diag->command(l.s);
  pollSerial();
  g_diag->service();
  updateLed();
  if (!g_diag->polling()) delay(2);
}
