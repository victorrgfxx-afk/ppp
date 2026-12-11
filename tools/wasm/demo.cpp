// Modul DEMO al aplicatiei web: exact nucleul firmware-ului (Diag + simulatorul DDE), compilat in
// WebAssembly. Aplicatia vorbeste cu el prin aceleasi comenzi text si primeste aceleasi linii JSON
// ca de la ESP32. Timpul: ceas virtual (asteptarile din simulator il avanseaza; JS ritmeaza apelurile).
#include "diag.h"
#include "ecusim.h"

using namespace pdde;

#define WASM_EXPORT(n) extern "C" __attribute__((export_name(#n)))

extern "C" __attribute__((import_module("env"), import_name("now_ms"))) double js_now_ms();
extern "C" void __wasm_call_ctors();

inline void* operator new(unsigned long, void* p) noexcept { return p; }

namespace {

class WClock : public IClock {
 public:
  double virt = 0;
  uint32_t ms() override {
    double r = js_now_ms();
    if (r > virt) virt = r;
    return (uint32_t)(uint64_t)virt;
  }
  void delayMs(uint32_t d) override {
    ms();
    virt += d;
  }
  void delayUs(uint32_t d) override {
    ms();
    virt += d / 1000.0;
  }
};

class BufOut : public IOut {
 public:
  void line(const char* s) override {
    size_t n = strlen(s);
    if (len + n + 1 >= sizeof buf) {
      dropped++;
      return;
    }
    memcpy(buf + len, s, n);
    len += n;
    buf[len++] = '\n';
  }
  char buf[65536];
  size_t len = 0;
  unsigned dropped = 0;
};

// "Senzor" analogic simulat (ex. temperatura ulei printr-un divizor): mV scade liniar cu temperatura.
class SimAdc : public IAdc {
 public:
  explicit SimAdc(EcuSim& s) : _s(s) {}
  int readMv() override {
    float t = _s.state().oil;
    int mv = (int)(2900.0f - t * 18.0f);
    return mv < 100 ? 100 : mv;
  }

 private:
  EcuSim& _s;
};

alignas(16) unsigned char s_clk[sizeof(WClock)];
alignas(16) unsigned char s_out[sizeof(BufOut)];
alignas(16) unsigned char s_sim[sizeof(EcuSim)];
alignas(16) unsigned char s_simT[sizeof(SimTransport)];
alignas(16) unsigned char s_adc[sizeof(SimAdc)];
alignas(16) unsigned char s_cfg[sizeof(Config)];
alignas(16) unsigned char s_diag[sizeof(Diag)];

WClock* g_clk = nullptr;
BufOut* g_out = nullptr;
EcuSim* g_sim = nullptr;
Diag* g_diag = nullptr;
char g_in[1024];

}  // namespace

WASM_EXPORT(pd_init) int pd_init() {
  if (g_diag) return 1;
  __wasm_call_ctors();
  g_clk = new (s_clk) WClock();
  g_out = new (s_out) BufOut();
  g_sim = new (s_sim) EcuSim(*g_clk);
  SimTransport* t = new (s_simT) SimTransport(*g_sim, *g_clk, 30);
  SimAdc* adc = new (s_adc) SimAdc(*g_sim);
  Config* cfg = new (s_cfg) Config();
  Links l;
  l.sim = t;
  g_diag = new (s_diag) Diag(*g_clk, *g_out, l, *cfg, nullptr, adc);
  return 1;
}

WASM_EXPORT(pd_inbuf) char* pd_inbuf() { return g_in; }
WASM_EXPORT(pd_inbuf_size) int pd_inbuf_size() { return (int)sizeof g_in; }

WASM_EXPORT(pd_command) void pd_command(int len) {
  if (len < 0) len = 0;
  if (len >= (int)sizeof g_in) len = (int)sizeof g_in - 1;
  g_in[len] = 0;
  g_diag->command(g_in);
}

WASM_EXPORT(pd_service) void pd_service() { g_diag->service(); }
WASM_EXPORT(pd_out_ptr) const char* pd_out_ptr() { return g_out->buf; }
WASM_EXPORT(pd_out_len) int pd_out_len() { return (int)g_out->len; }
WASM_EXPORT(pd_out_clear) void pd_out_clear() { g_out->len = 0; }
WASM_EXPORT(pd_dropped) int pd_dropped() { return (int)g_out->dropped; }
WASM_EXPORT(pd_polling) int pd_polling() { return g_diag->polling() ? 1 : 0; }
WASM_EXPORT(pd_connected) int pd_connected() { return g_diag->connected() ? 1 : 0; }
// Cu cat a luat-o inainte ceasul virtual fata de timpul real (ms): JS asteapta atat.
WASM_EXPORT(pd_ahead) double pd_ahead() { return g_clk->virt - js_now_ms(); }
