import { describe, expect, it } from 'vitest';
import { makeDelivery, toCsv } from '../../../scripts/tts/export-delivery';

describe('audio delivery inventory', () => {
  it('preserves text and version and escapes spreadsheet fields', () => {
    const rows = makeDelivery([{ key: 'listen.L001.prompt.v1', text: '你好,"小猫"\n请来。' }]);
    expect(rows[0]).toMatchObject({ audioKey: 'listen.L001.prompt.v1', text: '你好,"小猫"\n请来。', version: 1, targetFile: 'listen/listen.L001.prompt.v1.mp3', status: 'pending' });
    expect(toCsv(rows)).toContain('"你好,""小猫""\n请来。"');
  });
  it('rejects invalid or duplicate keys', () => {
    expect(() => makeDelivery([{ key: '../bad', text: 'x' }])).toThrow();
    expect(() => makeDelivery([{ key: 'common.x.v1', text: 'a' }, { key: 'common.x.v1', text: 'b' }])).toThrow();
  });
});
