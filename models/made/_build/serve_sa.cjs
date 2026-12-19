// Tiny static servers for building and previewing the Skye + Astra models.
// Usage: NODE_PATH=<node_modules> node models/made/_build/serve_sa.cjs <repoRoot> <node_modules>
//   127.0.0.1:8791  -> /build/* = models/made/_build/*, /node_modules/* = <node_modules>/* (GLB export page)
//   127.0.0.1:8792  -> the repo root (viewers + previews)
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', '..'));
const NM = path.resolve(process.argv[3] || path.join(ROOT, 'node_modules'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.cjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.css': 'text/css', '.md': 'text/plain' };
function serve(port, map) {
  http.createServer((req, res) => {
    let u; try { u = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end(); }
    let file = null;
    for (const [prefix, dir] of map) { if (u.startsWith(prefix)) { file = path.join(dir, u.slice(prefix.length)); break; } }
    if (!file) { res.writeHead(404); return res.end('not found'); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
    });
  }).listen(port, '127.0.0.1', () => console.log('serving', port, JSON.stringify(map)));
}
serve(8791, [['/build/', path.join(__dirname)], ['/node_modules/', NM]]);
serve(8792, [['/', ROOT]]);
