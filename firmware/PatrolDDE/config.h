// Patrol DDE - ESP32 diagnostic bridge for BMW DDE (Bosch EDC16C31 / DDE5) over K-line (L9637D)
// Configurare hardware. Modifica aici pinii daca placa ta e diferita.
#pragma once

#define FW_VERSION "1.0.0"
#define DEVICE_NAME "PatrolDDE"

// ---------------- K-line (L9637D) ----------------
// ESP32 (WROOM-32 DevKit): UART1 remapat pe GPIO16/17.
// Pe module WROVER (PSRAM) GPIO16/17 sunt ocupate -> foloseste de ex. RX=26, TX=25.
#ifndef KLINE_RX_PIN
#define KLINE_RX_PIN 16   // <- L9637D pin 1 (RX)
#endif
#ifndef KLINE_TX_PIN
#define KLINE_TX_PIN 17   // -> L9637D pin 4 (TX)
#endif
#ifndef KLINE_UART_NUM
#define KLINE_UART_NUM 1
#endif

// ---------------- CAN optional (SN65HVD230 / TJA1051T-3) ----------------
// Doar daca DDE-ul nu raspunde pe K-line (ex. DDE5 provenit de pe E60). Implicit dezactivat
// (se activeaza din aplicatie: Setari -> Legatura -> CAN).
#ifndef CAN_TX_PIN
#define CAN_TX_PIN 26     // -> transceiver CTX / TXD
#endif
#ifndef CAN_RX_PIN
#define CAN_RX_PIN 27     // <- transceiver CRX / RXD
#endif

// ---------------- Senzor analogic optional (ex. temperatura ulei NTC) ----------------
#ifndef ADC_PIN
#define ADC_PIN 34        // ADC1, doar intrare; max 3.3 V!
#endif

// ---------------- LED stare ----------------
#ifndef STATUS_LED_PIN
#define STATUS_LED_PIN 2  // LED-ul de pe majoritatea placilor DevKit (-1 = fara LED)
#endif

// ---------------- Adrese diagnoza BMW ----------------
#define DDE_ADDR 0x12      // DDE / DME
#define TESTER_ADDR 0xF1   // tester
#define OBD_FUNC_ADDR 0x33 // adresa functionala OBD (ISO 14230-4 / ISO 9141-2)
