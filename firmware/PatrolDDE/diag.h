// Motorul de diagnoza: comenzi text de la aplicatie, citire ciclica (BMW 2C 10 + OBD mod 01),
// erori (citire/stergere), identificare, scanare ID-uri, RAW. Iesire: linii JSON.
#pragma once
#include "kline.h"
#include "transport.h"
#include "util.h"

namespace pdde {

class IOut {
 public:
  virtual ~IOut() {}
  virtual void line(const char* s) = 0;
};

struct Config {
  int8_t kForce;  // -1 = automat, altfel indexul profilului K-line
  int8_t kPref;   // ultimul profil reusit (invatat automat)
  uint8_t p4;     // ms intre octetii trimisi (0 = cadru continuu)
  uint8_t p3;     // ms intre raspuns si cererea urmatoare (0 = implicit profil)
  uint8_t echo;   // 1 = interfata cu ecou (L9637D)
  uint8_t can;    // 0 = doar K-line, 1 = CAN daca K-line esueaza, 2 = doar CAN
  uint8_t aux;    // 1 = sesiune OBD separata daca DDE nu raspunde la OBD pe legatura BMW
  uint8_t adc;    // 1 = trimite tensiunea de pe ADC_PIN
  Config() : kForce(-1), kPref(-1), p4(0), p3(0), echo(1), can(0), aux(1), adc(0) {}
};

class IConfigStore {
 public:
  virtual ~IConfigStore() {}
  virtual void save(const Config& c) = 0;
};

class IAdc {
 public:
  virtual ~IAdc() {}
  virtual int readMv() = 0;
};

struct Links {
  KLine* kmain;
  KLine* kaux;  // a doua instanta pe aceeasi linie, doar pentru OBD
  IDiagTransport* can;
  IDiagTransport* sim;
  Links() : kmain(nullptr), kaux(nullptr), can(nullptr), sim(nullptr) {}
};

class Diag : public ILog {
 public:
  Diag(IClock& clk, IOut& out, const Links& links, Config& cfg, IConfigStore* store, IAdc* adc);
  void command(const char* line);
  void service();
  void log(char level, const char* msg) override;
  bool connected() const { return _main && _main->connected(); }
  bool polling() const { return _mode == MD_POLL; }
  bool demo() const { return _demo; }
  uint32_t cycles() const { return _cycles; }

  static const int MAX_B = 48;
  static const int MAX_O = 40;
  static const int MAX_IDS_PER_REQ = 32;

 private:
  enum Mode { MD_IDLE, MD_POLL, MD_SCAN };
  enum BState { BS_DISCOVER, BS_DEFINE, BS_REREAD, BS_CHUNKS, BS_OFF };
  struct BItem {
    uint16_t id;
    uint8_t size;
    uint8_t st;  // 0 necunoscut, 1 suportat, 2 nesuportat
    uint8_t tries;
  };
  struct OItem {
    uint8_t pid;
    uint8_t fast;
    uint8_t st;
    uint8_t fails;
    uint32_t last;
  };

  // comenzi
  void cmdHello();
  void cmdConnect(char* a);
  void cmdPoll(char* a);
  void cmdDtc();
  void cmdClear(char* a);
  void cmdFf(char* a);
  void cmdInfo();
  void cmdRaw(char* a, bool expert, bool viaObd);
  void cmdScan(char* a);
  void cmdDemo(char* a);
  void cmdCfg(char* a);

  // legatura
  bool doConnect(char which);
  void disconnectAll();
  bool ensureConn();
  void probeObd();
  void tuneP3();
  bool readObdSupport(IDiagTransport* t);
  bool obdSupported(uint8_t pid) const;
  int rq(IDiagTransport* t, const uint8_t* q, int n, uint32_t to);
  int rqMulti(IDiagTransport* t, const uint8_t* q, int n, PayloadCb cb, void* ctx, uint32_t to);
  void select(IDiagTransport* t);

  // citire ciclica
  void resetPoll();
  void pollStep();
  bool bmwStep();
  int okCount() const;
  int sendDefine(int from, int cnt);
  void emitBlock(const int* idx, int cnt, const uint8_t* data);
  bool obdReady(OItem& it);
  void readPid(OItem& it);
  bool obdFastStep();
  void obdSlowStep();
  void adcStep();
  void scanStep();
  void invalidateBlock();

  // erori / info
  void readBmwDtc();
  void readObdDtc(uint8_t mode);
  void readVin();

  // iesire
  void emitSt(const char* s);
  void emitCfg();
  void emitObdSup();
  void emitStat();
  void emitUnsup(char kind, uint16_t id);
  void emitSize(uint16_t id, uint8_t size);
  void emitErr(const char* ctx, const char* msg);
  void emitSimple(const char* t);

  IClock& _c;
  IOut& _o;
  Links _l;
  Config& _cfg;
  IConfigStore* _store;
  IAdc* _adc;

  IDiagTransport* _main;
  IDiagTransport* _cur;
  IDiagTransport* _obd;
  bool _demo;
  char _lastWhich;
  const char* _stName;
  Mode _mode, _prevMode;

  BItem _b[MAX_B];
  int _nb;
  OItem _oi[MAX_O];
  int _no;
  bool _adcPoll;
  int _phase, _oidx, _sidx;
  BState _bs;
  int _chunk, _ck;
  uint8_t _rrFails, _discTo;
  bool _bmwUnsupEmitted;

  uint8_t _obdSup[32];
  bool _obdKnown;

  uint16_t _scanCur, _scanTo, _scanFound;

  uint32_t _reconT, _statT, _adcT;
  uint32_t _rqT;  // momentul trimiterii ultimei cereri (marcaj de timp pentru esantioane)
  uint32_t _cycles, _cyclesAtStat, _reqs, _errs;

  uint8_t _rsp[300];
  char _jb[1600];
};

}  // namespace pdde
