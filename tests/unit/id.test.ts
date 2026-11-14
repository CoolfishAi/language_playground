import { afterEach, expect, it, vi } from 'vitest';
import { createId } from '../../src/lib/id';

afterEach(() => { vi.unstubAllGlobals(); });

it('uses native UUID generation when available', () => {
 const randomUUID = vi.fn(() => '12345678-1234-4234-9234-123456789abc');
 vi.stubGlobal('crypto', { randomUUID });
 expect(createId()).toBe('12345678-1234-4234-9234-123456789abc');
 expect(randomUUID).toHaveBeenCalledOnce();
});

it('generates distinct UUID v4 identifiers with getRandomValues when native UUID is absent', () => {
 let call = 0;
 const getRandomValues = vi.fn((bytes: Uint8Array) => bytes.fill(call++ ? 255 : 0));
 vi.stubGlobal('crypto', { getRandomValues });
 expect(createId()).toBe('00000000-0000-4000-8000-000000000000');
 expect(createId()).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
 expect(getRandomValues).toHaveBeenCalledTimes(2);
});

it('rejects missing secure randomness instead of creating weak identifiers', () => {
 vi.stubGlobal('crypto', {});
 expect(() => createId()).toThrow(/Secure random/);
});
