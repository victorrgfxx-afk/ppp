# soon

Pagină „coming soon”: clipul se derulează odată cu scroll-ul, iar la final apare „soon...”.

- `index.html` – pagina (fără dependențe; merge și deschisă direct din folder)
- `frames/001–240.webp` – cele 240 de cadre ale clipului (1024×576, 24 fps, 10 s)
- `instrument-serif-italic.woff2` – fontul (Instrument Serif, licență OFL)

Alt clip? Regenerează cadrele și actualizează `N`, `FW`, `FH` din `index.html`:

```sh
ffmpeg -i clip.mov -an -c:v libwebp -quality 78 -compression_level 6 -start_number 1 frames/%03d.webp
```
