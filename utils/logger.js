// utils/logger.js
// Lightweight, dependency-free structured logger.
// Levels: error, warn, info, http. Writes to the console and, when possible,
// appends to logs/app.log (all levels) and logs/error.log (errors only).
const fs   = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '..', 'logs');
try { fs.mkdirSync(LOG_DIR, { recursive: true }); } catch (_) { /* ignore */ }

const COLORS = { error: '\x1b[31m', warn: '\x1b[33m', info: '\x1b[32m', http: '\x1b[36m', reset: '\x1b[0m' };

const writeFile = (file, line) => {
  try { fs.appendFileSync(path.join(LOG_DIR, file), line + '\n'); } catch (_) { /* ignore */ }
};

const log = (level, msg) => {
  const ts   = new Date().toISOString();
  const text = typeof msg === 'string' ? msg : JSON.stringify(msg);
  const line = `${ts} [${level.toUpperCase()}] ${text}`;

  const color = COLORS[level] || '';
  // eslint-disable-next-line no-console
  console.log(`${color}${line}${COLORS.reset}`);

  writeFile('app.log', line);
  if (level === 'error') writeFile('error.log', line);
};

module.exports = {
  error: (msg) => log('error', msg),
  warn:  (msg) => log('warn',  msg),
  info:  (msg) => log('info',  msg),
  http:  (msg) => log('http',  msg),
};
