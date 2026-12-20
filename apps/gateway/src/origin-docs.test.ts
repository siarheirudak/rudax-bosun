import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
}

function dependencyMap(pkg: Record<string, unknown>): Record<string, string> {
  const deps = pkg.dependencies;
  if (deps === undefined) {
    return {};
  }
  return deps as Record<string, string>;
}

function listFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(path));
    } else {
      files.push(path);
    }
  }
  return files;
}

describe('T-002 docs, PWA origin, and pinned dependencies', () => {
  it('AC6: README documents the local start sequence, listen address, paths, and Tailscale later', () => {
    const readme = readFileSync(join(repoRoot, 'README.md'), 'utf8');

    expect(readme).toContain('pnpm build');
    expect(readme).toContain('pnpm --filter @rudax-bosun/gateway start');
    expect(readme).toContain('127.0.0.1:8787');
    expect(readme).toContain('HOST');
    expect(readme).toContain('PORT');
    expect(readme).toContain('apps/pwa/dist');
    expect(readme).toContain('BOSUN_DB_PATH');
    expect(readme).toContain('var/bosun.sqlite');
    expect(readme).toContain('https://<machine>.<tailnet>.ts.net');
    expect(readme).toContain('Tailscale Serve');
    expect(readme).toMatch(/does not configure Tailscale/i);
  });

  it('AC7: PWA source and index.html use no absolute API origin and only relative /api/v1/ paths', () => {
    const files = [
      join(repoRoot, 'apps/pwa/index.html'),
      ...listFiles(join(repoRoot, 'apps/pwa/src')),
    ];

    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      const absoluteUrls = text.match(/https?:\/\/[^\s"'`)]+/g) ?? [];
      for (const url of absoluteUrls) {
        expect(url, file).not.toMatch(/\/api(\/|$)/);
      }

      const apiMentions = text.match(/\/api\/[^\s"'`)]*/g) ?? [];
      for (const mention of apiMentions) {
        expect(mention.startsWith('/api/v1/'), `${file}: ${mention}`).toBe(true);
      }
    }
  });

  it('AC8: gateway pins Hono, better-sqlite3, and protocol; protocol pins valibot only', () => {
    const gateway = readJson(join(repoRoot, 'apps/gateway/package.json'));
    const protocol = readJson(join(repoRoot, 'packages/protocol/package.json'));
    const pwa = readJson(join(repoRoot, 'apps/pwa/package.json'));
    const root = readJson(join(repoRoot, 'package.json'));

    const gatewayDeps = dependencyMap(gateway);
    expect(gatewayDeps.hono).toBe('4.13.27');
    expect(gatewayDeps['@hono/node-server']).toBe('2.1.13');
    expect(gatewayDeps['better-sqlite3']).toBe('13.2.0');
    expect(gatewayDeps['@rudax-bosun/protocol']).toMatch(/^workspace:/);
    expect(gatewayDeps.valibot).toBeUndefined();
    expect(gatewayDeps.zod).toBeUndefined();

    const protocolDeps = dependencyMap(protocol);
    expect(protocolDeps.valibot).toBe('1.6.0');
    expect(protocolDeps.zod).toBeUndefined();

    for (const pkg of [pwa, root]) {
      const deps = {
        ...dependencyMap(pkg),
        ...((pkg.devDependencies as Record<string, string> | undefined) ?? {}),
      };
      expect(deps.valibot).toBeUndefined();
      expect(deps.zod).toBeUndefined();
    }
  });
});
