// Registrul paginilor: ordinea de aici e ordinea din meniu.
import calib from './calib.js';
import charts from './charts.js';
import dashboard from './dashboard.js';
import dtc from './dtc.js';
import firmware from './firmware.js';
import help from './help.js';
import info from './info.js';
import lab from './lab.js';
import live from './live.js';
import log from './log.js';
import settings from './settings.js';

export const VIEWS = [dashboard, live, charts, dtc, info, log, calib, lab, firmware, help, settings];
