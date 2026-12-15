// 두 기기의 공부 기록을 합친다. 지우는 일 없이 합치기만 하므로 어느 쪽 기록도 사라지지 않는다.
import type { Pack } from './pack';
import type { Progress } from './schedule';

export type Attempt = { qid: string; pack: string; correct: boolean; at: string };
export type Session = { subject: string; minutes: number; date: string; at?: string };
export type StudyData = { packs: Pack[]; progress: Record<string, Progress>; attempts: Attempt[]; sessions: Session[]; settings: { ibExam: string; updated?: string }; removedPacks?: Record<string, string> };

const newer = (a?: string, b?: string) => (a ?? '') >= (b ?? '');

/** 진도: 마지막 풀이일이 늦은 쪽, 같으면 푼 횟수가 많은 쪽. */
function pickProgress(a: Progress, b: Progress) {
  if (a.last !== b.last) return a.last > b.last ? a : b;
  return a.right + a.wrong >= b.right + b.wrong ? a : b;
}

export function mergeStudy(local: StudyData, remote: StudyData): StudyData {
  const removed = { ...(remote.removedPacks ?? {}) };
  for (const [id, at] of Object.entries(local.removedPacks ?? {})) if (!removed[id] || at > removed[id]) removed[id] = at;

  const packs = new Map<string, Pack>();
  for (const p of [...remote.packs, ...local.packs]) {
    const cur = packs.get(p.id);
    if (!cur || newer(p.updated, cur.updated)) packs.set(p.id, p);
  }
  // 삭제 기록보다 나중에 다시 가져온 팩만 남긴다.
  for (const [id, p] of packs) if (removed[id] && !newer(p.updated, removed[id])) packs.delete(id);

  const progress: Record<string, Progress> = { ...remote.progress };
  for (const [k, v] of Object.entries(local.progress)) progress[k] = progress[k] ? pickProgress(v, progress[k]) : v;

  const seenA = new Set<string>();
  const attempts = [...remote.attempts, ...local.attempts]
    .filter(a => { const k = `${a.pack}/${a.qid}@${a.at}`; if (seenA.has(k)) return false; seenA.add(k); return true; })
    .sort((a, b) => a.at.localeCompare(b.at)).slice(-5000);

  const seenS = new Set<string>();
  const sessions = [...remote.sessions, ...local.sessions]
    .filter(s => { const k = `${s.subject}|${s.minutes}|${s.date}|${s.at ?? ''}`; if (seenS.has(k)) return false; seenS.add(k); return true; })
    .sort((a, b) => (a.at ?? a.date).localeCompare(b.at ?? b.date));

  const settings = newer(local.settings.updated, remote.settings.updated) ? local.settings : remote.settings;
  return { packs: [...packs.values()], progress, attempts, sessions, settings, removedPacks: removed };
}
