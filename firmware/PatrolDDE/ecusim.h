// Simulator DDE: model de motor (ciclu de 60 s) + raspunsuri la serviciile BMW si OBD.
// Folosit pentru modul DEMO (fara masina) si pentru testele automate.
// Codificarile "brute" ale valorilor BMW din simulator sunt alese de noi (liniare); aplicatia nu le
// cunoaste si le calibreaza singura fata de valorile OBD - exact ca pe masina reala.
#pragma once
#include "transport.h"

namespace pdde {

struct EngineState {
  float t;           // s
  float pedal;       // %
  float rpm;
  float boostSp;     // hPa absolut
  float boostAct;
  float mafSp;       // mg/cursa
  float mafAct;
  float railSp;      // bar
  float railAct;
  float coolant, oil, fuel, iat, ambient;  // grade C
  float speed;       // km/h
  float batt;        // V
  float baro;        // hPa
  float load;        // %
  float egr;         // %
};

class EcuSim {
 public:
  explicit EcuSim(IClock& clk);
  void reset();
  // Un singur raspuns (payload incepand cu SID+0x40 sau 7F). Returneaza lungimea.
  int handle(const uint8_t* q, int n, uint8_t* r, int max);
  // Raspuns pe mai multe cadre (ex. OBD 03 pe K-line, cate 3 coduri pe cadru).
  int handleMulti(const uint8_t* q, int n, PayloadCb cb, void* ctx);
  const EngineState& state() { update(); return _e; }

  // Parametri pentru teste
  int maxBlockIds;        // >0: 2C 10 cu mai multe ID-uri -> 7F 2C 31 (forteaza impartirea blocului)
  bool supportObdOnBmw;   // raspunde si la serviciile OBD (01, 03, 04, 07, 09)
  bool canStyleObdDtc;    // 43 cu octet de numar (stil CAN) in loc de 3 coduri/cadru (stil K-line)

 private:
  void update();
  bool bmwValue(uint16_t id, uint32_t* v, uint8_t* size);
  int obdPid(uint8_t pid, uint8_t* d);
  IClock& _c;
  EngineState _e;
  uint32_t _last;
  bool _init;
  uint16_t _blk[64];
  int _nblk;
  bool _dtcBmw, _dtcObd;
};

class SimTransport : public IDiagTransport {
 public:
  SimTransport(EcuSim& sim, IClock& clk, uint32_t latencyMs = 25) : _s(sim), _c(clk), _lat(latencyMs), _on(false) {}
  const char* name() const override { return "DEMO (simulator DDE)"; }
  bool connect(ILog& log) override;
  void disconnect() override { _on = false; }
  bool connected() const override { return _on; }
  int request(const uint8_t* req, int reqLen, uint8_t* rsp, int rspMax, uint32_t timeoutMs) override;
  int requestMulti(const uint8_t* req, int reqLen, PayloadCb cb, void* ctx, uint32_t timeoutMs) override;
  void idle() override {}

 private:
  EcuSim& _s;
  IClock& _c;
  uint32_t _lat;
  bool _on;
};

}  // namespace pdde
