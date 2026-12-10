#include "KLine.h"
#include <string.h>

const char* kerrStr(KErr e) {
  switch (e) {
    case KErr::Ok:           return "OK";
    case KErr::NotConnected: return "nu exista conexiune";
    case KErr::NoEcho:       return "fara ecou (verifica L9637D: 12V pe VS, 5V pe VCC, RX, pull-up 510R pe K)";
    case KErr::EchoMismatch: return "ecou gresit (coliziune pe linie / zgomot / nivel logic)";
    case KErr::Timeout:      return "ECU nu raspunde";
    case KErr::BadHeader:    return "antet invalid";
    case KErr::BadChecksum:  return "checksum gresit";
    case KErr::Overflow:     return "cadru prea lung";
    case KErr::Negative:     return "raspuns negativ (7F)";
    case KErr::InitFailed:   return "initializare esuata";
    case KErr::BadArg:       return "argument invalid";
  }
  return "?";
}

const char* protoName(Proto p) {
  switch (p) {
    case Proto::BmwFast: return "BMW-FAST 115200";
    case Proto::Kwp2000: return "KWP2000 fast-init 10400 (fizic)";
    case Proto::ObdKwp:  return "ISO 14230-4 OBD 10400 (functional)";
    default:             return "niciunul";
  }
}

// Coduri de raspuns negativ ISO 14230-3
const char* nrcStr(uint8_t nrc) {
  switch (nrc) {
    case 0x10: return "generalReject";
    case 0x11: return "serviceNotSupported";
    case 0x12: return "subFunctionNotSupported-invalidFormat";
    case 0x21: return "busy-repeatRequest";
    case 0x22: return "conditionsNotCorrect";
    case 0x23: return "routineNotComplete";
    case 0x31: return "requestOutOfRange";
    case 0x33: return "securityAccessDenied";
    case 0x35: return "invalidKey";
    case 0x36: return "exceedNumberOfAttempts";
    case 0x37: return "requiredTimeDelayNotExpired";
    case 0x78: return "responsePending";
    case 0x80: return "serviceNotSupportedInActiveSession";
    default:   return "necunoscut";
  }
}

void KLine::setTiming(Proto p) {
  timing_ = p;
  if (p == Proto::BmwFast) {
    baud_ = 115200; p4_ = 0; p1_ = 50; p2_ = 1000; p2ext_ = 5000; p3_ = 55; ka_ = 0;
  } else {
    baud_ = 10400;  p4_ = 5; p1_ = 50; p2_ = 150;  p2ext_ = 5000; p3_ = 55; ka_ = 2000;
  }
}

int KLine::readByte(uint32_t timeoutMs) {
  const uint32_t t0 = port_.ms();
  for (;;) {
    int c = port_.read();
    if (c >= 0) return c;
    if ((uint32_t)(port_.ms() - t0) >= timeoutMs) return -1;
    port_.idle();
  }
}

void KLine::drainRx() {
  while (port_.read() >= 0) {}
}

void KLine::waitSince(uint32_t sinceMs, uint32_t gapMs) {
  while ((uint32_t)(port_.ms() - sinceMs) < gapMs) port_.idle();
}

KErr KLine::sendFrame(uint8_t fmt, uint8_t tgt, const uint8_t* data, size_t n, bool waitP3) {
  if (n == 0 || n > 255) return KErr::BadArg;
  uint8_t buf[4 + 255 + 1];
  size_t k = 0;
  buf[k++] = (n <= 63) ? (uint8_t)(fmt | n) : fmt;
  buf[k++] = tgt;
  buf[k++] = TESTER;
  if (n > 63) buf[k++] = (uint8_t)n;
  memcpy(buf + k, data, n);
  k += n;
  uint8_t cs = 0;
  for (size_t i = 0; i < k; i++) cs += buf[i];
  buf[k++] = cs;

  if (waitP3) waitSince(lastActivity_, p3_);
  drainRx();
  if (log_) log_(">>", buf, k);

  if (p4_ == 0) {
    port_.write(buf, k);
  } else {
    for (size_t i = 0; i < k; i++) {
      port_.write(&buf[i], 1);                  // write() asteapta terminarea emisiei
      const uint32_t t = port_.us();
      if (i + 1 < k) while ((uint32_t)(port_.us() - t) < (uint32_t)p4_ * 1000u) port_.delayUs(100);
    }
  }
  lastActivity_ = port_.ms();

  // L9637D: tot ce emitem pe K se intoarce pe RX -> citim si verificam ecoul
  // timeout ecou 20 ms < P2min (25 ms): lipsa ecoului nu se confunda cu raspunsul ECU
  for (size_t i = 0; i < k; i++) {
    int c = readByte(20);
    if (c < 0) return (i == 0) ? KErr::NoEcho : KErr::EchoMismatch;
    if ((uint8_t)c != buf[i]) return KErr::EchoMismatch;
  }
  lastActivity_ = port_.ms();
  return KErr::Ok;
}

