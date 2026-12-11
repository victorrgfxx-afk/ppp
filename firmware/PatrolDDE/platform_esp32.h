// Implementari ESP32 (Arduino core 3.x) pentru interfetele din hal.h + BLE (Nordic UART) + NVS.
#pragma once
#ifdef ARDUINO
#include <Arduino.h>
#include <HardwareSerial.h>

#include "config.h"
#include "diag.h"
#include "hal.h"

#if __has_include(<driver/twai.h>)
#include <driver/twai.h>
#define PDDE_HAS_TWAI 1
#else
#define PDDE_HAS_TWAI 0
#endif

namespace pdde {

class EspClock : public IClock {
 public:
  uint32_t ms() override { return millis(); }
  void delayMs(uint32_t m) override {
    if (m) delay(m);
  }
  void delayUs(uint32_t u) override { delayMicroseconds(u); }
};

// K-line pe un UART hardware. Pentru init (fast/5-baud) pinul TX devine GPIO.
class UartLink : public IByteLink {
 public:
  UartLink(HardwareSerial& ser, int rxPin, int txPin) : _s(ser), _rx(rxPin), _tx(txPin), _on(false) {}
  void begin(uint32_t baud, bool even) override;
  void end() override;
  void setTx(bool high) override { digitalWrite(_tx, high ? HIGH : LOW); }
  int rxLevel() override { return digitalRead(_rx); }
  void write(const uint8_t* d, size_t n) override { _s.write(d, n); }
  void flush() override { _s.flush(); }
  int read(uint32_t timeoutMs) override;
  void clearInput() override {
    if (!_on) return;
    while (_s.available() > 0) _s.read();
  }

 private:
  HardwareSerial& _s;
  int _rx, _tx;
  bool _on;
};

// CAN prin controlerul TWAI intern + transceiver extern (SN65HVD230 / TJA1051T-3).
class TwaiPort : public ICanPort {
 public:
  TwaiPort(int txPin, int rxPin) : _tx(txPin), _rx(rxPin), _installed(false) {}
  bool start() override;
  void stop() override;
  bool send(uint32_t id, const uint8_t* d, uint8_t len) override;
  bool recv(uint32_t* id, uint8_t* d, uint8_t* len, uint32_t timeoutMs) override;

 private:
  bool install(bool listenOnly);
  int _tx, _rx;
  bool _installed;
};

class NvsStore : public IConfigStore {
 public:
  void load(Config& c);
  void save(const Config& c) override;
};

class EspAdc : public IAdc {
 public:
  explicit EspAdc(int pin) : _pin(pin) {}
  int readMv() override;

 private:
  int _pin;
};

// Bluetooth LE: serviciu Nordic UART (NUS). Aplicatia web scrie comenzi pe RX si primeste linii JSON pe TX.
namespace ble {
static const size_t kLineMax = 640;
struct Line {
  char s[kLineMax];
};
void begin(const char* name, QueueHandle_t q);
bool connected();
void send(const char* line);  // adauga '\n' si imparte in bucati de MTU-3
}  // namespace ble

}  // namespace pdde
#endif  // ARDUINO
