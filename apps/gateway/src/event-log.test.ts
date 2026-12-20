import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { afterEach, describe, expect, it } from 'vitest';
import { openEventLog } from './event-log.js';

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function tempDbPath(): string {
  const dir = mkdtempSync(join(tmpdir(), 'rudax-bosun-events-'));
  tempDirs.push(dir);
  return join(dir, 'events.sqlite');
}

function publicMethodNames(value: object): string[] {
  const names = new Set<string>();
  let current: object | null = value;
  while (current && current !== Object.prototype) {
    for (const name of Object.getOwnPropertyNames(current)) {
      if (name === 'constructor') {
        continue;
      }
      const descriptor = Object.getOwnPropertyDescriptor(current, name);
      if (descriptor && typeof descriptor.value === 'function') {
        names.add(name);
      }
    }
    current = Object.getPrototypeOf(current) as object | null;
  }
  return [...names].sort();
}

describe('T-002 SQLite event log', () => {
  it('AC3: openEventLog creates events(seq INTEGER PRIMARY KEY, ts, type, task_id, data)', () => {
    const dbPath = tempDbPath();
    const log = openEventLog(dbPath);

    try {
      const db = new Database(dbPath, { readonly: true });
      try {
        const columns = db.prepare('PRAGMA table_info(events)').all() as Array<{
          name: string;
          type: string;
          pk: number;
        }>;
        const names = columns.map((column) => column.name);
        expect(names).toEqual(expect.arrayContaining(['seq', 'ts', 'type', 'task_id', 'data']));

        const seq = columns.find((column) => column.name === 'seq');
        expect(seq?.type.toUpperCase()).toBe('INTEGER');
        expect(seq?.pk).toBe(1);
      } finally {
        db.close();
      }
    } finally {
      log.close();
    }
  });

  it('AC3: append then list returns the two task events in seq order and survives reopen', () => {
    const dbPath = tempDbPath();
    const log = openEventLog(dbPath);

    try {
      log.append({
        type: 'task.created',
        taskId: 'task-1',
        data: { clientMsgId: 'm1' },
      });
      log.append({
        type: 'task.status',
        taskId: 'task-1',
        data: { status: 'running' },
      });

      const rows = log.list();
      expect(rows).toHaveLength(2);

      const first = rows[0];
      const second = rows[1];
      expect(first?.seq).toBe(1);
      expect(first?.type).toBe('task.created');
      expect(first?.taskId).toBe('task-1');
      expect(first?.data).toEqual({ clientMsgId: 'm1' });
      expect(first?.ts.length).toBeGreaterThan(0);

      expect(second?.seq).toBe(2);
      expect(second?.type).toBe('task.status');
      expect(second?.taskId).toBe('task-1');
      expect(second?.data).toEqual({ status: 'running' });
      expect(second?.ts.length).toBeGreaterThan(0);
    } finally {
      log.close();
    }

    const reopened = openEventLog(dbPath);
    try {
      const rows = reopened.list();
      expect(rows).toHaveLength(2);
      expect(rows[0]?.seq).toBe(1);
      expect(rows[0]?.type).toBe('task.created');
      expect(rows[0]?.taskId).toBe('task-1');
      expect(rows[0]?.data).toEqual({ clientMsgId: 'm1' });
      expect(rows[1]?.seq).toBe(2);
      expect(rows[1]?.type).toBe('task.status');
      expect(rows[1]?.taskId).toBe('task-1');
      expect(rows[1]?.data).toEqual({ status: 'running' });
    } finally {
      reopened.close();
    }
  });

  it('AC3: the public event-log API has append, list, and close only', () => {
    const log = openEventLog(tempDbPath());
    try {
      expect(typeof log.append).toBe('function');
      expect(typeof log.list).toBe('function');
      expect(typeof log.close).toBe('function');
      expect(publicMethodNames(log)).toEqual(['append', 'close', 'list']);
    } finally {
      log.close();
    }
  });
});