KErr KLine::recvFrame(KFrame& f, uint32_t firstByteTimeoutMs) {
  uint8_t raw[8];
  size_t r = 0;
  uint8_t sum = 0;
  f.len = 0;

  int c = readByte(firstByteTimeoutMs);
  if (c < 0) return KErr::Timeout;
  f.fmt = (uint8_t)c; sum += f.fmt; raw[r++] = f.fmt;

  const bool hasAddr = (f.fmt & 0xC0) != 0;   // 00 = fara adrese (ISO 14230-2)
  f.tgt = f.src = 0;
  if (hasAddr) {
    int t = readByte(p1_), s = (t < 0) ? -1 : readByte(p1_);
    if (t < 0 || s < 0) return KErr::BadHeader;
    f.tgt = (uint8_t)t; f.src = (uint8_t)s;
    sum = (uint8_t)(sum + f.tgt + f.src);
    raw[r++] = f.tgt; raw[r++] = f.src;
  }

  uint16_t len = f.fmt & 0x3F;
  if (len == 0) {                               // lungime in octet separat
    int l = readByte(p1_);
    if (l < 0) return KErr::BadHeader;
    sum += (uint8_t)l; raw[r++] = (uint8_t)l;
    len = (uint8_t)l;
    if (len == 0) {                             // BMW-FAST: lungime pe 2 octeti
      int hi = readByte(p1_), lo = (hi < 0) ? -1 : readByte(p1_);
      if (hi < 0 || lo < 0) return KErr::BadHeader;
      sum = (uint8_t)(sum + hi + lo);
      raw[r++] = (uint8_t)hi; raw[r++] = (uint8_t)lo;
      len = (uint16_t)((hi << 8) | lo);
    }
  }
  if (len == 0) return KErr::BadHeader;

  for (uint16_t i = 0; i < len; i++) {
    int b = readByte(p1_);
    if (b < 0) { lastActivity_ = port_.ms(); return KErr::Timeout; }
    if (i < KFrame::MAX) f.data[i] = (uint8_t)b;
    sum += (uint8_t)b;
  }
  int cs = readByte(p1_);
  lastActivity_ = port_.ms();
  if (cs < 0) return KErr::Timeout;

  f.len = (len <= KFrame::MAX) ? len : KFrame::MAX;
  if (log_) {
    uint8_t lb[8 + KFrame::MAX + 1];
    memcpy(lb, raw, r);
    memcpy(lb + r, f.data, f.len);
    lb[r + f.len] = (uint8_t)cs;
    log_("<<", lb, r + f.len + 1);
  }
  if ((uint8_t)cs != sum) return KErr::BadChecksum;
  if (len > KFrame::MAX) return KErr::Overflow;
  return KErr::Ok;
}

KErr KLine::fastInit(uint8_t fmt, uint8_t tgt) {
  // ISO 14230-2: linie libera W5 >= 300 ms, apoi TiniL = 25 ms jos + 25 ms sus (TWuP = 50 ms),
  // urmat imediat de StartCommunication (0x81).
  waitSince(lastActivity_, 300);
  drainRx();
  const uint32_t t0 = port_.us();
  port_.setTxLow(true);
  while ((uint32_t)(port_.us() - t0) < 25000u) port_.delayUs(100);
  const uint32_t t1 = port_.us();
  port_.setTxLow(false);
  while ((uint32_t)(port_.us() - t1) < 25000u) port_.delayUs(100);
  drainRx();                                    // ecoul impulsului de wake-up

  const uint8_t sc = 0x81;                      // startCommunication
  KErr e = sendFrame(fmt, tgt, &sc, 1, false);
  if (e != KErr::Ok) return e;

  KFrame f;
  for (int guard = 0; guard < 8; guard++) {
    e = recvFrame(f, p2_);
    if (e != KErr::Ok) return e;
    if ((f.fmt & 0xC0) && f.tgt != TESTER) continue;
    if (f.len >= 3 && f.data[0] == 0xC1) {      // raspuns pozitiv + key bytes
      kb_[0] = f.data[1]; kb_[1] = f.data[2];
      responder_ = f.src;
      return KErr::Ok;
    }
    if (f.len >= 3 && f.data[0] == 0x7F) { lastNrc_ = f.data[2]; return KErr::InitFailed; }
  }
  return KErr::InitFailed;
}

