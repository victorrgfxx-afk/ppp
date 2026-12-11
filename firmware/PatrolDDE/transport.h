// Interfata comuna pentru transporturile de diagnoza (K-line, CAN, simulator).
#pragma once
#include <stdint.h>
#include "hal.h"

namespace pdde {

enum TxResult : int {
  TR_TIMEOUT = -1,   // ECU nu a raspuns
  TR_CHECKSUM = -2,  // checksum gresit
  TR_ECHO = -3,      // ecou K-line gresit / lipsa (problema de cablaj)
  TR_OVERFLOW = -4,  // raspuns prea lung
  TR_NOLINK = -5,    // legatura neinitializata
  TR_FORMAT = -6,    // cadru invalid
  TR_BUS = -7,       // eroare magistrala CAN
};

const char* trText(int code);

typedef void (*PayloadCb)(void* ctx, const uint8_t* payload, int len);

class IDiagTransport {
 public:
  virtual ~IDiagTransport() {}
  virtual const char* name() const = 0;     // descriere legatura activa
  virtual bool connect(ILog& log) = 0;      // detectie / initializare
  virtual void disconnect() = 0;
  virtual bool connected() const = 0;
  // Trimite cererea (octetii serviciului, fara antet) si intoarce payload-ul raspunsului (SID..).
  // Gestioneaza intern 7F xx 78 (response pending). Rezultat: lungime > 0 sau TxResult < 0.
  virtual int request(const uint8_t* req, int reqLen, uint8_t* rsp, int rspMax, uint32_t timeoutMs) = 0;
  // Ca request(), dar colecteaza toate cadrele de raspuns (ex. OBD mod 03 pe K-line).
  // Intoarce numarul de cadre (>=1) sau TxResult < 0.
  virtual int requestMulti(const uint8_t* req, int reqLen, PayloadCb cb, void* ctx, uint32_t timeoutMs) = 0;
  virtual void idle() = 0;                  // keep-alive (TesterPresent) cand nu se cere nimic
  virtual bool supportsBmw() const { return true; }  // false pt. sesiuni OBD functionale
  // Cedeaza linia fizica altui transport (ex. sesiune OBD separata pe aceeasi K-line).
  // Urmatorul request() reactiveaza automat legatura.
  virtual void suspend() {}
  // Momentul (ms) in care ultima cerere a fost trimisa complet. ECU citeste valorile cand o primeste,
  // deci e marcajul de timp corect pentru esantion (raspunsul lung al blocului BMW vine mult mai tarziu).
  uint32_t txDoneMs() const { return _txDone; }

 protected:
  uint32_t _txDone = 0;
};

}  // namespace pdde
