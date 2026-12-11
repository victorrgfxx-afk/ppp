#include "ecusim.h"

#include <math.h>
#include <string.h>

namespace pdde {

static float lagK(float dt, float tau) { return 1.0f - expf(-dt / tau); }
static float clampf(float v, float lo, float hi) { return v < lo ? lo : (v > hi ? hi : v); }
static uint32_t u(float v) { return v <= 0 ? 0u : (uint32_t)(v + 0.5f); }

// Profil pedala pe ciclu de 60 s: ralanti, accelerare, plin, ridicare, croaziera, repriza.
static float pedalAt(float t) {
  static const float K[][2] = {{0, 0},   {8, 0},    {14, 55}, {22, 55}, {23, 100}, {28, 100}, {30, 0},
                               {34, 0},  {36, 25},  {46, 25}, {48, 70}, {50, 70},  {52, 0},   {60, 0}};
  float c = fmodf(t, 60.0f);
  for (unsigned i = 0; i + 1 < sizeof(K) / sizeof(K[0]); i++) {
    if (c >= K[i][0] && c <= K[i + 1][0]) {
      float span = K[i + 1][0] - K[i][0];
      float f = span > 0 ? (c - K[i][0]) / span : 0;
      return K[i][1] + (K[i + 1][1] - K[i][1]) * f;
    }
  }
  return 0;
}

EcuSim::EcuSim(IClock& clk)
    : maxBlockIds(0), supportObdOnBmw(true), canStyleObdDtc(false), _c(clk), _last(0), _init(false), _nblk(0) {
  reset();
}

void EcuSim::reset() {
  memset(&_e, 0, sizeof _e);
  _e.rpm = 780;
  _e.baro = 1003;
  _e.boostSp = _e.boostAct = _e.baro + 15;
  _e.mafSp = _e.mafAct = 360;
  _e.railSp = _e.railAct = 280;
  _e.coolant = 18;
  _e.oil = 16;
  _e.fuel = 17;
  _e.iat = 24;
  _e.ambient = 14;
  _e.batt = 14.1f;
  _e.load = 15;
  _init = false;
  _nblk = 0;
  _dtcBmw = true;
  _dtcObd = true;
}

void EcuSim::update() {
  uint32_t now = _c.ms();
  if (!_init) {
    _last = now;
    _init = true;
    return;
  }
  uint32_t dms = now - _last;
  if (dms == 0) return;
  _last = now;
  if (dms > 2000) dms = 2000;
  int steps = (int)((dms + 49) / 50);
  float dt = (float)dms / 1000.0f / (float)steps;
  for (int s = 0; s < steps; s++) {
    EngineState& e = _e;
    e.t += dt;
    e.pedal = pedalAt(e.t);
    float rpmT = 780.0f + e.pedal * 32.0f;
    if (e.pedal < 1 && e.speed > 15) rpmT = 780.0f + e.speed * 9.0f;  // frana de motor
    e.rpm += (rpmT - e.rpm) * lagK(dt, 0.6f);
    float boostT = e.baro + 15.0f;
    if (e.pedal > 5) boostT = e.baro + clampf((e.rpm - 1000.0f) * 0.42f + e.pedal * 8.0f, 0, 1450);
    e.boostSp = boostT;
    float actT = e.baro + (boostT - e.baro) * 0.965f;  // usoara sub-presiune la sarcina mare
    e.boostAct += (actT - e.boostAct) * lagK(dt, 0.9f);
    e.mafSp = 360.0f + e.pedal * 4.2f + (e.boostSp - e.baro) * 0.18f;
    e.egr = e.pedal < 40 ? (40.0f - e.pedal) * 1.4f : 0;
    e.mafAct += (e.mafSp * 0.985f - e.mafAct) * lagK(dt, 0.35f);
    e.railSp = clampf(280.0f + e.pedal * 9.0f + (e.rpm - 780.0f) * 0.2f, 250, 1600);
    e.railAct += (e.railSp - e.railAct) * lagK(dt, 0.15f);
    e.coolant += (89.0f - e.coolant) * (dt / 150.0f) * (1.0f + e.pedal / 100.0f);
    e.oil += (97.0f - e.oil) * (dt / 260.0f) * (1.0f + e.pedal / 100.0f);
    e.fuel += (38.0f - e.fuel) * (dt / 400.0f);
    float iatT = e.ambient + 8.0f + (e.boostAct - e.baro) / 1450.0f * 30.0f;
    e.iat += (iatT - e.iat) * lagK(dt, 4.0f);
    e.speed += (e.pedal * 1.3f - e.speed) * lagK(dt, 5.0f);
    e.batt = 14.15f + 0.05f * sinf(e.t * 0.7f);
    e.load = 15.0f + e.pedal * 0.8f;
  }
}

// Codificari brute ale simulatorului (liniare): presiuni hPa*10, aer mg*10 / kg/h*10, rail bar*20,
// temperaturi (C+273.15)*20, tensiune mV, pedala %*100, viteza km/h*10.
bool EcuSim::bmwValue(uint16_t id, uint32_t* v, uint8_t* size) {
  const EngineState& e = _e;
  float j = sinf(e.t * 7.3f + id) * 0.5f;  // mic zgomot determinist
  *size = 2;
  switch (id) {
    case 0x0093: *v = u(e.batt * 1000.0f); return true;                        // IUBAT
    case 0x0095: case 0x0005: *v = u((e.coolant + 273.15f) * 20.0f); return true;  // ITKUM
    case 0x00A0: *v = u((e.fuel + 273.15f) * 20.0f); return true;              // ITKRS
    case 0x0080: *v = u(e.mafAct * e.rpm * 180.0f / 1e6f * 10.0f); return true;  // ILMKG
    case 0x0081: *v = u(e.mafAct * 10.0f + j * 20.0f); return true;            // ILMMG
    case 0x008D: *v = u(e.mafSp * 10.0f); return true;                         // SLMMG
    case 0x15E5: *v = u((e.ambient + 273.15f) * 20.0f); return true;           // ITUMG
    case 0x0091: *v = u(e.boostAct * 10.0f + j * 30.0f); return true;          // IPLAD
    case 0x00C6: *v = u(e.boostSp * 10.0f); return true;                       // SPLAD
    case 0x00AE: *v = u((e.iat + 273.15f) * 20.0f); return true;               // ITLAL
    case 0x008B: *v = u(e.baro * 10.0f); return true;                          // IPUMG
    case 0x00DF: *v = u(e.railAct * 20.0f + j * 40.0f); return true;           // IPRDR
    case 0x00E1: *v = u(e.railSp * 20.0f); return true;                        // SPRDR
    case 0x00C2: *v = u(e.egr * 10.0f); return true;                           // ITAVO
    case 0x00CA: *v = u(e.egr * 9.0f); return true;                            // ITAVP1
    case 0x0086: *v = u(e.pedal * 100.0f); return true;                        // IFPWG
    case 0x00E5: *v = u(e.speed * 10.0f); return true;                         // IVKMH
    case 0x13EC: *size = 1; *v = e.pedal < 1 && e.speed > 15 ? 1 : 0; return true;  // ISBLS
    case 0x00D1: *v = 1138; return true;
    case 0x009B: *size = 1; *v = 2; return true;
    case 0x00BF: *size = 1; *v = 1; return true;
    case 0x1A90: *v = 0; return true;
    default: return false;  // ex. 0x00D8, 0x1952, 0x00DD -> nesuportate (testeaza descoperirea)
  }
}

static const uint8_t SIM_PIDS[] = {0x04, 0x05, 0x0B, 0x0C, 0x0D, 0x0F, 0x10, 0x1C, 0x1F, 0x21, 0x23,
                                   0x2C, 0x2D, 0x30, 0x31, 0x33, 0x42, 0x46, 0x49, 0x4A, 0x5C};

static bool simPidSupported(uint8_t pid) {
  for (uint8_t p : SIM_PIDS)
    if (p == pid) return true;
  return false;
}

int EcuSim::obdPid(uint8_t pid, uint8_t* d) {
  const EngineState& e = _e;
  if (pid == 0x00 || pid == 0x20 || pid == 0x40) {  // bitmap PID-uri suportate
    uint32_t bits = 0;
    for (int i = 1; i <= 32; i++) {
      int p = pid + i;
      bool s = false;
      if (i < 32) {
        s = simPidSupported((uint8_t)p);
      } else {  // bitul 32 = exista bitmap-ul urmator
        for (uint8_t q : SIM_PIDS)
          if (q > p) s = true;
      }
      if (s) bits |= 1u << (32 - i);
    }
    d[0] = (uint8_t)(bits >> 24);
    d[1] = (uint8_t)(bits >> 16);
    d[2] = (uint8_t)(bits >> 8);
    d[3] = (uint8_t)bits;
    return 4;
  }
  if (!simPidSupported(pid)) return -1;
  float gs = e.mafAct * e.rpm * 180.0f / 1e6f / 3.6f;  // g/s
  uint32_t v;
  switch (pid) {
    case 0x04: d[0] = (uint8_t)u(e.load * 2.55f); return 1;
    case 0x05: d[0] = (uint8_t)u(e.coolant + 40); return 1;
    case 0x0B: d[0] = (uint8_t)u(clampf(e.boostAct / 10.0f, 0, 255)); return 1;
    case 0x0C: v = u(e.rpm * 4); d[0] = (uint8_t)(v >> 8); d[1] = (uint8_t)v; return 2;
    case 0x0D: d[0] = (uint8_t)u(e.speed); return 1;
    case 0x0F: d[0] = (uint8_t)u(e.iat + 40); return 1;
    case 0x10: v = u(gs * 100); d[0] = (uint8_t)(v >> 8); d[1] = (uint8_t)v; return 2;
    case 0x1C: d[0] = 0x06; return 1;  // EOBD
    case 0x1F: v = u(e.t); d[0] = (uint8_t)(v >> 8); d[1] = (uint8_t)v; return 2;
    case 0x21: d[0] = 0; d[1] = 0; return 2;
    case 0x23: v = u(e.railAct * 10); d[0] = (uint8_t)(v >> 8); d[1] = (uint8_t)v; return 2;
    case 0x2C: d[0] = (uint8_t)u(e.egr * 2.55f); return 1;
    case 0x2D: d[0] = 128; return 1;
    case 0x30: d[0] = 3; return 1;
    case 0x31: d[0] = 0x04; d[1] = 0xD2; return 2;
    case 0x33: d[0] = (uint8_t)u(e.baro / 10.0f); return 1;
    case 0x42: v = u(e.batt * 1000); d[0] = (uint8_t)(v >> 8); d[1] = (uint8_t)v; return 2;
    case 0x46: d[0] = (uint8_t)u(e.ambient + 40); return 1;
    case 0x49: d[0] = (uint8_t)u((15.0f + e.pedal * 0.65f) * 2.55f); return 1;
    case 0x4A: d[0] = (uint8_t)u((7.5f + e.pedal * 0.325f) * 2.55f); return 1;
    case 0x5C: d[0] = (uint8_t)u(e.oil + 40); return 1;
  }
  return -1;
}

static int neg(uint8_t* r, uint8_t sid, uint8_t nrc) {
  r[0] = 0x7F;
  r[1] = sid;
  r[2] = nrc;
  return 3;
}

int EcuSim::handle(const uint8_t* q, int n, uint8_t* r, int max) {
  update();
  if (n < 1 || max < 8) return 0;
  uint8_t sid = q[0];
  bool obdSvc = sid >= 0x01 && sid <= 0x0A;
  if (obdSvc && !supportObdOnBmw) return neg(r, sid, 0x11);
  switch (sid) {
    case 0x1A: {  // identificare
      static const uint8_t ID[] = {0x5A, 0x80, 0x00, 0x00, 0x07, 0x79, 0x12, 0x34, 0x02, 0x12, 0x0A, 0x01,
                                   0x26, 0x04, 0x30, 0x30, 0x30, 0x34, 0x37, 0x31, 0x44, 0x45, 0x4D, 0x4F};
      if (n < 2 || q[1] != 0x80) return neg(r, sid, 0x12);
      if ((int)sizeof(ID) > max) return 0;
      memcpy(r, ID, sizeof ID);
      return (int)sizeof ID;
    }
    case 0x18: {  // citire erori BMW
      if (!_dtcBmw) {
        r[0] = 0x58;
        r[1] = 0;
        return 2;
      }
      static const uint8_t D[] = {0x58, 0x02, 0x42, 0x32, 0x24, 0x48, 0x1E, 0xA1};
      memcpy(r, D, sizeof D);
      return (int)sizeof D;
    }
    case 0x14:  // stergere erori BMW
      _dtcBmw = false;
      r[0] = 0x54;
      r[1] = 0xFF;
      r[2] = 0xFF;
      return 3;
    case 0x17: {  // freeze frame
      if (n < 3) return neg(r, sid, 0x12);
      uint32_t rpm = u(_e.rpm);
      uint8_t ff[] = {0x57, 0x01, q[1], q[2], 0x24, 0x03, (uint8_t)(rpm >> 8), (uint8_t)rpm, 0x1F, 0x40, 0x00, 0x5A};
      memcpy(r, ff, sizeof ff);
      return (int)sizeof ff;
    }
    case 0x2C: {
      if (n < 2 || q[1] != 0x10) return neg(r, sid, 0x12);
      if (n > 2) {
        if ((n - 2) % 2) return neg(r, sid, 0x13);
        int ids = (n - 2) / 2;
        if (ids > 64 || (maxBlockIds > 0 && ids > maxBlockIds)) return neg(r, sid, 0x31);
        for (int i = 0; i < ids; i++) {
          uint16_t id = (uint16_t)((q[2 + 2 * i] << 8) | q[3 + 2 * i]);
          uint32_t v;
          uint8_t sz;
          if (!bmwValue(id, &v, &sz)) return neg(r, sid, 0x31);
          _blk[i] = id;
        }
        _nblk = ids;
      }
      if (_nblk == 0) return neg(r, sid, 0x22);
      int k = 0;
      r[k++] = 0x6C;
      r[k++] = 0x10;
      for (int i = 0; i < _nblk; i++) {
        uint32_t v;
        uint8_t sz;
        bmwValue(_blk[i], &v, &sz);
        if (k + sz > max) return 0;
        for (int b = sz - 1; b >= 0; b--) r[k++] = (uint8_t)(v >> (8 * b));
      }
      return k;
    }
    case 0x3E:
      r[0] = 0x7E;
      if (n > 1) {
        r[1] = q[1];
        return 2;
      }
      return 1;
    case 0x10:
      r[0] = 0x50;
      r[1] = n > 1 ? q[1] : 0x81;
      return 2;
    case 0x01: {
      if (n < 2) return neg(r, sid, 0x12);
      uint8_t d[8];
      int k = obdPid(q[1], d);
      if (k < 0) return neg(r, sid, 0x12);
      r[0] = 0x41;
      r[1] = q[1];
      memcpy(r + 2, d, (size_t)k);
      return 2 + k;
    }
    case 0x04:
      _dtcObd = false;
      r[0] = 0x44;
      return 1;
    case 0x03:
    case 0x07: {
      // raspuns pe un singur cadru (stil CAN); pe K-line se foloseste handleMulti
      int k = 0;
      r[k++] = (uint8_t)(sid + 0x40);
      bool has = sid == 0x03 && _dtcObd;
      r[k++] = has ? 2 : 0;
      if (has) {
        r[k++] = 0x02; r[k++] = 0x99; r[k++] = 0x04; r[k++] = 0x01;
      }
      return k;
    }
    default:
      return neg(r, sid, 0x11);
  }
}

int EcuSim::handleMulti(const uint8_t* q, int n, PayloadCb cb, void* ctx) {
  uint8_t r[264];
  if (n >= 1 && (q[0] == 0x03 || q[0] == 0x07) && !canStyleObdDtc && supportObdOnBmw) {
    update();
    // stil K-line: 3 coduri pe cadru, completate cu 00 00
    uint8_t codes[2][2] = {{0x02, 0x99}, {0x04, 0x01}};
    int nc = (q[0] == 0x03 && _dtcObd) ? 2 : 0;
    r[0] = (uint8_t)(q[0] + 0x40);
    memset(r + 1, 0, 6);
    for (int i = 0; i < nc && i < 3; i++) {
      r[1 + 2 * i] = codes[i][0];
      r[2 + 2 * i] = codes[i][1];
    }
    cb(ctx, r, 7);
    return 1;
  }
  int k = handle(q, n, r, sizeof r);
  if (k <= 0) return TR_TIMEOUT;
  cb(ctx, r, k);
  return 1;
}

bool SimTransport::connect(ILog& log) {
  _on = true;
  _s.reset();
  log.log('i', "DEMO: simulator DDE activ (date generate, nu de la masina)");
  return true;
}

int SimTransport::request(const uint8_t* req, int n, uint8_t* rsp, int max, uint32_t) {
  if (!_on) return TR_NOLINK;
  _txDone = _c.ms();
  if (_lat) _c.delayMs(_lat);
  int k = _s.handle(req, n, rsp, max);
  return k > 0 ? k : TR_TIMEOUT;
}

int SimTransport::requestMulti(const uint8_t* req, int n, PayloadCb cb, void* ctx, uint32_t) {
  if (!_on) return TR_NOLINK;
  _txDone = _c.ms();
  if (_lat) _c.delayMs(_lat);
  return _s.handleMulti(req, n, cb, ctx);
}

}  // namespace pdde