KErr KLine::connect(Proto p, uint8_t ecu) {
  disconnect();
  if (p == Proto::None) return KErr::BadArg;
  ecu_ = ecu;
  responder_ = 0;
  lastNrc_ = 0;
  kaFails_ = 0;
  kb_[0] = kb_[1] = 0;
  setTiming(p);
  port_.begin(baud_);
  drainRx();

  if (p == Proto::BmwFast) {
    // BMW-FAST nu are init: orice cadru valid de la ECU confirma legatura.
    proto_ = p;
    const uint8_t probe[] = {0x1A, 0x80};       // readECUIdentification
    KFrame f;
    KErr e = request(probe, sizeof probe, f);
    if (e == KErr::Ok || e == KErr::Negative) return KErr::Ok;
    proto_ = Proto::None;
    return e;
  }

  const uint8_t fmt = (p == Proto::ObdKwp) ? 0xC0 : 0x80;
  const uint8_t tgt = (p == Proto::ObdKwp) ? OBD_FUNC : ecu_;
  KErr e = KErr::InitFailed;
  for (int attempt = 0; attempt < 2; attempt++) {
    e = fastInit(fmt, tgt);
    if (e == KErr::Ok) {
      proto_ = p;
      return KErr::Ok;
    }
    if (e == KErr::NoEcho) break;               // problema hardware, nu are rost
  }
  return e;
}

Proto KLine::scan(uint8_t ecu) {
  const Proto order[] = {Proto::BmwFast, Proto::Kwp2000, Proto::ObdKwp};
  for (Proto p : order) {
    KErr e = connect(p, ecu);
    if (e == KErr::Ok) return p;
    if (e == KErr::NoEcho) return Proto::None;
  }
  return Proto::None;
}

void KLine::disconnect() {
  if (proto_ == Proto::Kwp2000 || proto_ == Proto::ObdKwp) {
    const uint8_t sp = 0x82;                    // stopCommunication
    KFrame f;
    request(&sp, 1, f);
  }
  proto_ = Proto::None;
}

KErr KLine::request(const uint8_t* req, size_t n, KFrame& resp) {
  if (!connected()) return KErr::NotConnected;
  if (n == 0 || n > 255) return KErr::BadArg;
  const uint8_t fmt = (proto_ == Proto::ObdKwp) ? 0xC0 : 0x80;
  const uint8_t tgt = (proto_ == Proto::ObdKwp) ? OBD_FUNC : ecu_;

  KErr e = sendFrame(fmt, tgt, req, n, true);
  if (e != KErr::Ok) return e;

  uint32_t timeout = p2_;
  for (int guard = 0; guard < 32; guard++) {
    e = recvFrame(resp, timeout);
    if (e != KErr::Ok) return e;
    if ((resp.fmt & 0xC0) && resp.tgt != TESTER) continue;     // nu e pentru tester
    if (resp.len >= 3 && resp.data[0] == 0x7F && resp.data[1] == req[0]) {
      lastNrc_ = resp.data[2];
      if (lastNrc_ == 0x78) { timeout = p2ext_; continue; }   // ECU cere timp
      return KErr::Negative;
    }
    if (resp.len >= 1 && resp.data[0] == (uint8_t)(req[0] + 0x40)) {
      lastNrc_ = 0;
      if (resp.fmt & 0xC0) responder_ = resp.src;
      return KErr::Ok;
    }
    // cadru nelegat de cererea curenta (alt ECU / raspuns intarziat) -> ignorat
  }
  return KErr::Timeout;
}

KErr KLine::receiveMore(KFrame& resp, uint16_t timeoutMs) {
  for (int guard = 0; guard < 16; guard++) {
    KErr e = recvFrame(resp, timeoutMs);
    if (e != KErr::Ok) return e;
    if ((resp.fmt & 0xC0) && resp.tgt != TESTER) continue;
    return KErr::Ok;
  }
  return KErr::Timeout;
}

void KLine::tick() {
  if (!connected() || ka_ == 0) return;
  if ((uint32_t)(port_.ms() - lastActivity_) < ka_) return;
  static const uint8_t kaObd[] = {0x01, 0x00};  // PID 00 e obligatoriu pentru orice ECU OBD
  static const uint8_t kaKwp[] = {0x3E, 0x01};  // testerPresent
  KFrame f;
  KErr e = (proto_ == Proto::ObdKwp) ? request(kaObd, 2, f) : request(kaKwp, 2, f);
  if (e == KErr::Ok || e == KErr::Negative) kaFails_ = 0;
  else if (++kaFails_ >= 2) proto_ = Proto::None;   // sesiune pierduta
}

KErr KLine::echoTest(uint32_t baud) {
  proto_ = Proto::None;
  port_.begin(baud);
  drainRx();
  const uint8_t pat[] = {0x55, 0xAA, 0x00, 0xFF, 0x0F, 0xF0, 0x81, 0x12};
  port_.write(pat, sizeof pat);
  lastActivity_ = port_.ms();
  for (size_t i = 0; i < sizeof pat; i++) {
    int c = readByte(50);
    if (c < 0) return (i == 0) ? KErr::NoEcho : KErr::EchoMismatch;
    if ((uint8_t)c != pat[i]) return KErr::EchoMismatch;
  }
  return KErr::Ok;
}
