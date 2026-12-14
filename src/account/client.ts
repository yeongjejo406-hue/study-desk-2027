import type { SupabaseClient } from '@supabase/supabase-js';

export type AccountClient = SupabaseClient;

export async function openAccountClient(signal: AbortSignal): Promise<AccountClient | 'mail-pending' | null> {
  const response = await fetch('./account-config.json', { cache: 'no-store', signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]) });
  if (!response.ok) throw new Error('계정 설정을 읽지 못했어요.');
  const { url, publishableKey, status } = await response.json();
  if (status === 'mail-pending') return 'mail-pending';
  if (!url && !publishableKey) return null;
  if (typeof url !== 'string' || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
    typeof publishableKey !== 'string' || !publishableKey.startsWith('sb_publishable_')) {
    throw new Error('계정 설정을 확인해 주세요.');
  }
  const { createClient } = await import('@supabase/supabase-js');
  return signal.aborted ? null : createClient(url, publishableKey, { auth: { detectSessionInUrl: false } });
}
