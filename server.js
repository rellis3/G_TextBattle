const http = require('http');
const fs = require('fs');
const path = require('path');
const ai = require('./ai');

const root = path.join(__dirname, 'public');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

http.createServer((req, res) => {
  let url = req.url.split('?')[0];
  if (url === '/api/gary' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 5000) req.destroy(); });
    req.on('end', async () => {
      let out;
      try { out = await ai.reply(JSON.parse(body)); }
      catch (e) { console.error('AI error:', e.message); out = { ai:false, reason:'AI unavailable' }; }
      res.writeHead(200, { 'Content-Type':'application/json' });
      res.end(JSON.stringify(out));
    });
    return;
  }
  if (url === '/') url = '/index.html';
  const file = path.join(root, path.normalize(url));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
    res.end(body);
  });
}).listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('Champion site running'));
