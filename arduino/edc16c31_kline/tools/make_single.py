#!/usr/bin/env python3
"""Uneste KLine.h, Obd.h, KLine.cpp, Obd.cpp si .ino intr-un singur sketch (pentru copy-paste).
Ordinea: intai toate tipurile (headere), apoi functiile -> compatibil cu prototipurile Arduino."""
import pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / "edc16c31_kline_single.ino"
parts = ["KLine.h", "Obd.h", "KLine.cpp", "Obd.cpp", "edc16c31_kline.ino"]
local = re.compile(r'^\s*#include\s+"(KLine|Obd)\.h"\s*$|^\s*#pragma\s+once\s*$')

body = []
for name in parts:
    lines = [l for l in (root / name).read_text().splitlines() if not local.match(l)]
    body.append(f"// {'=' * 20} {name} {'=' * (48 - len(name))}\n" + "\n".join(lines).strip() + "\n")

head = ("// edc16c31_kline - VARIANTA INTR-UN SINGUR FISIER (generata din sursele din folderul proiectului)\n"
        "// Lipeste tot continutul intr-un sketch nou in Arduino IDE. Placa: ESP32 Dev Module.\n"
        "// Cablaj si utilizare: README.md din proiect. Consola: Serial Monitor 115200, 'Newline'.\n\n"
        "#include <Arduino.h>\n")
out.write_text(head + "\n".join(body))
print(out)
