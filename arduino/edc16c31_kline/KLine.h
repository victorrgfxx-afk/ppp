// KLine.h - transport K-line pentru BMW DDE (Bosch EDC16C31) cu L9637D
//
// Protocoale:
//   BmwFast : BMW-FAST (KWP2000 BMW), 115200 8N1, fara init, adresare fizica
//   Kwp2000 : ISO 14230 (KWP2000), 10400 8N1, fast init, adresare fizica
//   ObdKwp  : ISO 14230-4 (OBD/EOBD), 10400 8N1, fast init, adresare functionala 0x33
//
// Cadru (ISO 14230-2 / BMW-FAST):
//   [FMT][TGT][SRC]([LEN])[DATA...][CS]
//   FMT = 0x80|len (fizic) sau 0xC0|len (functional); len 1..63 in FMT,
//   altfel FMT=0x80 + octet LEN; BMW-FAST: LEN=0 -> lungime pe 2 octeti.
//   CS  = suma tuturor octetilor modulo 256.
#pragma once
#include <stdint.h>
#include <stddef.h>

// Abstractizare hardware (ESP32 in .ino, simulator in test/)
class KPort {
public:
  virtual ~KPort() {}
  virtual void     begin(uint32_t baud) = 0;                 // (re)configureaza UART-ul
  virtual void     setTxLow(bool low) = 0;                   // forteaza K-line in 0 (fast init)
  virtual void     write(const uint8_t* d, size_t n) = 0;    // blocheaza pana la terminarea emisiei
  virtual int      read() = 0;                               // -1 daca bufferul e gol
  virtual uint32_t ms() = 0;
  virtual uint32_t us() = 0;
  virtual void     delayUs(uint32_t us) = 0;
  virtual void     idle() = 0;                               // cedeaza CPU in buclele de asteptare
};

enum class Proto : uint8_t { None = 0, BmwFast, Kwp2000, ObdKwp };

enum class KErr : uint8_t {
  Ok = 0, NotConnected, NoEcho, EchoMismatch, Timeout,
  BadHeader, BadChecksum, Overflow, Negative, InitFailed, BadArg
};

const char* kerrStr(KErr e);
const char* protoName(Proto p);
const char* nrcStr(uint8_t nrc);

struct KFrame {
  static const uint16_t MAX = 300;
  uint8_t  fmt = 0, tgt = 0, src = 0;
  uint16_t len = 0;               // octeti utili in data[] (incepe cu SID-ul raspunsului)
  uint8_t  data[MAX];
};

typedef void (*KLogFn)(const char* dir, const uint8_t* d, size_t n);

class KLine {
public:
  static const uint8_t TESTER   = 0xF1;   // adresa tester-ului
  static const uint8_t OBD_FUNC = 0x33;   // adresa functionala OBD (ISO 14230-4)

  explicit KLine(KPort& p) : port_(p) {}

  KErr  connect(Proto p, uint8_t ecu);
  Proto scan(uint8_t ecu);                // incearca pe rand BmwFast -> Kwp2000 -> ObdKwp
  void  disconnect();

  // Trimite un serviciu (ex. {0x18,0x02,0xFF,0xFF}) si asteapta raspunsul.
  // Trateaza 0x78 (responsePending). La 0x7F intoarce KErr::Negative + lastNrc().
  KErr  request(const uint8_t* req, size_t n, KFrame& resp);
  // Cadre suplimentare dupa request() (ex. OBD mod 03 pe K-line = mai multe cadre).
  KErr  receiveMore(KFrame& resp, uint16_t timeoutMs);
  void  tick();                           // keep-alive (apelat din loop())
  KErr  echoTest(uint32_t baud);          // test hardware fara ECU (ecoul L9637D)

  bool    connected() const { return proto_ != Proto::None; }
  Proto   proto()     const { return proto_; }
  uint8_t ecu()       const { return ecu_; }
  uint8_t responder() const { return responder_; }   // adresa ECU care a raspuns
  uint8_t lastNrc()   const { return lastNrc_; }
  const uint8_t* keyBytes() const { return kb_; }
  void    setLog(KLogFn fn) { log_ = fn; }

private:
  void  setTiming(Proto p);
  KErr  fastInit(uint8_t fmt, uint8_t tgt);
  KErr  sendFrame(uint8_t fmt, uint8_t tgt, const uint8_t* data, size_t n, bool waitP3);
  KErr  recvFrame(KFrame& f, uint32_t firstByteTimeoutMs);
  int   readByte(uint32_t timeoutMs);
  void  drainRx();
  void  waitSince(uint32_t sinceMs, uint32_t gapMs);

  KPort&   port_;
  Proto    proto_ = Proto::None;
  Proto    timing_ = Proto::None;
  uint8_t  ecu_ = 0x12;
  uint8_t  responder_ = 0;
  uint8_t  kb_[2] = {0, 0};
  uint8_t  lastNrc_ = 0;
  uint8_t  kaFails_ = 0;
  uint32_t lastActivity_ = 0;   // ms: sfarsitul ultimului cadru pe linie
  KLogFn   log_ = nullptr;

  // Temporizari (ms). Valori din ISO 14230-2/-4; P1 si P2 cu marja de siguranta.
  uint32_t baud_ = 10400;
  uint8_t  p4_ = 5;        // pauza intre octetii tester-ului (P4min = 5 ms)
  uint16_t p1_ = 50;       // timeout intre octetii ECU (P1max = 20 ms + marja)
  uint16_t p2_ = 150;      // timeout raspuns (P2max = 50 ms + marja)
  uint16_t p2ext_ = 5000;  // timeout dupa NRC 0x78 (P2*max = 5000 ms)
  uint16_t p3_ = 55;       // pauza minima raspuns -> cerere noua (P3min = 55 ms)
  uint16_t ka_ = 2000;     // keep-alive (P3max = 5000 ms)
};
