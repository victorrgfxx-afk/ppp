// Diagnoza BMW pe CAN (PT-CAN 500 kbit/s): tester 0x6F1, ECU 0x600+adresa (DDE = 0x612).
// Primul octet din fiecare cadru = adresa destinatie, urmat de ISO-TP (ISO 15765-2) cu 7 octeti utili.
#pragma once
#include "transport.h"

namespace pdde {

class BmwCan : public IDiagTransport {
 public:
  BmwCan(ICanPort& port, IClock& clk, uint8_t ecu = 0x12, uint8_t tester = 0xF1);
  const char* name() const override { return "CAN 500k BMW 6F1/612"; }
  bool connect(ILog& log) override;
  void disconnect() override;
  bool connected() const override { return _connected; }
  int request(const uint8_t* req, int reqLen, uint8_t* rsp, int rspMax, uint32_t timeoutMs) override;
  int requestMulti(const uint8_t* req, int reqLen, PayloadCb cb, void* ctx, uint32_t timeoutMs) override;
  void idle() override {}

  static const uint32_t N_TIMEOUT = 1000;  // N_Bs / N_Cr
  static const uint32_t PENDING_TIMEOUT = 5100;

 private:
  int send(const uint8_t* d, int n);
  int recv(uint8_t* d, int max, uint32_t timeoutMs);
  int waitFc(uint8_t* bs, uint8_t* st);
  bool sendCan(const uint8_t* d8);
  void drainRx();
  int exec(const uint8_t* req, int n, uint8_t* rsp, int max, uint32_t timeoutMs);

  ICanPort& _p;
  IClock& _c;
  uint8_t _ecu, _tester;
  bool _connected;
  uint8_t _fails;
  uint8_t _buf[512];
};

}  // namespace pdde
