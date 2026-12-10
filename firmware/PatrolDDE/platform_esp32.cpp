#ifdef ARDUINO
#include "platform_esp32.h"

#include <NimBLEDevice.h>
#include <Preferences.h>

namespace pdde {

// ------------------------------------------------------------------ UART / K-line

void UartLink::begin(uint32_t baud, bool even) {
  if (_on) _s.end();
  _s.setRxBufferSize(1024);  // trebuie apelat inainte de begin()
  _s.begin(baud, even ? SERIAL_8E1 : SERIAL_8N1, _rx, _tx);
  _on = true;
}

void UartLink::end() {
  if (_on) {
    _s.end();
    _on = false;
  }
  pinMode(_tx, OUTPUT);
  digitalWrite(_tx, HIGH);  // linie in repaus (recesiv)
  pinMode(_rx, INPUT_PULLUP);
}

int UartLink::read(uint32_t timeoutMs) {
  if (!_on) {
    if (timeoutMs) delay(timeoutMs);
    return -1;
  }
  uint32_t t0 = millis();
  for (;;) {
    if (_s.available() > 0) return _s.read();
    if (millis() - t0 >= timeoutMs) return -1;
    delay(1);
  }
}

// ------------------------------------------------------------------ CAN (TWAI)

#if PDDE_HAS_TWAI
bool TwaiPort::install(bool listenOnly) {
  twai_general_config_t g =
      TWAI_GENERAL_CONFIG_DEFAULT((gpio_num_t)_tx, (gpio_num_t)_rx, listenOnly ? TWAI_MODE_LISTEN_ONLY : TWAI_MODE_NORMAL);
  g.rx_queue_len = 32;
  g.tx_queue_len = 8;
  twai_timing_config_t t = TWAI_TIMING_CONFIG_500KBITS();
  twai_filter_config_t f = TWAI_FILTER_CONFIG_ACCEPT_ALL();
  if (twai_driver_install(&g, &t, &f) != ESP_OK) return false;
  if (twai_start() != ESP_OK) {
    twai_driver_uninstall();
    return false;
  }
  _installed = true;
  return true;
}

bool TwaiPort::start() {
  stop();
  // 1) 300 ms doar ascultare: daca exista trafic la alta viteza, NU transmitem (nu perturbam reteaua).
  if (!install(true)) return false;
  int frames = 0;
  twai_message_t m;
  uint32_t t0 = millis();
  while (millis() - t0 < 300) {
    if (twai_receive(&m, pdMS_TO_TICKS(20)) == ESP_OK) frames++;
  }
  twai_status_info_t st;
  bool errors = twai_get_status_info(&st) == ESP_OK && st.bus_error_count > 5;
  stop();
  if (frames == 0 && errors) return false;
  // 2) mod normal
  return install(false);
}

void TwaiPort::stop() {
  if (!_installed) return;
  twai_stop();
  twai_driver_uninstall();
  _installed = false;
}

bool TwaiPort::send(uint32_t id, const uint8_t* d, uint8_t len) {
  if (!_installed) return false;
  twai_message_t m;
  memset(&m, 0, sizeof m);
  m.identifier = id;
  m.data_length_code = len > 8 ? 8 : len;
  memcpy(m.data, d, m.data_length_code);
  return twai_transmit(&m, pdMS_TO_TICKS(50)) == ESP_OK;
}

bool TwaiPort::recv(uint32_t* id, uint8_t* d, uint8_t* len, uint32_t timeoutMs) {
  if (!_installed) return false;
  uint32_t t0 = millis();
  for (;;) {
    uint32_t el = millis() - t0;
    if (el > timeoutMs) return false;
    twai_message_t m;
    if (twai_receive(&m, pdMS_TO_TICKS(timeoutMs - el)) != ESP_OK) return false;
    if (m.extd || m.rtr) continue;
    *id = m.identifier;
    *len = m.data_length_code > 8 ? 8 : m.data_length_code;
    memset(d, 0, 8);
    memcpy(d, m.data, *len);
    return true;
  }
}
#else
bool TwaiPort::install(bool) { return false; }
bool TwaiPort::start() { return false; }
void TwaiPort::stop() {}
bool TwaiPort::send(uint32_t, const uint8_t*, uint8_t) { return false; }
bool TwaiPort::recv(uint32_t*, uint8_t*, uint8_t*, uint32_t) { return false; }
#endif

// ------------------------------------------------------------------ NVS

void NvsStore::load(Config& c) {
  Preferences p;
  if (!p.begin("pdde", true)) return;  // prima pornire: valori implicite
  c.kForce = p.getChar("kf", -1);
  c.kPref = p.getChar("kp", -1);
  c.p4 = p.getUChar("p4", 0);
  c.p3 = p.getUChar("p3", 0);
  c.echo = p.getUChar("echo", 1);
  c.can = p.getUChar("can", 0);
  c.aux = p.getUChar("aux", 1);
  c.adc = p.getUChar("adc", 0);
  p.end();
}

void NvsStore::save(const Config& c) {
  Preferences p;
  if (!p.begin("pdde", false)) return;
  p.putChar("kf", c.kForce);
  p.putChar("kp", c.kPref);
  p.putUChar("p4", c.p4);
  p.putUChar("p3", c.p3);
  p.putUChar("echo", c.echo);
  p.putUChar("can", c.can);
  p.putUChar("aux", c.aux);
  p.putUChar("adc", c.adc);
  p.end();
}

int EspAdc::readMv() { return (int)analogReadMilliVolts(_pin); }

// ------------------------------------------------------------------ BLE (Nordic UART Service)

namespace ble {

static const char* NUS_SVC = "6E400001-B5A3-F393-E0A9-E50E24DCCA9E";
static const char* NUS_RX = "6E400002-B5A3-F393-E0A9-E50E24DCCA9E";  // aplicatie -> ESP32 (write)
static const char* NUS_TX = "6E400003-B5A3-F393-E0A9-E50E24DCCA9E";  // ESP32 -> aplicatie (notify)

static NimBLECharacteristic* g_tx = nullptr;
static QueueHandle_t g_q = nullptr;
static volatile bool g_conn = false;
static volatile uint16_t g_mtu = 23;
static char g_rxLine[LINE_MAX];
static size_t g_rxLen = 0;

static void feed(const uint8_t* d, size_t n) {
  for (size_t i = 0; i < n; i++) {
    char c = (char)d[i];
    if (c == '\n' || c == '\r') {
      if (g_rxLen && g_q) {
        Line l;
        memcpy(l.s, g_rxLine, g_rxLen);
        l.s[g_rxLen] = 0;
        xQueueSend(g_q, &l, 0);
      }
      g_rxLen = 0;
    } else if (g_rxLen < LINE_MAX - 1) {
      g_rxLine[g_rxLen++] = c;
    }
  }
}

class ServerCb : public NimBLEServerCallbacks {
  void onConnect(NimBLEServer* s, NimBLEConnInfo& info) override {
    g_conn = true;
    g_mtu = 23;
    g_rxLen = 0;
  }
  void onDisconnect(NimBLEServer* s, NimBLEConnInfo& info, int reason) override {
    g_conn = false;
    if (g_q) {  // aplicatia a plecat: oprim citirea ciclica
      Line l;
      strcpy(l.s, "STOP");
      xQueueSend(g_q, &l, 0);
    }
    NimBLEDevice::startAdvertising();
  }
  void onMTUChange(uint16_t mtu, NimBLEConnInfo& info) override { g_mtu = mtu; }
};

// Compatibil cu NimBLE-Arduino 2.x (onWrite fara valoare) si cu API-ul nou (onWrite cu valoare).
class RxCb : public NimBLECharacteristicCallbacks {
 public:
  void onWrite(NimBLECharacteristic* c, NimBLEConnInfo& info) {
    NimBLEAttValue v = c->getValue();
    feed(v.data(), v.size());
  }
  uint8_t onWrite(NimBLECharacteristic* c, NimBLEAttValue& v, NimBLEConnInfo& info) {
    feed(v.data(), v.size());
    return 0;
  }
};

static ServerCb g_serverCb;
static RxCb g_rxCb;

void begin(const char* name, QueueHandle_t q) {
  g_q = q;
  NimBLEDevice::init(name);
  NimBLEDevice::setMTU(247);
  NimBLEServer* srv = NimBLEDevice::createServer();
  srv->setCallbacks(&g_serverCb, false);
  srv->advertiseOnDisconnect(true);
  NimBLEService* svc = srv->createService(NUS_SVC);
  NimBLECharacteristic* rx = svc->createCharacteristic(NUS_RX, NIMBLE_PROPERTY::WRITE | NIMBLE_PROPERTY::WRITE_NR);
  rx->setCallbacks(&g_rxCb);
  g_tx = svc->createCharacteristic(NUS_TX, NIMBLE_PROPERTY::NOTIFY);
  svc->start();
  NimBLEAdvertising* adv = NimBLEDevice::getAdvertising();
  NimBLEAdvertisementData advData;
  advData.setFlags(0x06);  // LE General Discoverable + BR/EDR nesuportat
  advData.addServiceUUID(NUS_SVC);  // 128 biti: incape alaturi de flag-uri (21 din 31 octeti)
  NimBLEAdvertisementData scanData;
  scanData.setName(name);  // numele merge in raspunsul la scanare
  adv->setAdvertisementData(advData);
  adv->setScanResponseData(scanData);
  adv->enableScanResponse(true);
  adv->start();
}

bool connected() { return g_conn; }

void send(const char* line) {
  if (!g_conn || !g_tx) return;
  size_t n = strlen(line);
  size_t total = n + 1;
  size_t chunk = g_mtu > 23 ? (size_t)g_mtu - 3 : 20;
  if (chunk > 244) chunk = 244;
  uint8_t buf[244];
  size_t pos = 0;
  while (pos < total && g_conn) {
    size_t k = total - pos < chunk ? total - pos : chunk;
    for (size_t i = 0; i < k; i++) buf[i] = (pos + i < n) ? (uint8_t)line[pos + i] : (uint8_t)'\n';
    int tries = 0;
    while (!g_tx->notify(buf, k) && g_conn && tries++ < 25) delay(4);  // buffer BLE plin: asteptam
    pos += k;
  }
}

}  // namespace ble
}  // namespace pdde
#endif  // ARDUINO
