// K-line (ISO 9141 / ISO 14230) prin transceiver L9637D.
// Formate suportate (detectie automata):
//   KWP2000*  : B8 <tgt> <src> <len> <date> <XOR>        (EDIABAS concept 0x010D, 8E1, fara init)
//   BMW-FAST  : 8x <tgt> <src> [len] <date> <SUMA>       (ISO 14230, 8N1, fara init / fast-init)
//   OBD       : Cx 33 F1 <date> <SUMA>                   (ISO 14230-4, fast-init sau 5-baud)
//               68 6A F1 <date> <SUMA>                   (ISO 9141-2, 5-baud)
#pragma once
#include "transport.h"

namespace pdde {

enum KFraming : uint8_t { KF_KWPSTAR = 0, KF_ISO = 1, KF_ISO_FUNC = 2, KF_ISO9141 = 3 };
enum KInit : uint8_t { KI_NONE = 0, KI_FAST = 1, KI_5BAUD = 2 };

struct KProfile {
  const char* name;
  KFraming framing;
  KInit init;
  uint32_t baud;
  bool even;       // paritate para (8E1)
  uint8_t target;  // 0x12 = DDE (fizic), 0x33 = OBD (functional)
  uint8_t p3ms;    // pauza minima intre raspuns si cererea urmatoare
};

extern const KProfile K_PROFILES[];
extern const int K_PROFILE_COUNT;
static const uint16_t K_MASK_ALL = 0x7F;
static const uint16_t K_MASK_OBD = (1u << 5) | (1u << 6);

enum LineTestResult { LT_OK = 0, LT_STUCK_LOW = 1, LT_NO_LOOP = 2 };

class KLine : public IDiagTransport {
 public:
  KLine(IByteLink& link, IClock& clk);

  const char* name() const override { return _name; }
  bool connect(ILog& log) override;  // test cablaj + detectie automata a protocolului
  bool connectProfile(int idx, ILog& log);
  void disconnect() override;
  bool connected() const override { return _connected; }
  int request(const uint8_t* req, int reqLen, uint8_t* rsp, int rspMax, uint32_t timeoutMs) override;
  int requestMulti(const uint8_t* req, int reqLen, PayloadCb cb, void* ctx, uint32_t timeoutMs) override;
  void idle() override;
  bool supportsBmw() const override { return _connected && _target != 0x33; }
  void suspend() override;

  int lineTest();
  int profileIndex() const { return _connected ? _pi : -1; }
  int lastError() const { return _lastErr; }
  void setPreferred(int idx) { _pref = idx; }
  void setForced(int idx) { _forced = idx; }
  void setMask(uint16_t m) { _mask = m; }
  void setP4(uint8_t ms) { _p4cfg = ms; }
  void setP3(uint8_t ms) { _p3cfg = ms; }
  void applyP3(uint8_t ms) { _p3 = ms ? ms : _p->p3ms; }  // aplicat imediat (auto-optimizare)
  uint8_t p3() const { return _p3; }
  void setEcho(bool on) { _echoOn = on; }
  void setStopOnSuspend(bool on) { _stopOnSuspend = on; }
  bool stopOnSuspend() const { return _stopOnSuspend; }
  uint8_t keyByte1() const { return _kb1; }
  uint8_t keyByte2() const { return _kb2; }

  static const uint32_t P1_MAX = 40;         // pauza maxima intre octetii unui cadru ECU
  static const uint32_t GAP_9141 = 23;       // sfarsit de cadru ISO 9141 (P1max = 20 ms)
  static const uint32_t ECHO_TIMEOUT = 50;
  static const uint32_t PROBE_TIMEOUT = 500;
  static const uint32_t MULTI_GAP = 150;     // asteptare cadre suplimentare (P2max 50 ms + marja)
  static const uint32_t PENDING_TIMEOUT = 5100;  // dupa 7F xx 78 (P2* max 5 s)
  static const uint32_t W5_IDLE = 300;       // linie libera inainte de init
  static const uint8_t FAILS_TO_DROP = 6;

 private:
  int exec(const uint8_t* req, int n, uint8_t* rsp, int max, uint32_t timeoutMs, PayloadCb cb, void* ctx);
  int transact(const uint8_t* req, int n, uint8_t* rsp, int max, uint32_t timeoutMs, PayloadCb cb, void* ctx);
  int sendFrame(const uint8_t* d, int n);
  int recvFrame(uint8_t* payload, int max, uint32_t firstTimeoutMs);
  void drain();
  bool fastInit();
  bool slowInit();
  bool activate();
  bool reinit();
  void waitP3();
  void idleWait(uint32_t ms);
  uint32_t lastActivity() const;
  void noteResult(int r);

  IByteLink& _l;
  IClock& _c;
  const KProfile* _p;
  int _pi, _pref, _forced;
  uint16_t _mask;
  bool _connected, _active, _needInit, _echoOn, _stopOnSuspend;
  KFraming _fr;
  uint8_t _target;
  uint8_t _p3, _p3cfg, _p4, _p4cfg;
  uint32_t _lastRx, _lastTx;
  uint8_t _fails;
  uint8_t _kb1, _kb2;
  int _lastErr;
  ILog* _log;
  char _name[48];
  uint8_t _tf[272];  // cadru trimis
  uint8_t _rf[272];  // cadru primit (brut)
  uint8_t _rx[264];  // payload intern
};

}  // namespace pdde
