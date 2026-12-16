import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startBot, requestPairing, getBotStatus, disconnectBot } from './src/bot.js';
import { getCommandSettings, setCommandEnabled, listCommands, setOwnerNumber } from './src/commands.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
const password = process.env.DASHBOARD_PASSWORD;
if (!password || password.length < 16 || password === 'change-this-to-a-long-random-password') {
  console.error('Set DASHBOARD_PASSWORD to a unique password of at least 16 characters in your hosting environment.');
  process.exit(1);
}
const allowlist = (process.env.DASHBOARD_ALLOWLIST || '').split(',').map(s => s.trim()).filter(Boolean);
function safeEqual(a, b) {
  const aa = Buffer.from(String(a)); const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
app.use((req, res, next) => {
  if (allowlist.length && !allowlist.includes(req.ip) && !allowlist.includes(req.socket.remoteAddress)) return res.sendStatus(403);
  const header = req.headers.authorization || '';
  const [scheme, encoded] = header.split(' ');
  if (scheme !== 'Basic' || !encoded) {
    res.setHeader('WWW-Authenticate', 'Basic realm="NABAMBIKA Dashboard"');
    return res.sendStatus(401);
  }
  let decoded = '';
  try { decoded = Buffer.from(encoded, 'base64').toString('utf8'); } catch { return res.sendStatus(401); }
  const separator = decoded.indexOf(':');
  const supplied = separator >= 0 ? decoded.slice(separator + 1) : '';
  if (!safeEqual(supplied, password)) return res.sendStatus(401);
  next();
});
app.use(express.static(path.join(__dirname, 'public')));
app.get('/api/status', (_req, res) => res.json({ ...getBotStatus(), commands: listCommands().length }));
app.get('/api/commands', (_req, res) => res.json({ commands: listCommands(), settings: getCommandSettings() }));
app.post('/api/commands/:name/toggle', (req, res) => {
  const enabled = Boolean(req.body?.enabled);
  const result = setCommandEnabled(req.params.name, enabled);
  if (!result) return res.status(404).json({ error: 'Unknown command' });
  res.json({ ok: true, enabled });
});
app.post('/api/pair', async (req, res) => {
  const phone = String(req.body?.phone || '').replace(/\D/g, '');
  if (phone.length < 10 || phone.length > 15) return res.status(400).json({ error: 'Enter your own number with country code, digits only.' });
  try {
    await setOwnerNumber(phone);
    const code = await requestPairing(phone);
    res.json({ ok: true, code, message: 'Enter this code in WhatsApp → Settings → Linked Devices → Link a Device → Link with phone number instead.' });
  } catch (e) { res.status(400).json({ error: e.message || 'Could not create pairing code. Try again later.' }); }
});
app.post('/api/disconnect', async (_req, res) => { await disconnectBot(); res.json({ ok: true }); });
const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', async () => {
  console.log(`NABAMBIKA dashboard listening on ${port}`);
  try { await startBot(); } catch (e) { console.error('Auto reconnect failed:', e.message); }
});
