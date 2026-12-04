# soon

Pagină „coming soon”: clipul se derulează odată cu scroll-ul, iar la final apare „soon...”.

- `index.html` – pagina (fără dependențe; merge și deschisă direct din folder)
- `frames/001–240.webp` – cele 240 de cadre ale clipului (24 fps, 10 s), mărite de la 1024×576 la 1920×1080 (Lanczos + curățare zgomot + accentuare contur)
- `instrument-serif-italic.woff2` – fontul (Instrument Serif, licență OFL)

Alt clip? Regenerează cadrele și actualizează `N`, `FW`, `FH` (și `FX`/`FY`, punctul de interes pe cadru) din `index.html`:

```sh
ffmpeg -i clip.mov -an \
  -vf "hqdn3d=2:1.5:3:3,scale=1920:1080:flags=lanczos+accurate_rnd+full_chroma_int,unsharp=7:7:1.2:5:5:0,curves=all='0/0 0.035/0.014 0.5/0.5 1/1'" \
  -c:v libwebp -quality 84 -compression_level 6 -start_number 1 frames/%03d.webp
```
