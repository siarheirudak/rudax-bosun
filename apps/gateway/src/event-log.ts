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

export function openEventLog(_dbPath: string): EventLog {
  throw new Error('not implemented');
}
