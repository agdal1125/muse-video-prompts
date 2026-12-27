import {createServer} from 'node:http';
import {render} from './html.mjs';

const doc = await render();
const server = createServer((req, res) => {
  const {port} = server.address();
  const host = req.headers.host;
  if (host !== '127.0.0.1:' + port && host !== 'localhost:' + port ||
      !['GET','HEAD'].includes(req.method) || req.url !== '/' ||
      req.headers['sec-fetch-site'] === 'cross-site' && req.headers['sec-fetch-mode'] !== 'navigate') {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin'});
  res.end(req.method === 'GET' ? doc : undefined);
});
server.listen(Number(process.env.PORT || 4371),'127.0.0.1',
  () => console.log('Muse · http://127.0.0.1:' + server.address().port + '/'));
