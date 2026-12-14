// 간격 복습: 상자 5단계, 맞히면 한 단계 위로, 틀리면 1단계. 상자별 다음 복습까지 1·3·7·14·30일.
export type Box = 1 | 2 | 3 | 4 | 5;
export type Progress = { box: Box; due: string; wrong: number; right: number; last: string };
export const intervals: Record<Box, number> = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function review(p: Progress | undefined, correct: boolean, today: string): Progress {
  const prev = p ?? { box: 1 as Box, due: today, wrong: 0, right: 0, last: '' };
  const box = (correct ? Math.min(5, prev.box + 1) : 1) as Box;
  return { box, due: addDays(today, intervals[box]), wrong: prev.wrong + (correct ? 0 : 1), right: prev.right + (correct ? 1 : 0), last: today };
}
