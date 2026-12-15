// 공부 데이터 저장소: 기기 안 IndexedDB(idb-keyval)에 두고, 로그인되어 있으면 계정(study_backups 표)과 합쳐서 동기화한다.
import { get, set } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import type { AccountClient } from '../account/client';
import { mergeStudy, type Attempt, type Session, type StudyData } from './merge';
import { mergePack, parsePack } from './pack';
import { review } from './schedule';

export type { Attempt, Session };
export type SyncStatus = 'off' | 'syncing' | 'synced' | 'offline' | 'error';
export type StudyState = StudyData & { ready: boolean; sync: SyncStatus; syncedAt: string };

const KEY = 'study:v1';
let state: StudyState = { ready: false, sync: 'off', syncedAt: '', packs: [], progress: {}, attempts: [], sessions: [], settings: { ibExam: '2027-10-25' }, removedPacks: {} };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const pkey = (pack: string, qid: string) => `${pack}/${qid}`;
const dataOf = (s: StudyState): StudyData => ({ packs: s.packs, progress: s.progress, attempts: s.attempts, sessions: s.sessions, settings: s.settings, removedPacks: s.removedPacks });

let saveTimer: number | undefined;
function commit(next: Partial<StudyState>, local = true) {
  state = { ...state, ...next };
  emit();
  if (!local) return;
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => { void set(KEY, dataOf(state)).catch(() => { /* 다음 변경 때 다시 저장 */ }); }, 200);
  schedulePush();
}
const setSync = (sync: SyncStatus, syncedAt = state.syncedAt) => { state = { ...state, sync, syncedAt }; emit(); };

const loaded = get(KEY).then(saved => { state = { ...state, ...(saved ?? {}), ready: true }; emit(); })
  .catch(() => { state = { ...state, ready: true }; emit(); });

export function useStudy() {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => state);
}

// ---- 계정 동기화 --------------------------------------------------------------
let account: { client: AccountClient; owner: string } | null = null;
let pushTimer: number | undefined;
let busy = false;
let again = false;

function schedulePush() {
  if (!account) return;
  clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => void syncNow(), 1500);
}

/** 계정 기록을 받아 이 기기 기록과 합치고, 합친 결과를 다시 올린다. */
export async function syncNow() {
  if (!account) return;
  if (busy) { again = true; return; }
  if (!navigator.onLine) { setSync('offline'); return; }
  busy = true;
  const { client, owner } = account;
  setSync('syncing');
  try {
    await loaded;
    const { data, error } = await client.from('study_backups').select('data').eq('owner_id', owner).maybeSingle();
    if (error) throw error;
    const remote = data?.data as StudyData | undefined;
    const merged = remote && Array.isArray(remote.packs) ? mergeStudy(dataOf(state), { ...remote, removedPacks: remote.removedPacks ?? {} }) : dataOf(state);
    commit(merged, false);
    void set(KEY, merged).catch(() => {});
    const { error: upErr } = await client.from('study_backups').upsert({ owner_id: owner, data: merged, updated_at: new Date().toISOString() });
    if (upErr) throw upErr;
    setSync('synced', new Date().toISOString());
  } catch {
    setSync(navigator.onLine ? 'error' : 'offline');
  } finally {
    busy = false;
    if (again) { again = false; schedulePush(); }
  }
}

export function connectStudyAccount(client: AccountClient | null, owner: string | null) {
  account = client && owner ? { client, owner } : null;
  if (!account) { setSync('off'); return; }
  void syncNow();
}

window.addEventListener('online', () => void syncNow());
document.addEventListener('visibilitychange', () => { if (!document.hidden) void syncNow(); });

// ---- 화면에서 쓰는 동작 --------------------------------------------------------
export const study = {
  importPack(raw: unknown): { ok: true; title: string; count: number } | { ok: false; errors: string[] } {
    const r = parsePack(raw);
    if (!r.ok) return r;
    const old = state.packs.find(p => p.id === r.pack.id);
    const merged = mergePack(old, r.pack);
    commit({ packs: [...state.packs.filter(p => p.id !== merged.id), merged] });
    return { ok: true, title: merged.title, count: merged.questions.filter(q => !q.archived).length };
  },
  removePack(id: string) { commit({ packs: state.packs.filter(p => p.id !== id), removedPacks: { ...state.removedPacks, [id]: new Date().toISOString() } }); },
  record(pack: string, qid: string, correct: boolean) {
    const k = pkey(pack, qid);
    commit({
      progress: { ...state.progress, [k]: review(state.progress[k], correct, today()) },
      attempts: [...state.attempts.slice(-4999), { qid, pack, correct, at: new Date().toISOString() }],
    });
  },
  addSession(subject: string, minutes: number) {
    if (minutes < 1) return;
    commit({ sessions: [...state.sessions, { subject, minutes: Math.round(minutes), date: today(), at: new Date().toISOString() }] });
  },
  setIbExam(date: string) { commit({ settings: { ...state.settings, ibExam: date, updated: new Date().toISOString() } }); },
  exportAll() {
    return JSON.stringify({ format: 'studydesk-backup', version: 1, exported: new Date().toISOString(), data: dataOf(state) });
  },
  importAll(text: string): string | null {
    try {
      const j = JSON.parse(text);
      if (j?.format !== 'studydesk-backup' || !j.data || !Array.isArray(j.data.packs)) return '백업 파일 형식이 아니에요.';
      const incoming: StudyData = { packs: j.data.packs, progress: j.data.progress ?? {}, attempts: j.data.attempts ?? [], sessions: j.data.sessions ?? [], settings: { ...state.settings, ...(j.data.settings ?? {}) }, removedPacks: j.data.removedPacks ?? {} };
      commit(mergeStudy(dataOf(state), incoming));
      return null;
    } catch { return 'JSON을 읽지 못했어요.'; }
  },
  today,
};
