// Obd.h - servicii de diagnoza peste KLine
//   BMW/KWP2000 (ISO 14230-3): 0x18 citire erori, 0x14 stergere, 0x1A identificare
//   OBD/EOBD (SAE J1979):      mod 01 date live, 03/07 erori, 04 stergere
#pragma once
#include "KLine.h"

// ---------- BMW DDE (KWP2000) ----------
struct BmwDtc {
  uint16_t code;     // cod BMW intern (hex), ex. 0x4A0E - se interpreteaza cu ISTA/INPA
  uint8_t  status;   // octet de stare brut (statusOfDTC)
};
// n = cate s-au copiat in out[], reported = cate a anuntat ECU-ul
KErr bmwReadDtc(KLine& k, BmwDtc* out, uint8_t maxN, uint8_t& n, uint8_t& reported);
KErr bmwClearDtc(KLine& k);
KErr bmwIdent(KLine& k, KFrame& resp);

// ---------- OBD (SAE J1979) ----------
struct PidDef {
  uint8_t     pid;
  uint8_t     bytes;
  const char* name;
  const char* unit;
  float     (*conv)(const uint8_t* d);
};
extern const PidDef PID_TABLE[];
extern const uint8_t PID_COUNT;

const PidDef* pidFind(uint8_t pid);
KErr obdReadSupport(KLine& k, uint8_t bitmap[32]);    // bitmap: bit pentru PID 0x00..0xFF
bool obdSupported(const uint8_t bitmap[32], uint8_t pid);
KErr obdReadPid(KLine& k, uint8_t pid, uint8_t* raw, uint8_t maxRaw, uint8_t& rawLen);
KErr obdReadValue(KLine& k, const PidDef& d, float& value);
// mode = 0x03 (erori memorate) sau 0x07 (erori in asteptare)
KErr obdReadDtc(KLine& k, uint8_t mode, uint16_t* out, uint8_t maxN, uint8_t& n);
KErr obdClearDtc(KLine& k);
KErr obdMilStatus(KLine& k, bool& milOn, uint8_t& dtcCount);   // PID 01
void dtcToStr(uint16_t code, char out[6]);                    // 0x0101 -> "P0101"
