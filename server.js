const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ai = require('./ai');

const root = path.join(__dirname, 'public');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
};

// Set SITE_PASSWORD to keep the site private. Any username works.
const digest = s => crypto.createHash('sha256').update(s).digest();
function welcome(req) {
  if (!process.env.SITE_PASSWORD) return true;
  const given = Buffer.from((req.headers.authorization || '').replace(/^Basic /, ''), 'base64').toString();
  return crypto.timingSafeEqual(digest(given.slice(given.indexOf(':') + 1)), digest(process.env.SITE_PASSWORD));
}

const json = (res, data) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
};

const server = http.createServer(async (req, res) => {
  if (!welcome(req)) {
    res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Champion Adventure"' });
    return res.end('Password needed');
  }
  let url;
  try {
    url = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    res.writeHead(400);
    return res.end('Bad address');
  }
  const ask = { '/api/rival': ai.reply, '/api/moves': ai.inventMoves }[url];
  if (ask && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 8000) req.destroy();
    });
    req.on('end', async () => {
      let out;
      try {
        out = await ask(JSON.parse(body));
      } catch (e) {
        console.error('AI error:', e.message);
        out = { ai: false, reason: 'AI unavailable' };
      }
      json(res, out);
    });
    return;
  }
  // Anything dropped into public/pictures appears in the game's album.
  if (url === '/api/pictures') {
    const names = await fs.promises.readdir(path.join(root, 'pictures')).catch(() => []);
    return json(res, names.filter(n => /\.(png|jpe?g|webp|gif)$/i.test(n)).sort());
  }
  if (url === '/') url = '/index.html';
  const file = path.join(root, path.normalize(url));
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(file, (err, body) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    res.writeHead(200, {
      'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': url.startsWith('/vendor/') ? 'private, max-age=604800' : 'no-cache'
    });
    res.end(body);
  });
});
if (require.main === module)
  server.listen(process.env.PORT || 3000, '0.0.0.0', () =>
    console.log(`Champion site running on http://localhost:${process.env.PORT || 3000}`)
  );
module.exports = { server };
