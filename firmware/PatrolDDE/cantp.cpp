#include "cantp.h"

#include <string.h>

namespace pdde {

BmwCan::BmwCan(ICanPort& port, IClock& clk, uint8_t ecu, uint8_t tester)
    : _p(port), _c(clk), _ecu(ecu), _tester(tester), _connected(false), _fails(0) {}

bool BmwCan::sendCan(const uint8_t* d8) { return _p.send(0x600u + _tester, d8, 8); }

void BmwCan::drainRx() {
  uint32_t id;
  uint8_t f[8], len;
  for (int i = 0; i < 64 && _p.recv(&id, f, &len, 0); i++) {
  }
}

bool BmwCan::connect(ILog& log) {
  disconnect();
  if (!_p.start()) {
    log.log('e', "CAN: controlerul TWAI nu porneste (pini CAN_TX/CAN_RX? transceiver alimentat?)");
    return false;
  }
  _connected = true;
  _fails = 0;
  uint8_t q[2] = {0x1A, 0x80};
  for (int t = 0; t < 2; t++) {
    int r = exec(q, 2, _buf, sizeof _buf, 400);
    if (r > 0) {
      log.log('i', "Conectat: CAN 500k BMW (DDE 0x12)");
      return true;
    }
  }
  log.log('w', "CAN: DDE nu raspunde la 0x6F1 (verifica CAN-H/CAN-L, 500 kbit/s, terminatie 120R)");
  disconnect();
  return false;
}

void BmwCan::disconnect() {
  if (_connected) _p.stop();
  _connected = false;
}

int BmwCan::waitFc(uint8_t* bs, uint8_t* st) {
  uint32_t t0 = _c.ms();
  for (;;) {
    uint32_t el = _c.ms() - t0;
    if (el >= N_TIMEOUT) return TR_TIMEOUT;
    uint32_t id;
    uint8_t f[8], len;
    if (!_p.recv(&id, f, &len, N_TIMEOUT - el)) return TR_TIMEOUT;
    if (id != 0x600u + _ecu || len < 4 || f[0] != _tester || (f[1] & 0xF0) != 0x30) continue;
    uint8_t fs = f[1] & 0x0F;
    if (fs == 1) {  // WAIT
      t0 = _c.ms();
      continue;
    }
    if (fs != 0) return TR_OVERFLOW;
    *bs = f[2];
    *st = f[3];
    return 0;
  }
}

int BmwCan::send(const uint8_t* d, int n) {
  uint8_t f[8];
  if (n <= 0) return TR_FORMAT;
  if (n <= 6) {
    memset(f, 0, 8);
    f[0] = _ecu;
    f[1] = (uint8_t)n;
    memcpy(f + 2, d, (size_t)n);
    return sendCan(f) ? 0 : TR_BUS;
  }
  if (n > 4095) return TR_OVERFLOW;
  memset(f, 0, 8);
  f[0] = _ecu;
  f[1] = (uint8_t)(0x10 | (n >> 8));
  f[2] = (uint8_t)(n & 0xFF);
  memcpy(f + 3, d, 5);
  if (!sendCan(f)) return TR_BUS;
  int pos = 5;
  uint8_t sn = 1;
  while (pos < n) {
    uint8_t bs = 0, st = 0;
    int e = waitFc(&bs, &st);
    if (e < 0) return e;
    int cnt = 0;
    while (pos < n && (bs == 0 || cnt < bs)) {
      memset(f, 0, 8);
      f[0] = _ecu;
      f[1] = (uint8_t)(0x20 | (sn & 0x0F));
      int k = n - pos;
      if (k > 6) k = 6;
      memcpy(f + 2, d + pos, (size_t)k);
      pos += k;
      sn++;
      cnt++;
      if (!sendCan(f)) return TR_BUS;
      if (pos < n) {
        if (st > 0 && st <= 0x7F)
          _c.delayMs(st);
        else if (st >= 0xF1 && st <= 0xF9)
          _c.delayUs((uint32_t)(st - 0xF0) * 100u);
      }
    }
  }
  return 0;
}

int BmwCan::recv(uint8_t* d, int max, uint32_t timeoutMs) {
  uint32_t t0 = _c.ms();
  int total = -1, pos = 0;
  uint8_t sn = 1;
  for (;;) {
    uint32_t lim = total < 0 ? timeoutMs : N_TIMEOUT;
    uint32_t el = _c.ms() - t0;
    if (el >= lim) return total < 0 ? TR_TIMEOUT : TR_FORMAT;
    uint32_t id;
    uint8_t f[8], len;
    if (!_p.recv(&id, f, &len, lim - el)) return total < 0 ? TR_TIMEOUT : TR_FORMAT;
    if (id != 0x600u + _ecu || len < 2 || f[0] != _tester) continue;
    uint8_t pci = f[1] >> 4;
    if (total < 0) {
      if (pci == 0) {
        int n = f[1] & 0x0F;
        if (n == 0 || n > 6 || n > len - 2) return TR_FORMAT;
        if (n > max) return TR_OVERFLOW;
        memcpy(d, f + 2, (size_t)n);
        return n;
      }
      if (pci == 1 && len >= 8) {
        total = ((f[1] & 0x0F) << 8) | f[2];
        if (total < 7) return TR_FORMAT;
        if (total > max) return TR_OVERFLOW;
        memcpy(d, f + 3, 5);
        pos = 5;
        uint8_t fc[8] = {_ecu, 0x30, 0x00, 0x00, 0, 0, 0, 0};  // ContinueToSend, BS=0, STmin=0
        if (!sendCan(fc)) return TR_BUS;
        t0 = _c.ms();
      }
      continue;
    }
    if (pci != 2) continue;
    if ((f[1] & 0x0F) != (sn & 0x0F)) return TR_FORMAT;
    sn++;
    int k = total - pos;
    if (k > 6) k = 6;
    if (k > len - 2) return TR_FORMAT;
    memcpy(d + pos, f + 2, (size_t)k);
    pos += k;
    t0 = _c.ms();
    if (pos >= total) return total;
  }
}

int BmwCan::exec(const uint8_t* q, int n, uint8_t* rsp, int max, uint32_t timeoutMs) {
  if (!_connected) return TR_NOLINK;
  drainRx();
  int e = send(q, n);
  if (e < 0) return e;
  _txDone = _c.ms();
  uint32_t lim = timeoutMs;
  uint32_t start = _c.ms();
  for (;;) {
    if (_c.ms() - start > 12000) return TR_TIMEOUT;
    int r = recv(rsp, max, lim);
    if (r < 0) return r;
    if (r >= 3 && rsp[0] == 0x7F && rsp[1] == q[0] && rsp[2] == 0x78) {
      lim = PENDING_TIMEOUT;
      continue;
    }
    if ((r >= 1 && rsp[0] == (uint8_t)(q[0] + 0x40)) || (r >= 2 && rsp[0] == 0x7F && rsp[1] == q[0])) return r;
  }
}

int BmwCan::request(const uint8_t* q, int n, uint8_t* rsp, int max, uint32_t timeoutMs) {
  int r = exec(q, n, rsp, max, timeoutMs);
  for (int i = 0; i < 3 && r >= 3 && rsp[0] == 0x7F && rsp[1] == q[0] && (rsp[2] == 0x21 || rsp[2] == 0x23); i++) {
    _c.delayMs(60);
    r = exec(q, n, rsp, max, timeoutMs);
  }
  if (r > 0) {
    _fails = 0;
  } else if (r != TR_NOLINK && ++_fails >= 6) {
    disconnect();
  }
  return r;
}

int BmwCan::requestMulti(const uint8_t* q, int n, PayloadCb cb, void* ctx, uint32_t timeoutMs) {
  int r = request(q, n, _buf, sizeof _buf, timeoutMs);
  if (r <= 0) return r;
  cb(ctx, _buf, r);
  return 1;
}

}  // namespace pdde
