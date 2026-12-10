// Mock minimal Arduino-ESP32 pentru compilarea si rularea sketch-ului pe PC
#pragma once
#include <cctype>
#include <cstdarg>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstring>

#define F(x) (x)
#define SERIAL_8N1 0x800001c
#define OUTPUT 0x03
#define LOW 0
#define HIGH 1

uint32_t millis();
uint32_t micros();
void delay(uint32_t ms);
void delayMicroseconds(uint32_t us);
void pinMode(uint8_t pin, uint8_t mode);
void digitalWrite(uint8_t pin, uint8_t val);

class HardwareSerial {
public:
  explicit HardwareSerial(int uart) : uart_(uart) {}
  void begin(unsigned long baud, uint32_t config = SERIAL_8N1, int8_t rx = -1, int8_t tx = -1);
  void end();
  size_t setRxBufferSize(size_t n) { return n; }
  size_t write(const uint8_t* d, size_t n);
  void flush() {}
  int read();
  int available();
  int printf(const char* fmt, ...) __attribute__((format(printf, 2, 3)));
  size_t print(const char* s);
  size_t print(char c);
  size_t println(const char* s = "");
private:
  int uart_;
};
extern HardwareSerial Serial;
