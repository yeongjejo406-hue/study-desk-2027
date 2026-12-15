import type { SupabaseClient } from '@supabase/supabase-js';

export type AccountClient = SupabaseClient;

// 앱 전체(바탕화면·과제 보드)가 같은 로그인 세션을 쓰도록 클라이언트는 한 번만 만든다.
let shared: Promise<AccountClient | 'mail-pending' | null> | null = null;
export function openAccountClient(signal?: AbortSignal): Promise<AccountClient | 'mail-pending' | null> {
  void signal;
  shared ??= createShared().catch(e => { shared = null; throw e; });
  return shared;
}

async function createShared(): Promise<AccountClient | 'mail-pending' | null> {
  const response = await fetch('./account-config.json', { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error('계정 설정을 읽지 못했어요.');
  const { url, publishableKey, status } = await response.json();
  if (status === 'mail-pending') return 'mail-pending';
  if (!url && !publishableKey) return null;
  if (typeof url !== 'string' || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
    typeof publishableKey !== 'string' || !publishableKey.startsWith('sb_publishable_')) {
    throw new Error('계정 설정을 확인해 주세요.');
  }
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(url, publishableKey, { auth: { detectSessionInUrl: false, persistSession: true, autoRefreshToken: true } });
}
