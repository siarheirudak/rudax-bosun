import { describe, expect, it } from 'vitest';
import { scaffoldLabel } from './scaffold';

describe('pwa scaffold', () => {
  it('exports the static placeholder label', () => {
    expect(scaffoldLabel).toBe('rudax-bosun scaffold');
  });
});
