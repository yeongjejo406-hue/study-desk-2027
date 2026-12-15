import { describe, expect, it } from 'vitest';
import { mergeStudy, type StudyData } from './merge';

const empty = (): StudyData => ({ packs: [], progress: {}, attempts: [], sessions: [], settings: { ibExam: '2027-10-25' } });
const pack = (id: string, updated: string) => ({ format: 'studypack' as const, version: 1 as const, id, subject: 'physics', title: id, units: [], notes: [], questions: [], updated });

describe('mergeStudy', () => {
  it('keeps records from both devices without duplicates', () => {
    const a = { ...empty(), attempts: [{ qid: 'q1', pack: 'p', correct: true, at: '2026-12-15T01:00:00Z' }], sessions: [{ subject: 'math', minutes: 30, date: '2026-12-15', at: 't1' }] };
    const b = { ...empty(), attempts: [{ qid: 'q1', pack: 'p', correct: true, at: '2026-12-15T01:00:00Z' }, { qid: 'q2', pack: 'p', correct: false, at: '2026-12-15T02:00:00Z' }], sessions: [{ subject: 'math', minutes: 20, date: '2026-12-15', at: 't2' }] };
    const m = mergeStudy(a, b);
    expect(m.attempts).toHaveLength(2);
    expect(m.sessions).toHaveLength(2);
  });
  it('takes the more recent progress per question', () => {
    const a = { ...empty(), progress: { 'p/q1': { box: 3 as const, due: 'x', wrong: 0, right: 2, last: '2026-12-15' } } };
    const b = { ...empty(), progress: { 'p/q1': { box: 1 as const, due: 'y', wrong: 1, right: 1, last: '2026-12-14' }, 'p/q2': { box: 2 as const, due: 'z', wrong: 0, right: 1, last: '2026-12-10' } } };
    const m = mergeStudy(a, b);
    expect(m.progress['p/q1'].box).toBe(3);
    expect(m.progress['p/q2'].box).toBe(2);
  });
  it('keeps the newer pack and honors deletions made after import', () => {
    const a = { ...empty(), packs: [pack('x', '2026-12-15T02:00:00Z'), pack('y', '2026-12-01T00:00:00Z')] };
    const b = { ...empty(), packs: [pack('x', '2026-12-15T01:00:00Z')], removedPacks: { y: '2026-12-10T00:00:00Z' } };
    const m = mergeStudy(a, b);
    expect(m.packs.map(p => p.id)).toEqual(['x']);
    expect(m.packs[0].updated).toBe('2026-12-15T02:00:00Z');
  });
});
