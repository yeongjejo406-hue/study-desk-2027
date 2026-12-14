import type { Question } from './pack';
import type { Progress } from './schedule';

export type QuizMode = 'random' | 'due' | 'weak';
export const quizModes: Record<QuizMode, string> = { random: '랜덤', due: '복습할 것', weak: '약점' };

function shuffle<T>(items: T[], rng: () => number) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** random: 전체에서 무작위. due: 처음 보는 문제 + 복습일이 된 문제. weak: 틀린 적 있는 문제를 많이 틀린 순으로. */
export function pickQuiz(qs: Question[], prog: Record<string, Progress>, mode: QuizMode, n: number, today: string, rng: () => number = Math.random): Question[] {
  const live = qs.filter(q => !q.archived);
  if (mode === 'weak') {
    return live.filter(q => (prog[q.id]?.wrong ?? 0) > 0)
      .sort((a, b) => prog[b.id].wrong - prog[a.id].wrong || prog[a.id].box - prog[b.id].box)
      .slice(0, n);
  }
  const pool = mode === 'due' ? live.filter(q => !prog[q.id] || prog[q.id].due <= today) : live;
  return shuffle(pool, rng).slice(0, n);
}

export const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/gu, '');

/** 서술형·카드는 사용자가 직접 맞음/틀림을 고르므로 여기서는 객관식·단답·빈칸·순서만 채점한다. */
export function grade(q: Question, response: string | string[]): boolean {
  if (q.type === 'order') {
    const want = q.answer as string[];
    return Array.isArray(response) && response.length === want.length && response.every((r, i) => normalize(r) === normalize(want[i]));
  }
  const given = normalize(Array.isArray(response) ? response.join('') : response);
  const answers = Array.isArray(q.answer) ? q.answer : [q.answer];
  return given.length > 0 && answers.some(a => normalize(a) === given);
}
