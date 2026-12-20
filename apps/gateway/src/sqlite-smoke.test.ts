import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { afterEach, describe, expect, it } from 'vitest';

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('better-sqlite3 smoke', () => {
  it('opens a WAL database and round-trips rows with a prepared statement', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rudax-bosun-sqlite-'));
    tempDirs.push(dir);
    const db = new Database(join(dir, 'smoke.db'));

    try {
      const journalMode = db.pragma('journal_mode = WAL', { simple: true });
      expect(journalMode).toBe('wal');

      db.exec(`
        CREATE TABLE events(
          seq INTEGER PRIMARY KEY,
          type TEXT NOT NULL,
          data TEXT NOT NULL
        ) STRICT
      `);

      const insert = db.prepare('INSERT INTO events (type, data) VALUES (?, ?)');
      insert.run('task.created', '{"ok":true}');
      insert.run('task.status', '{"status":"running"}');

      const rows = db.prepare('SELECT seq, type, data FROM events ORDER BY seq').all();
      expect(rows).toEqual([
        { seq: 1, type: 'task.created', data: '{"ok":true}' },
        { seq: 2, type: 'task.status', data: '{"status":"running"}' },
      ]);
    } finally {
      db.close();
    }
  });
});
