import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

// 静态导出站点的零依赖预览/E2E 服务器：支持 trailingSlash 目录、.html 后缀解析与 404.html 兜底。
// 用法：node scripts/serve-static.mjs <port> <rootDir>
const port = Number(process.argv[2] ?? 3000);
const root = resolve(process.argv[3] ?? 'out');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

async function fileIfExists(path) {
  try {
    const info = await stat(path);
    return info.isFile() ? path : null;
  } catch {
    return null;
  }
}

async function resolveFile(urlPath) {
  const pathname = decodeURIComponent(new URL(urlPath, 'http://localhost').pathname);
  const clean = normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const full = join(root, clean);
  if (full !== root && !full.startsWith(root + sep)) return null;
  if (pathname.endsWith('/')) return fileIfExists(join(full, 'index.html'));
  const direct = await fileIfExists(full);
  if (direct) return direct;
  // trailingSlash 导出把页面放在同名目录下，无斜杠访问时回退到目录里的 index.html。
  const directoryIndex = await fileIfExists(join(full, 'index.html'));
  if (directoryIndex) return directoryIndex;
  return fileIfExists(`${full}.html`);
}

createServer(async (req, res) => {
  const target = await resolveFile(req.url ?? '/');
  if (!target) {
    const fallback = await fileIfExists(join(root, '404.html'));
    const body = fallback ? await readFile(fallback) : 'Not Found';
    res.writeHead(404, { 'Content-Type': fallback ? types['.html'] : 'text/plain' }).end(body);
    return;
  }
  const body = await readFile(target);
  const type = types[extname(target).toLowerCase()] ?? 'application/octet-stream';
  const range = typeof req.headers.range === 'string' ? /^bytes=(\d*)-(\d*)$/.exec(req.headers.range) : null;
  if (range && (range[1] !== '' || range[2] !== '')) {
    let start = range[1] === '' ? NaN : Number(range[1]);
    let end = range[2] === '' ? NaN : Number(range[2]);
    if (Number.isNaN(start)) {
      start = Math.max(0, body.length - end);
      end = body.length - 1;
    } else if (Number.isNaN(end)) {
      end = body.length - 1;
    }
    if (start < 0 || start > end || start >= body.length) {
      res.writeHead(416, { 'Content-Range': `bytes */${body.length}`, 'Accept-Ranges': 'bytes' }).end();
      return;
    }
    end = Math.min(end, body.length - 1);
    res.writeHead(206, {
      'Content-Type': type,
      'Content-Length': end - start + 1,
      'Content-Range': `bytes ${start}-${end}/${body.length}`,
      'Accept-Ranges': 'bytes',
    });
    res.end(body.subarray(start, end + 1));
    return;
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, 'Accept-Ranges': 'bytes' });
  res.end(body);
}).listen(port, '127.0.0.1', () => console.log(`静态站点预览: http://127.0.0.1:${port}/ (root: ${root})`));
