import type { Board } from '../board/model';
import type { AccountClient } from './client';
import type { BoardSource } from './sync';

function isBoard(value: unknown): value is Board {
  if (!value || typeof value !== 'object') return false;
  const b = value as Partial<Board>;
  return b.schemaVersion === 1 && Array.isArray(b.tasks) &&
    b.tasks.every(t => t && typeof t.title === 'string' && typeof t.due === 'string' && Array.isArray(t.logs) && Array.isArray(t.stages)) &&
    !!b.selected && typeof b.selected === 'object' && !!b.session &&
    typeof b.skipped?.date === 'string' && Array.isArray(b.skipped.ids) && Array.isArray(b.removed);
}

export function accountSource(client: AccountClient, owner: string): BoardSource {
  return {
    async read() {
      const { data, error } = await client.from('dp_boards').select('board,revision,write_id').eq('owner_id', owner).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      if (!isBoard(data.board)) throw new Error('작업판 형식을 확인하지 못했어요.');
      return { board: data.board, revision: data.revision, writeId: data.write_id };
    },
    async write({ board, revision, writeId }) {
      const table = client.from('dp_boards');
      const { data, error } = revision === 0
        ? await table.insert({ owner_id: owner, board, write_id: writeId }).select('revision').single()
        : await table.update({ board, revision: revision + 1, write_id: writeId }).eq('owner_id', owner).eq('revision', revision).select('revision').maybeSingle();
      if (revision === 0 && error?.code === '23505') return null;
      if (error) throw error;
      return data?.revision ?? null;
    },
  };
}
