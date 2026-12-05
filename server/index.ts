import './env';
import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { closeDatabase } from './db';
import { createApiRouter, HttpError } from './routes';

const app = express();
const PORT = Number(process.env.PORT || 4178);
const HOST = process.env.HOST || '0.0.0.0';
const DIST = path.join(process.cwd(), 'dist');

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: false, limit: '2mb' }));
app.use(cookieParser());

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

app.use('/api', createApiRouter());

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

if (fs.existsSync(DIST)) {
  app.use(
    express.static(DIST, {
      maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0,
      index: false,
    }),
  );
  app.get('*', (req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.sendFile(path.join(DIST, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      name: 'Warmstart API',
      status: 'running',
      note: 'The frontend build (dist/) is not present. Run npm run dev for the Vite app, or npm run build for production.',
      health: '/api/health',
    });
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

app.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof z.ZodError) {
    res.status(400).json({
      error: error.issues.map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`).join(' '),
    });
    return;
  }
  if (error instanceof multer.MulterError) {
    res.status(400).json({
      error:
        error.code === 'LIMIT_FILE_SIZE'
          ? 'That file is larger than 4 MB. Upload a smaller CV or paste the text.'
          : error.message,
    });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  const message = error instanceof Error ? error.message : 'Unknown error';
  if (/UNIQUE constraint failed|FOREIGN KEY constraint failed/.test(message)) {
    res.status(409).json({ error: 'That record conflicts with an existing one.' });
    return;
  }
  // eslint-disable-next-line no-console
  console.error(`[warmstart] ${req.method} ${req.path} failed:`, error);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

const server = app.listen(PORT, HOST, () => {
  // eslint-disable-next-line no-console
  console.log(`Warmstart API listening on http://localhost:${PORT}`);
  if (fs.existsSync(DIST)) {
    // eslint-disable-next-line no-console
    console.log(`Serving frontend from ${DIST}`);
  }
});

function shutdown(signal: string): void {
  // eslint-disable-next-line no-console
  console.log(`\n${signal} received. Closing Warmstart.`);
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
