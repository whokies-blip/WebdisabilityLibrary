// /api/arena: a web socket for each player of the great arena of "The Snake".
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { createHost, serveArena } from '../lib/arena-host.js';
import { createService } from '../lib/service.js';
import { blobStore } from '../lib/store.js';
const store = await blobStore(), service = createService({ store }), server = http.createServer((_, res) => { res.writeHead(426, { 'Content-Type': 'text/plain' }).end('web socket only'); });
serveArena(new WebSocketServer({ server, maxPayload: 4096, perMessageDeflate: false }), createHost({ store, nameOf: async (code) => (await service.login({ code })).name, secret: () => service.sign('arena') }));
export default server;
