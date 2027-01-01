// Explicit desktop mode. Never bind this listener to an external interface.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import next from 'next';

const hostname = '127.0.0.1';
const port = Number(process.env.PORT || 18880);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT');
const host = hostname + ':' + port;
const origin = 'http://' + host;
process.env.NODE_ENV = 'production';
process.env.PASSWORD = randomBytes(32).toString('hex');
const app = next({ hostname, port, dev: false });
await app.prepare();
const handle = app.getRequestHandler();
let login;
async function session() {
  const response = await fetch(origin + '/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: process.env.PASSWORD }),
    redirect: 'error',
  });
  const cookie = response.headers.get('set-cookie');
  if (!response.ok || !cookie?.startsWith('ltv_session=')) throw Error('Local session failed');
  return cookie.split(';')[0];
}
createServer(async (req, res) => {
  const headers = req.headers;
  if (
    headers.host !== host ||
    (headers.origin && headers.origin !== origin) ||
    ['cross-site', 'same-site'].includes(headers['sec-fetch-site']) ||
    !req.url?.startsWith('/') ||
    req.url.startsWith('//')
  ) {
    res.writeHead(403).end();
    return;
  }
  try {
    // Issue the normal signed session for internal requests only. No cookie is sent to the browser.
    if (req.url.split('?')[0] !== '/api/auth') {
      if (!login || Date.now() > login.until) login = { cookie: session(), until: Date.now() + 3600000 };
      headers.cookie = await login.cookie;
    }
    await handle(req, res);
  } catch {
    login = undefined;
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(port, hostname, () => console.log('LibreTV Plus ' + origin));
