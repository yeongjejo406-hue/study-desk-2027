import type { Board } from '../board/model';

export type RemoteBoard = { board: Board; revision: number; writeId: string };
export type Write = { board: Board; revision: number; writeId: string };
export type BoardSource = { read: () => Promise<RemoteBoard | null>; write: (attempt: Write) => Promise<number | null> };
type SyncStatus = 'loading' | 'load-error' | 'saved' | 'saving' | 'save-error' | 'conflict';
type Snapshot = { board: Board | null; status: SyncStatus; dirty: boolean; canReplaceRemote: boolean; limitReached: boolean };

export class BoardSync {
  private snapshot: Snapshot = { board: null, status: 'loading', dirty: false, canReplaceRemote: false, limitReached: false };
  private remote: RemoteBoard | null = null;
  private attempt: Write | null = null;
  private readonly listeners = new Set<() => void>();
  private active = false;
  private reading = false;
  private generation = 0;
  private edits = 0;
  private afterFirstSave: (() => void) | undefined;
  private readonly source: BoardSource;

  constructor(source: BoardSource) { this.source = source; }

  get = () => this.snapshot;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };

  start() {
    this.active = true;
    void this.refresh();
    return () => { this.active = false; this.generation++; this.reading = false; };
  }

  private publish(next: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...next };
    this.listeners.forEach(listener => listener());
  }

  async refresh(discard = false) {
    if (!this.active || this.reading || (this.snapshot.dirty && !discard)) return;
    if (discard && this.snapshot.status !== 'conflict') return;
    const generation = this.generation;
    const edits = this.edits;
    this.reading = true;
    try {
      const remote = await this.source.read();
      if (!this.active || this.generation !== generation || this.edits !== edits) return;
      this.remote = remote;
      this.attempt = null;
      this.afterFirstSave = undefined;
      this.publish({ board: remote?.board ?? null, status: 'saved', dirty: false, canReplaceRemote: false, limitReached: false });
    } catch {
      if (!this.active || this.generation !== generation) return;
      if (this.snapshot.status === 'loading') this.publish({ status: 'load-error' });
    } finally { if (this.generation === generation) this.reading = false; }
  }

  edit(fn: (board: Board) => Board) {
    const board = this.snapshot.board;
    if (!board) return;
    const next = fn(board);
    if (next !== board) this.replace(next);
  }

  replace(board: Board, afterFirstSave?: () => void) {
    if (!this.active || this.snapshot.status === 'loading' || this.snapshot.status === 'load-error') return;
    if (afterFirstSave) {
      if (this.snapshot.board || this.remote || this.snapshot.dirty) return;
      this.afterFirstSave = afterFirstSave;
    }
    this.edits++;
    this.publish({ board, dirty: true });
    if (this.snapshot.status === 'saved') void this.flush();
  }

  retry = () => {
    if (this.snapshot.status === 'load-error') {
      this.publish({ status: 'loading' });
      void this.refresh();
    } else if (this.snapshot.status === 'save-error') void this.flush();
    else if (!this.snapshot.dirty) void this.refresh();
  };

  async replaceRemote() {
    if (!this.snapshot.canReplaceRemote || this.snapshot.status !== 'conflict' || this.reading) return;
    const generation = this.generation;
    this.reading = true;
    this.publish({ status: 'saving' });
    try {
      const accepted = this.remote;
      const remote = await this.source.read();
      if (!this.active || this.generation !== generation) return;
      this.remote = remote;
      // A second change since the warning requires a fresh confirmation.
      if (remote?.revision !== accepted?.revision || remote?.writeId !== accepted?.writeId) {
        this.publish({ status: 'conflict' });
        return;
      }
      this.attempt = null;
      await this.flush();
    } catch {
      if (this.active && this.generation === generation) this.publish({ status: 'conflict' });
    } finally { if (this.generation === generation) this.reading = false; }
  }

  private async flush() {
    if (!this.active || !this.snapshot.board || !this.snapshot.dirty) return;
    const generation = this.generation;
    this.publish({ status: 'saving', limitReached: false });
    try {
      while (this.active && this.generation === generation && this.snapshot.dirty) {
        const board = this.snapshot.board!;
        if (!this.attempt && new TextEncoder().encode(JSON.stringify(board)).length > 2_000_000) {
          this.publish({ status: 'save-error', limitReached: true });
          return;
        }
        const attempt: Write = this.attempt ?? { board, revision: this.remote?.revision ?? 0, writeId: crypto.randomUUID() };
        this.attempt = attempt;
        let revision = await this.source.write(attempt);
        if (!this.active || this.generation !== generation) return;
        if (revision === null) {
          const remote = await this.source.read();
          if (!this.active || this.generation !== generation) return;
          if (remote?.writeId === attempt.writeId) revision = remote.revision;
          else {
            this.remote = remote;
            this.publish({ status: 'conflict', canReplaceRemote: attempt.revision > 0 && remote !== null });
            return;
          }
        }
        this.remote = { board: attempt.board, revision, writeId: attempt.writeId };
        this.attempt = null;
        this.afterFirstSave?.();
        this.afterFirstSave = undefined;
        const dirty = this.snapshot.board !== attempt.board;
        this.publish({ dirty, status: dirty ? 'saving' : 'saved', canReplaceRemote: false });
      }
    } catch {
      if (this.active && this.generation === generation) this.publish({ status: 'save-error' });
    }
  }
}
