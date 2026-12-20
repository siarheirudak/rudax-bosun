import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';

export type EventInput = {
  type: string;
  taskId: string | null;
  data: unknown;
};

export type EventRecord = {
  seq: number;
  ts: string;
  type: string;
  taskId: string | null;
  data: unknown;
};

export type EventLog = {
  append(event: EventInput): EventRecord;
  list(): EventRecord[];
  close(): void;
};

type EventRow = {
  seq: number;
  ts: string;
  type: string;
  task_id: string | null;
  data: string;
};

function toRecord(row: EventRow): EventRecord {
  return {
    seq: row.seq,
    ts: row.ts,
    type: row.type,
    taskId: row.task_id,
    data: JSON.parse(row.data) as unknown,
  };
}

export function openEventLog(dbPath: string): EventLog {
  mkdirSync(dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      seq INTEGER PRIMARY KEY,
      ts TEXT NOT NULL,
      type TEXT NOT NULL,
      task_id TEXT,
      data TEXT NOT NULL
    )
  `);

  const insert = db.prepare(
    'INSERT INTO events (ts, type, task_id, data) VALUES (@ts, @type, @taskId, @data)',
  );
  const selectAll = db.prepare('SELECT seq, ts, type, task_id, data FROM events ORDER BY seq ASC');

  return {
    append(event: EventInput): EventRecord {
      const ts = new Date().toISOString();
      const data = JSON.stringify(event.data);
      const result = insert.run({
        ts,
        type: event.type,
        taskId: event.taskId,
        data,
      });
      return {
        seq: Number(result.lastInsertRowid),
        ts,
        type: event.type,
        taskId: event.taskId,
        data: event.data,
      };
    },
    list(): EventRecord[] {
      return (selectAll.all() as EventRow[]).map(toRecord);
    },
    close(): void {
      db.close();
    },
  };
}
