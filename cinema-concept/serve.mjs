import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';

const types = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8',
  js: 'application/javascript; charset=utf-8', jpg: 'image/jpeg', woff2: 'font/woff2',
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://127.0.0.1');
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  const type = types[file.split('.').at(-1)];
  if (!type || !/^(?:assets\/(?:[\w-]+\/)*)?[\w-]+\.[a-z0-9]+$/.test(file)) {
    response.writeHead(404).end();
    return;
  }
  const source = new URL(file, import.meta.url);
  const info = await stat(source).catch(() => null);
  if (!info?.isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'content-type': type, 'content-length': info.size });
  if (request.method === 'HEAD') response.end();
  else createReadStream(source).pipe(response);
}).listen(3035, '127.0.0.1', () => console.log('CinemaCity concept at http://127.0.0.1:3035/'));
