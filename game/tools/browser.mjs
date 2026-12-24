// The browser the tests in this folder run in, on any computer:
//   CHROME=<path to a Chrome / Edge / Chromium> wins; else the Chromium of Claude Code's cloud machines, where there is
//   one; else the browser already installed: Edge on Windows, Chrome on a Mac and on Linux.
// With a graphics card it is used (a visible window on Windows, as tools/export-unreal.mjs does; HEADLESS=1 hides it).
// Without one (a cloud machine), or with SOFT=1: software rendering, correct but slow.
// PORT: the local server's port (8765: PORNESTE-JOCUL.bat, python3 tools/server.py).
import fs from 'node:fs';

const CLOUD = '/opt/pw-browsers/chromium';
export const soft = process.env.SOFT === '1' || (process.platform === 'linux' && !fs.existsSync('/dev/dri'));
export const port = process.env.PORT || 8765;
export const url = (path = 'index.html', p = port) => `http://127.0.0.1:${p}/${path}`;

// options for playwright's chromium.launch; more: extra command-line switches
export function browser(more = []) {
  const o = { args: ['--ignore-gpu-blocklist', '--enable-webgl', ...(soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []), ...more] };
  if (process.env.CHROME) o.executablePath = process.env.CHROME;
  else if (fs.existsSync(CLOUD)) o.executablePath = CLOUD;
  else o.channel = process.platform === 'win32' ? 'msedge' : 'chrome';
  o.headless = process.env.HEADLESS ? process.env.HEADLESS !== '0' : process.platform !== 'win32';
  return o;
}
