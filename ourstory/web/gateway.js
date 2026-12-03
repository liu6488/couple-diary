/**
 * 零依赖网关：托管 H5 静态产物 + 把 /api 反向代理到内部 server 容器。
 * 用 Node 内置模块实现，避免额外拉取 nginx 镜像。
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, 'dist', 'build', 'h5');
const API_HOST = process.env.API_HOST || 'ourstory-studio-server';
const API_PORT = Number(process.env.API_PORT || 3000);
const PORT = Number(process.env.PORT || 80);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.mp4': 'video/mp4', '.webm': 'video/webm',
};

function serveStatic(req, res, pathname) {
  let target;
  try {
    target = path.resolve(ROOT, '.' + decodeURIComponent(pathname));
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }
  if (target !== ROOT && !target.startsWith(ROOT + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  let file = target;
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    // hash 路由：所有非静态请求回退 index.html
    file = path.join(ROOT, 'index.html');
  }
  if (!fs.existsSync(file)) {
    res.writeHead(404).end('Not found');
    return;
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': fs.statSync(file).size,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=604800',
  });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

function proxy(req, res) {
  const headers = { ...req.headers };
  headers.host = `${API_HOST}:${API_PORT}`;
  const upstream = http.request(
    {
      hostname: API_HOST,
      port: API_PORT,
      path: req.url.replace(/^\/api/, '') || '/',
      method: req.method,
      headers,
      timeout: 300000, // 回忆录生成可能较慢
    },
    (up) => {
      res.writeHead(up.statusCode || 502, up.headers);
      up.pipe(res);
    },
  );
  upstream.on('timeout', () => upstream.destroy(new Error('upstream timeout')));
  upstream.on('error', (err) => {
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: `后端服务不可用: ${err.message}` }));
  });
  // 素材上传可能是大文件，直接流式转发，不缓冲
  req.pipe(upstream);
}

http
  .createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) return proxy(req, res);
    return serveStatic(req, res, url.pathname);
  })
  .listen(PORT, '0.0.0.0', () => {
    console.log(`[gateway] ourstory-studio web 已就绪 :${PORT} → 静态 ${ROOT} | /api → ${API_HOST}:${API_PORT}`);
  });
