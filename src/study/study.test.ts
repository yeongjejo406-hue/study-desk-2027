import { describe, expect, it } from 'vitest';
import { mergePack, parsePack, type Pack } from './pack';
import { review } from './schedule';
import { grade, pickQuiz } from './quiz';

const base = {
  format: 'studypack', version: 1, id: 'phys-a1', subject: 'physics', title: '예시',
  units: [{ id: 'a1', title: 'A.1' }, { id: 'a2', title: 'A.2' }],
  notes: [{ id: 'n1', unit: 'a1', title: '속도', body: '$v = \\frac{dx}{dt}$' }],
  questions: [
    { id: 'q1', unit: 'a1', type: 'short', prompt: '변위의 시간 미분은?', answer: ['속도', 'velocity'], source: 'n1' },
    { id: 'q2', unit: 'a1', type: 'mcq', prompt: '단위?', answer: 'm/s', choices: ['m/s', 'm'], source: 'n1' },
  ],
};

describe('parsePack', () => {
  it('accepts a valid pack', () => {
    const r = parsePack(base);
    expect(r.ok).toBe(true);
  });
  it('rejects a question without a source note', () => {
    const r = parsePack({ ...base, questions: [{ ...base.questions[0], source: 'nope' }] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(' ')).toContain('q1');
  });
  it('lists errors instead of throwing on garbage', () => {
    for (const bad of [null, 42, 'x', {}, { ...base, questions: 'x' }, { ...base, format: 'other' }]) {
      const r = parsePack(bad);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.length).toBeGreaterThan(0);
    }
  });
  it('rejects mcq whose answer is not among choices', () => {
    const r = parsePack({ ...base, questions: [{ ...base.questions[1], answer: 'kg' }] });
    expect(r.ok).toBe(false);
  });
});

describe('mergePack', () => {
  it('keeps ids and archives removed questions', () => {
    const old = (parsePack(base) as { pack: Pack }).pack;
    const next = (parsePack({ ...base, questions: [base.questions[1]] }) as { pack: Pack }).pack;
    const merged = mergePack(old, next);
    expect(merged.questions.find(q => q.id === 'q1')?.archived).toBe(true);
    expect(merged.questions.find(q => q.id === 'q2')?.archived).toBeFalsy();
  });
});

describe('review', () => {
  it('moves up a box and schedules by interval', () => {
    const p1 = review(undefined, true, '2026-12-15');
    expect(p1.box).toBe(2);
    expect(p1.due).toBe('2026-12-18');
    const p2 = review(p1, false, '2026-12-18');
    expect(p2.box).toBe(1);
    expect(p2.due).toBe('2026-12-19');
    expect(p2.wrong).toBe(1);
    const top = review({ box: 5, due: '2026-12-15', wrong: 0, right: 9, last: '' }, true, '2026-12-15');
    expect(top.box).toBe(5);
    expect(top.due).toBe('2027-01-14');
  });
});

describe('pickQuiz', () => {
  const qs = (parsePack(base) as { pack: Pack }).pack.questions;
  it('returns nothing for an empty pool', () => {
    expect(pickQuiz([], {}, 'random', 10, '2026-12-15')).toEqual([]);
  });
  it('due mode keeps unseen and due questions only', () => {
    const prog = { q1: { box: 2 as const, due: '2026-12-20', wrong: 0, right: 1, last: '' } };
    expect(pickQuiz(qs, prog, 'due', 10, '2026-12-15').map(q => q.id)).toEqual(['q2']);
  });
  it('weak mode orders by wrong count and skips never-wrong', () => {
    const prog = { q1: { box: 1 as const, due: '', wrong: 1, right: 0, last: '' }, q2: { box: 1 as const, due: '', wrong: 3, right: 0, last: '' } };
    expect(pickQuiz(qs, prog, 'weak', 10, '2026-12-15').map(q => q.id)).toEqual(['q2', 'q1']);
  });
  it('limits count and skips archived', () => {
    const arch = qs.map(q => q.id === 'q1' ? { ...q, archived: true } : q);
    expect(pickQuiz(arch, {}, 'random', 10, '2026-12-15').map(q => q.id)).toEqual(['q2']);
    expect(pickQuiz(qs, {}, 'random', 1, '2026-12-15')).toHaveLength(1);
  });
});

describe('grade', () => {
  const qs = (parsePack(base) as { pack: Pack }).pack.questions;
  it('ignores case and spaces and accepts any listed answer', () => {
    expect(grade(qs[0], ' Velocity ')).toBe(true);
    expect(grade(qs[0], '속 도')).toBe(true);
    expect(grade(qs[0], '가속도')).toBe(false);
  });
  it('compares order questions element-wise', () => {
    const q = { id: 'o', unit: 'a1', type: 'order' as const, prompt: '', answer: ['a', 'b'], source: 'n1' };
    expect(grade(q, ['a', 'b'])).toBe(true);
    expect(grade(q, ['b', 'a'])).toBe(false);
  });
});
