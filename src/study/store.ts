// 공부 데이터 저장소: 기기 안 IndexedDB(idb-keyval)에 둔다. 화면은 useStudy()로 구독한다.
import { get, set } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import { mergePack, parsePack, type Pack } from './pack';
import { review, type Progress } from './schedule';

export type Attempt = { qid: string; pack: string; correct: boolean; at: string };
export type Session = { subject: string; minutes: number; date: string };
export type StudyState = { ready: boolean; packs: Pack[]; progress: Record<string, Progress>; attempts: Attempt[]; sessions: Session[]; settings: { ibExam: string } };

const KEY = 'study:v1';
let state: StudyState = { ready: false, packs: [], progress: {}, attempts: [], sessions: [], settings: { ibExam: '2027-10-25' } };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const pkey = (pack: string, qid: string) => `${pack}/${qid}`;

let saveTimer: number | undefined;
function commit(next: Partial<StudyState>) {
  state = { ...state, ...next };
  emit();
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    const { ready: _ready, ...data } = state;
    void set(KEY, data).catch(() => { /* 저장 실패는 다음 변경 때 다시 시도된다 */ });
  }, 200);
}

void get(KEY).then(saved => {
  state = { ...state, ...(saved ?? {}), ready: true };
  emit();
}).catch(() => { state = { ...state, ready: true }; emit(); });

export function useStudy() {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => state);
}

export const study = {
  importPack(raw: unknown): { ok: true; title: string; count: number } | { ok: false; errors: string[] } {
    const r = parsePack(raw);
    if (!r.ok) return r;
    const old = state.packs.find(p => p.id === r.pack.id);
    const merged = mergePack(old, r.pack);
    commit({ packs: [...state.packs.filter(p => p.id !== merged.id), merged] });
    return { ok: true, title: merged.title, count: merged.questions.filter(q => !q.archived).length };
  },
  removePack(id: string) { commit({ packs: state.packs.filter(p => p.id !== id) }); },
  record(pack: string, qid: string, correct: boolean) {
    const k = pkey(pack, qid);
    commit({
      progress: { ...state.progress, [k]: review(state.progress[k], correct, today()) },
      attempts: [...state.attempts.slice(-4999), { qid, pack, correct, at: new Date().toISOString() }],
    });
  },
  addSession(subject: string, minutes: number) {
    if (minutes < 1) return;
    commit({ sessions: [...state.sessions, { subject, minutes: Math.round(minutes), date: today() }] });
  },
  setIbExam(date: string) { commit({ settings: { ...state.settings, ibExam: date } }); },
  exportAll() {
    const { ready: _ready, ...data } = state;
    return JSON.stringify({ format: 'studydesk-backup', version: 1, exported: new Date().toISOString(), data });
  },
  importAll(text: string): string | null {
    try {
      const j = JSON.parse(text);
      if (j?.format !== 'studydesk-backup' || !j.data || !Array.isArray(j.data.packs)) return '백업 파일 형식이 아니에요.';
      commit({ packs: j.data.packs, progress: j.data.progress ?? {}, attempts: j.data.attempts ?? [], sessions: j.data.sessions ?? [], settings: { ...state.settings, ...(j.data.settings ?? {}) } });
      return null;
    } catch { return 'JSON을 읽지 못했어요.'; }
  },
  today,
};
