// Abstractii hardware: permit rularea logicii de protocol si pe PC (teste) si pe ESP32.
#pragma once
#include <stdint.h>
#include <stddef.h>

namespace pdde {

class IClock {
 public:
  virtual ~IClock() {}
  virtual uint32_t ms() = 0;
  virtual void delayMs(uint32_t ms) = 0;
  virtual void delayUs(uint32_t us) = 0;
};

// Acces la nivel de octet la K-line (UART + control direct al pinului TX pentru init).
class IByteLink {
 public:
  virtual ~IByteLink() {}
  virtual void begin(uint32_t baud, bool evenParity) = 0;  // porneste UART-ul
  virtual void end() = 0;                    // opreste UART-ul; TX devine GPIO iesire (HIGH)
  virtual void setTx(bool high) = 0;         // valid doar dupa end()
  virtual int rxLevel() = 0;                 // nivelul GPIO al pinului RX (valid dupa end())
  virtual void write(const uint8_t* d, size_t n) = 0;
  virtual void flush() = 0;                  // asteapta golirea bufferului TX
  virtual int read(uint32_t timeoutMs) = 0;  // -1 la timeout
  virtual void clearInput() = 0;
};

class ICanPort {
 public:
  virtual ~ICanPort() {}
  virtual bool start() = 0;
  virtual void stop() = 0;
  virtual bool send(uint32_t id, const uint8_t* d, uint8_t len) = 0;
  virtual bool recv(uint32_t* id, uint8_t* d, uint8_t* len, uint32_t timeoutMs) = 0;
};

class ILog {
 public:
  virtual ~ILog() {}
  // level: 'i' info, 'w' warning, 'e' error, 'd' debug
  virtual void log(char level, const char* msg) = 0;
};

}  // namespace pdde
