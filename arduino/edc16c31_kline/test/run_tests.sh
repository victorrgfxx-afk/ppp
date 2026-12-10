#!/usr/bin/env bash
# Ruleaza toate testele pe PC (g++ >= 7). Nu necesita ESP32.
set -euo pipefail
cd "$(dirname "$0")"
OUT="${OUT:-$(mktemp -d)}"
FLAGS="-std=c++17 -O1 -g -Wall -Wextra -Werror -fsanitize=address,undefined"

g++ $FLAGS -I.. host_test.cpp ../KLine.cpp ../Obd.cpp -o "$OUT/host_test"
"$OUT/host_test"

for gpio in 0 1; do
  g++ $FLAGS -DFASTINIT_GPIO=$gpio -Imock -I.. -x c++ ../edc16c31_kline.ino -x none \
      e2e_test.cpp ../KLine.cpp ../Obd.cpp -o "$OUT/e2e_$gpio"
  for sc in obd bmw kwp none; do "$OUT/e2e_$gpio" "$sc"; done
done
# varianta intr-un singur fisier (copy-paste)
python3 ../tools/make_single.py "$OUT/single.ino" >/dev/null
for gpio in 0 1; do
  g++ $FLAGS -DFASTINIT_GPIO=$gpio -Imock -I.. -x c++ "$OUT/single.ino" -x none e2e_test.cpp -o "$OUT/e2e_single_$gpio"
  for sc in obd bmw kwp none; do "$OUT/e2e_single_$gpio" "$sc"; done
done
echo "TOATE TESTELE AU TRECUT"
