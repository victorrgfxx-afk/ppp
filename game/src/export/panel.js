import { exportScene, dirSink } from './scene3d.js';

// (V137) What the page shows when it was opened with ?export (EXPORTA-3D.bat): a card with one button, which writes the
// whole world into a folder of this computer as separate, named, textured objects (scene3d.js). tools/export-3d.mjs does
// the same without a window. The game is not drawn meanwhile: things that move would come out torn. Text only through
// textContent.
const el = (tag, css, text, on) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; on?.append(e); return e; };

export function exportPanel(game) {
  const card = el('div', 'position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,10,13,.86)', '', document.body), box = el('div', 'width:min(640px,94vw)', '', card);
  box.className = 'card';
  el('h1', 'margin:0;font-size:26px', 'Export pentru Blender și Unreal Engine', box);
  el('p', '', 'Scrie toată harta într-un folder de pe acest calculator, pe obiecte separate, cu nume și texturi (glTF 2.0, în jur de 700 MB). Alege un folder gol.', box);
  const row = el('div', 'display:flex;gap:12px;align-items:center', '', box), go = el('button', '', 'Alege folderul și exportă', row), play = el('button', '', 'Deschide jocul', row);
  go.className = 'primary'; play.onclick = () => location.assign(location.pathname);
  const log = el('pre', 'margin:14px 0 0;max-height:38vh;overflow:auto;white-space:pre-wrap;font:12px/1.5 ui-monospace,Consolas,monospace;color:var(--muted)', '', box);
  const say = (s) => { log.textContent += s + '\n'; log.scrollTop = log.scrollHeight; };
  if (!window.showDirectoryPicker) { go.disabled = true; say('Browserul acesta nu poate scrie într-un folder. Deschide pagina în Chrome sau Edge.'); return; }
  go.onclick = async () => {
    let dir; try { dir = await window.showDirectoryPicker({ mode: 'readwrite', id: 'poiana-3d' }); } catch { return; }
    go.disabled = play.disabled = true; log.textContent = '';
    try {
      for (let n = 0; n < 4; n++) await new Promise(r => requestAnimationFrame(r));   // (the sun, the season: set in the first frames)
      game.renderer.setAnimationLoop(null);
      const { manifest } = await exportScene(game, dirSink(dir), { log: say });
      say(`\nGATA: ${manifest.scena.length + manifest.modele.length + manifest.masini.length} fișiere cu modele în folderul „${dir.name}”.`);
      say('Pentru Blender, din folderul jocului:\n  blender -b --factory-startup -P tools/blender/poiana.py -- <folderul> Poiana-Strada.blend strada\n  blender -b --factory-startup -P tools/blender/poiana.py -- <folderul> Poiana-Harta.blend harta Poiana-Strada.blend');
      say('Pentru Unreal (Python 3 cu numpy și Pillow):\n  python tools/unreal/pachet.py <folderul> PoianaCampina-Unreal');
    } catch (e) { console.error(e); say('\nEROARE: ' + e.message); }
    go.disabled = play.disabled = false;
  };
}
