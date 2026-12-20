import { existsSync, readFileSync, statSync } from 'node:fs';
import type { Server } from 'node:http';
import { extname, isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { minClientVersion, protocolVersion } from '@rudax-bosun/protocol';
import { Hono } from 'hono';
import { type EventLog, openEventLog } from './event-log.js';

export type GatewayOptions = {
  staticRoot: string;
  dbPath: string;
  buildId: string;
  now?: () => Date;
};

export type Gateway = {
  fetch(request: Request): Response | Promise<Response>;
};

export type StartGatewayOptions = {
  staticRoot?: string;
  dbPath?: string;
  buildId?: string;
  hostname?: string;
  port?: number;
};

export type RunningGateway = {
  url: string;
  close(): Promise<void>;
};

const gatewayLogs = new WeakMap<Gateway, EventLog>();

const MIME_TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function problemResponse(
  status: 404 | 405,
  title: 'Not Found' | 'Method Not Allowed',
  instance: string,
): Response {
  return new Response(
    JSON.stringify({
      type: 'about:blank',
      title,
      status,
      instance,
    }),
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': 'application/problem+json',
      },
    },
  );
}

function cacheControlFor(pathname: string, filePath: string): string {
  if (pathname === '/' || pathname === '/index.html' || filePath.endsWith(`${sep}index.html`)) {
    return 'no-cache';
  }
  if (pathname.startsWith('/assets/')) {
    return 'max-age=31536000, immutable';
  }
  return 'no-cache';
}

function resolveStaticPath(staticRoot: string, pathname: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  if (decoded.includes('\0')) {
    return null;
  }

  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const root = resolve(staticRoot);
  const candidate = resolve(root, relative);
  if (candidate !== root && !candidate.startsWith(root + sep)) {
    return null;
  }
  return candidate;
}

function fileResponse(filePath: string, pathname: string, method: string): Response | null {
  if (!existsSync(filePath)) {
    return null;
  }
  const stats = statSync(filePath);
  if (!stats.isFile()) {
    return null;
  }

  const body = method === 'HEAD' ? null : readFileSync(filePath);
  const headers = new Headers({
    'Cache-Control': cacheControlFor(pathname, filePath),
    'Content-Type': MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
  });
  return new Response(body, { status: 200, headers });
}

function serveStatic(staticRoot: string, request: Request): Response {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method;

  if (method !== 'GET' && method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const directPath = resolveStaticPath(staticRoot, pathname);
  if (directPath) {
    const direct = fileResponse(directPath, pathname, method);
    if (direct) {
      return direct;
    }
  }

  const looksLikeFile = extname(pathname) !== '';
  if (!looksLikeFile) {
    const indexPath = resolveStaticPath(staticRoot, '/index.html');
    if (indexPath) {
      const index = fileResponse(indexPath, '/index.html', method);
      if (index) {
        return index;
      }
    }
  }

  return new Response('Not Found', { status: 404 });
}

function isApiPath(pathname: string): boolean {
  return pathname === '/api' || pathname.startsWith('/api/');
}

export function createGateway(options: GatewayOptions): Gateway {
  const eventLog = openEventLog(options.dbPath);
  const now = options.now ?? (() => new Date());
  const app = new Hono();

  app.use('/api/*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

  app.get('/api/v1/meta', (c) => {
    return c.json({
      buildId: options.buildId,
      protocol: protocolVersion,
      minClient: minClientVersion,
      serverTime: now().toISOString(),
    });
  });

  app.all('/api/v1/meta', (c) => {
    return problemResponse(405, 'Method Not Allowed', new URL(c.req.url).pathname);
  });

  app.all('/api/*', (c) => {
    return problemResponse(404, 'Not Found', new URL(c.req.url).pathname);
  });

  const gateway: Gateway = {
    fetch(request: Request): Response | Promise<Response> {
      const pathname = new URL(request.url).pathname;
      if (isApiPath(pathname)) {
        return app.fetch(request);
      }
      return serveStatic(options.staticRoot, request);
    },
  };

  gatewayLogs.set(gateway, eventLog);
  return gateway;
}

function findRepoRoot(startDir: string): string {
  let current = startDir;
  while (true) {
    if (existsSync(join(current, 'pnpm-workspace.yaml'))) {
      return current;
    }
    const parent = resolve(current, '..');
    if (parent === current) {
      throw new Error('repository root not found');
    }
    current = parent;
  }
}

function resolveFromRepo(repoRoot: string, value: string): string {
  return isAbsolute(value) ? value : resolve(repoRoot, value);
}

function readPort(value: string | undefined, fallback: number): number {
  if (value === undefined || value === '') {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`invalid PORT: ${value}`);
  }
  return parsed;
}

function listen(server: Server): Promise<void> {
  return new Promise((resolveListen, reject) => {
    if (server.listening) {
      resolveListen();
      return;
    }
    server.once('listening', () => {
      resolveListen();
    });
    server.once('error', reject);
  });
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolveClose, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolveClose();
    });
  });
}

export async function startGateway(options: StartGatewayOptions = {}): Promise<RunningGateway> {
  const repoRoot = findRepoRoot(fileURLToPath(new URL('.', import.meta.url)));
  const staticRoot = options.staticRoot ?? join(repoRoot, 'apps/pwa/dist');
  const dbPath = resolveFromRepo(
    repoRoot,
    options.dbPath ?? process.env.BOSUN_DB_PATH ?? 'var/bosun.sqlite',
  );
  const buildId = options.buildId ?? process.env.BUILD_ID ?? '0.0.0';
  const hostname = options.hostname ?? process.env.HOST ?? '127.0.0.1';
  const port = options.port ?? readPort(process.env.PORT, 8787);

  const gateway = createGateway({ staticRoot, dbPath, buildId });
  const server = serve({
    fetch: (request) => gateway.fetch(request),
    hostname,
    port,
  }) as Server;

  await listen(server);

  return {
    url: `http://${hostname}:${port}`,
    async close(): Promise<void> {
      await closeServer(server);
      gatewayLogs.get(gateway)?.close();
    },
  };
}
