export type LogContext = { text: string; task: string; stage: string };
export type ActionIdea = { title: string; minutes: number; resolvesBlock: boolean; excerpt: string };
export type LogReview = { done: string[]; blocked: string | null; actions: ActionIdea[] };

export const logReviewError = 'AI가 기록을 정리하지 못했어요. 원문은 그대로 있어요. 다시 시도하거나 다음 행동을 직접 입력해 주세요.';

export const record = (v: unknown): Record<string, unknown> | null => typeof v === 'object' && v !== null && !Array.isArray(v) ? v as Record<string, unknown> : null;
export const bounded = (v: unknown, limit: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= limit;

export function validateLogReview(value: unknown, text: string): LogReview | null {
  const result = record(value);
  if (!result) return null;
  const excerpt = (v: unknown): v is string => bounded(v, 180) && text.includes(v);
  const { done, blocked, actions } = result;
  if (!Array.isArray(done) || done.length > 3 || !done.every(excerpt) || (blocked !== null && !excerpt(blocked)) || !Array.isArray(actions) || actions.length > 3) return null;
  const checked: LogReview['actions'] = [];
  for (const item of actions) {
    const idea = record(item);
    if (!idea) return null;
    const { title, minutes, resolvesBlock, excerpt: quote } = idea;
    if (!bounded(title, 40) || /[\r\n<>`*]|^\s*[-#]/.test(title) || typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 1 || minutes > 60 || typeof resolvesBlock !== 'boolean' || (resolvesBlock && !blocked) || !excerpt(quote)) return null;
    checked.push({ title: title.trim(), minutes, resolvesBlock, excerpt: quote });
  }
  return { done: [...new Set(done)], blocked, actions: checked.filter((idea, i) => checked.findIndex(other => other.title === idea.title) === i) };
}
