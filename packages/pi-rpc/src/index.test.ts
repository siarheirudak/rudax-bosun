import { describe, expect, it } from 'vitest';
import { piRpcPlaceholder } from './index.js';

describe('pi-rpc scaffold', () => {
  it('exports the placeholder package identity', () => {
    expect(piRpcPlaceholder.name).toBe('@rudax-bosun/pi-rpc');
  });
});
