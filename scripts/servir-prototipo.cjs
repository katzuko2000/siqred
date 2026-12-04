// Servidor exclusivamente estático; ningún expediente o PDF adjuntado sale del navegador.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.resolve(__dirname, '../sicopri_frontend/dist/sistema/browser');
const puerto = Number(process.env.SIQRED_PROTO_PORT || 4206);
if (!fs.existsSync(path.join(raiz, 'index.html'))) throw new Error('Compile primero: npm run build, dentro de sicopri_frontend.');
const tipos = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.png':'image/png', '.ico':'image/x-icon', '.pdf':'application/pdf', '.woff2':'font/woff2', '.bcmap':'application/octet-stream' };
http.createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); res.end('Solo archivos estáticos'); return; }
  let ruta;
  try { ruta = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400);res.end();return; }
  console.log(new Date().toISOString() + ' ' + req.method + ' ' + ruta);
  const archivo = path.resolve(raiz, '.' + (ruta === '/' ? '/index.html' : ruta));
  if (!archivo.startsWith(raiz + path.sep) || !fs.existsSync(archivo) || !fs.statSync(archivo).isFile()) { res.writeHead(404);res.end('Archivo no encontrado');return; }
  res.writeHead(200, { 'Content-Type':tipos[path.extname(archivo)] || 'application/octet-stream', 'Content-Length':fs.statSync(archivo).size,
    'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer' });
  if (req.method === 'HEAD') res.end(); else fs.createReadStream(archivo).pipe(res);
}).listen(puerto, '127.0.0.1', () => console.log(`SIQRED — PROTOTIPO INTERACTIVO: http://127.0.0.1:${puerto}/`));
