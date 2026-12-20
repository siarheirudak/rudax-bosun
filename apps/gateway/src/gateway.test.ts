import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { ProblemDetailsSchema, ProtocolMetaSchema } from '../../../packages/protocol/src/index.js';
import { createGateway } from './gateway.js';

const INDEX_HTML = '<!doctype html><html><body>t-002 static root</body></html>\n';
const ASSET_JS = 'console.log("t-002-asset");\n';
const ORIGIN = 'http://bosun.test';
const FROZEN_NOW = new Date('2026-12-20T12:34:56.789Z');
const FROZEN_SERVER_TIME = '2026-12-20T12:34:56.789Z';

const requireFromProtocol = createRequire(
  fileURLToPath(new URL('../../../packages/protocol/package.json', import.meta.url)),
);
const valibot = requireFromProtocol('valibot') as {
  safeParse: (
    schema: unknown,
    input: unknown,
  ) => { success: true; output: unknown } | { success: false };
};

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function createTempGateway(options?: { now?: () => Date }) {
  const dir = mkdtempSync(join(tmpdir(), 'rudax-bosun-gateway-'));
  tempDirs.push(dir);
  const staticRoot = join(dir, 'static');
  mkdirSync(join(staticRoot, 'assets'), { recursive: true });
  writeFileSync(join(staticRoot, 'index.html'), INDEX_HTML);
  writeFileSync(join(staticRoot, 'assets', 'app.abc123.js'), ASSET_JS);

  const gateway = createGateway({
    staticRoot,
    dbPath: join(dir, 'bosun.sqlite'),
    buildId: 't-002-test',
    ...(options?.now ? { now: options.now } : {}),
  });

  return { gateway };
}

async function readText(response: Response): Promise<string> {
  return await response.text();
}

function expectNoAbsoluteApiOrigin(response: Response, body: string): void {
  expect(response.headers.get('location')).toBeNull();
  expect(body).not.toMatch(/https?:\/\//);
}

describe('T-002 gateway origin, meta, cache, and problem responses', () => {
  it('AC1: serves staticRoot index.html and /api/v1/meta on one origin without absolute API URLs', async () => {
    const { gateway } = createTempGateway({ now: () => FROZEN_NOW });

    const root = await gateway.fetch(new Request(`${ORIGIN}/`));
    const rootBody = await readText(root);
    expect(root.status).toBe(200);
    expect(rootBody).toBe(INDEX_HTML);
    expectNoAbsoluteApiOrigin(root, rootBody);

    const index = await gateway.fetch(new Request(`${ORIGIN}/index.html`));
    const indexBody = await readText(index);
    expect(index.status).toBe(200);
    expect(indexBody).toBe(INDEX_HTML);
    expectNoAbsoluteApiOrigin(index, indexBody);

    const meta = await gateway.fetch(new Request(`${ORIGIN}/api/v1/meta`));
    const metaBody = await readText(meta);
    expect(meta.status).toBe(200);
    expect(meta.headers.get('content-type')?.startsWith('application/json')).toBe(true);
    expectNoAbsoluteApiOrigin(meta, metaBody);

    const parsed = valibot.safeParse(ProtocolMetaSchema, JSON.parse(metaBody) as unknown);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.output).toEqual({
        buildId: 't-002-test',
        protocol: 1,
        minClient: 1,
        serverTime: FROZEN_SERVER_TIME,
      });
    }
  });

  it('AC2: GET /api/v1/meta needs no auth and returns ProtocolMeta JSON for buildId t-002-test', async () => {
    const { gateway } = createTempGateway({ now: () => FROZEN_NOW });
    const response = await gateway.fetch(new Request(`${ORIGIN}/api/v1/meta`));
    const bodyText = await readText(response);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')?.startsWith('application/json')).toBe(true);

    const body = JSON.parse(bodyText) as unknown;
    const parsed = valibot.safeParse(ProtocolMetaSchema, body);
    expect(parsed.success).toBe(true);
    expect(body).toEqual({
      buildId: 't-002-test',
      protocol: 1,
      minClient: 1,
      serverTime: FROZEN_SERVER_TIME,
    });
  });

  it('AC2: serverTime is ISO-8601 UTC when now is omitted', async () => {
    const { gateway } = createTempGateway();
    const response = await gateway.fetch(new Request(`${ORIGIN}/api/v1/meta`));
    const body = JSON.parse(await readText(response)) as { serverTime: string };
    expect(response.status).toBe(200);
    expect(body.serverTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/);
    expect(Number.isNaN(Date.parse(body.serverTime))).toBe(false);
  });

  it('AC4: /api/* is no-store, index.html is no-cache, hashed assets are immutable', async () => {
    const { gateway } = createTempGateway({ now: () => FROZEN_NOW });

    const meta = await gateway.fetch(new Request(`${ORIGIN}/api/v1/meta`));
    expect(meta.headers.get('cache-control')).toBe('no-store');

    const missing = await gateway.fetch(new Request(`${ORIGIN}/api/v1/missing`));
    expect(missing.headers.get('cache-control')).toBe('no-store');

    const root = await gateway.fetch(new Request(`${ORIGIN}/`));
    expect(root.headers.get('cache-control')).toBe('no-cache');

    const index = await gateway.fetch(new Request(`${ORIGIN}/index.html`));
    expect(index.headers.get('cache-control')).toBe('no-cache');

    const asset = await gateway.fetch(new Request(`${ORIGIN}/assets/app.abc123.js`));
    expect(asset.status).toBe(200);
    expect(await readText(asset)).toBe(ASSET_JS);
    expect(asset.headers.get('cache-control')).toBe('max-age=31536000, immutable');
  });

  it('AC5: GET /api/v1/missing returns RFC 9457 404 problem details', async () => {
    const { gateway } = createTempGateway();
    const response = await gateway.fetch(new Request(`${ORIGIN}/api/v1/missing`));
    const body = JSON.parse(await readText(response)) as unknown;

    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')?.startsWith('application/problem+json')).toBe(true);
    expect(response.headers.get('cache-control')).toBe('no-store');

    const parsed = valibot.safeParse(ProblemDetailsSchema, body);
    expect(parsed.success).toBe(true);
    expect(body).toMatchObject({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      instance: '/api/v1/missing',
    });
  });

  it('AC5: POST /api/v1/meta returns RFC 9457 405 problem details', async () => {
    const { gateway } = createTempGateway();
    const response = await gateway.fetch(new Request(`${ORIGIN}/api/v1/meta`, { method: 'POST' }));
    const body = JSON.parse(await readText(response)) as unknown;

    expect(response.status).toBe(405);
    expect(response.headers.get('content-type')?.startsWith('application/problem+json')).toBe(true);
    expect(response.headers.get('cache-control')).toBe('no-store');

    const parsed = valibot.safeParse(ProblemDetailsSchema, body);
    expect(parsed.success).toBe(true);
    expect(body).toMatchObject({
      type: 'about:blank',
      title: 'Method Not Allowed',
      status: 405,
      instance: '/api/v1/meta',
    });
  });
});
