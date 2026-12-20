import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { ProtocolMetaSchema, protocolVersion } from './index.js';

describe('protocol scaffold', () => {
  it('exports protocol version 1', () => {
    expect(protocolVersion).toBe(1);
  });

  it('parses a valid meta payload with valibot', () => {
    const parsed = v.parse(ProtocolMetaSchema, {
      buildId: 'scaffold',
      protocol: 1,
      minClient: 1,
      serverTime: '2026-12-20T00:00:00.000Z',
    });

    expect(parsed).toEqual({
      buildId: 'scaffold',
      protocol: 1,
      minClient: 1,
      serverTime: '2026-12-20T00:00:00.000Z',
    });
  });

  it('rejects a meta payload with the wrong protocol version', () => {
    const result = v.safeParse(ProtocolMetaSchema, {
      buildId: 'scaffold',
      protocol: 2,
      minClient: 1,
      serverTime: '2026-12-20T00:00:00.000Z',
    });

    expect(result.success).toBe(false);
  });
});
