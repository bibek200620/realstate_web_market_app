import express from 'express';
import { resolve } from 'node:path';
import { createServer as createViteServer } from 'vite';
import { apiRouter, errorHandler } from './app';
import { db } from './db';
import { seedDatabase } from './seed';

seedDatabase();
const app = express();
app.disable('x-powered-by');
app.use('/api', apiRouter);
app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }));
app.use(errorHandler);

const dev = process.argv.includes('--dev');
if (dev) {
  const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
} else {
  const dist = resolve('dist');
  app.use(express.static(dist));
  app.get(/.*/, (_req, res) => res.sendFile(resolve(dist, 'index.html')));
}

const port = Number(process.env.PORT || 5180);
const host = process.env.HOST || '127.0.0.1';
const server = app.listen(port, host, () =>
  console.log(`EstateHub ready at http://${host}:${port}`),
);
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () =>
    server.close(() => {
      db.close();
      process.exit(0);
    }),
  );
}
