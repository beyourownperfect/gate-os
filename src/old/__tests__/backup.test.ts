import { describe, expect, it } from 'vitest';
import { blobToDataUrl, dataUrlToBlob, validateBackup } from '../data/backup';

describe('backup validation and attachment encoding', () => {
  it('round-trips a binary blob through data URL encoding', async () => {
    const original = new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], {
      type: 'image/png',
    });
    const encoded = await blobToDataUrl(original);
    expect(encoded.startsWith('data:image/png;base64,')).toBe(true);
    const decoded = dataUrlToBlob(encoded);
    expect(decoded.type).toBe('image/png');
    expect(decoded.size).toBe(original.size);
  });

  it('accepts valid version 1 and version 2 backups', () => {
    const baseRecords = {
      subjects: [{ id: 's1', name: 'OS', color: '#0B6F64', order: 0 }],
      topics: [],
      concepts: [],
      questions: [],
      attempts: [],
      notes: [],
      assets: [
        {
          id: 'a1',
          questionId: 'q1',
          name: 'shot.png',
          mimeType: 'image/png',
          size: 4,
          blob: 'data:image/png;base64,AAAA',
        },
      ],
      events: [],
      settings: [],
    };
    expect(() =>
      validateBackup({ format: 'gate-os-backup', version: 1, exportedAt: '', records: baseRecords }),
    ).not.toThrow();
    expect(() =>
      validateBackup({
        format: 'gate-os-backup',
        version: 2,
        exportedAt: '',
        records: { ...baseRecords, noteRevisions: [] },
      }),
    ).not.toThrow();
  });

  it('rejects malformed backups and bad attachment data URLs', () => {
    expect(() => validateBackup({ format: 'wrong', version: 2, records: {} })).toThrow();
    expect(() =>
      validateBackup({
        format: 'gate-os-backup',
        version: 2,
        records: {
          subjects: [],
          topics: [],
          concepts: [],
          questions: [],
          attempts: [],
          notes: [],
          assets: [{ id: 'a1', blob: 'not-a-data-url' }],
          events: [],
          settings: [],
        },
      }),
    ).toThrow(/attachment/i);
  });
});
