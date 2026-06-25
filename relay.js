// Telosmancy Item Link Relay Server
// Stores item data keyed by sender name for 60 seconds.
// Run with: node relay.js
// Optionally set PORT environment variable (default 8080).

const http = require('http');

const PORT = parseInt(process.env.PORT || '8080', 10);
const TTL_MS = 60_000;

// senderNameLower -> { data: string, ts: number }
const store = new Map();

// Clean expired entries every 30 seconds
setInterval(() => {
    const now = Date.now();
    for (const [k, v] of store) {
        if (now - v.ts > TTL_MS) store.delete(k);
    }
}, 30_000);

const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');

    if (req.method === 'POST' && req.url === '/item') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const { sender, data } = JSON.parse(body);
                if (typeof sender !== 'string' || typeof data !== 'string') {
                    res.writeHead(400).end();
                    return;
                }
                store.set(sender.toLowerCase(), { data, ts: Date.now() });
                res.writeHead(200).end('{}');
            } catch {
                res.writeHead(400).end();
            }
        });
    } else if (req.method === 'GET' && req.url.startsWith('/item?sender=')) {
        const sender = decodeURIComponent(req.url.slice('/item?sender='.length)).toLowerCase();
        const entry = store.get(sender);
        if (!entry || Date.now() - entry.ts > TTL_MS) {
            store.delete(sender);
            res.writeHead(404).end('{}');
        } else {
            res.writeHead(200, { 'Content-Type': 'application/json' })
               .end(JSON.stringify({ data: entry.data }));
        }
    } else {
        res.writeHead(404).end();
    }
});

server.listen(PORT, () => {
    console.log(`Item relay listening on :${PORT}`);
});
