import { createContext, useContext } from 'react';
import type { Board, Task } from './model';

export type BoardMode = 'demo' | 'local' | 'account';
type Store = { data: Board; personal: Board | null; mode: BoardMode; today: string; update: (fn: (data: Board) => Board) => void; savePersonal: (data: Board) => void; updateTask: (id: string, fn: (task: Task) => Task) => void };

export const BoardContext = createContext<Store | null>(null);

export function useBoard() {
  const store = useContext(BoardContext);
  if (!store) throw new Error('작업판을 열 수 없어요.');
  return store;
}
