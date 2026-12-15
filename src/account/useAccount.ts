// 앱 어디서든 로그인 상태를 읽는다. 로그인되면 공부 기록 동기화도 함께 켠다.
import type { Session } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import { connectStudyAccount } from '../study/store';
import { openAccountClient, type AccountClient } from './client';

export type AccountState =
  | { status: 'loading' | 'unconfigured' | 'unavailable' }
  | { status: 'ready'; client: AccountClient; session: Session | null };

let state: AccountState = { status: 'loading' };
const listeners = new Set<() => void>();
const publish = (next: AccountState) => { state = next; listeners.forEach(l => l()); };

void openAccountClient().then(client => {
  if (!client || client === 'mail-pending') { publish({ status: 'unconfigured' }); return; }
  client.auth.onAuthStateChange((_event, session) => {
    const prev = state.status === 'ready' ? state.session?.user.id : undefined;
    publish({ status: 'ready', client, session });
    if (prev !== session?.user.id) connectStudyAccount(session ? client : null, session?.user.id ?? null);
  });
}).catch(() => publish({ status: 'unavailable' }));

export function useAccount() {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => state);
}
