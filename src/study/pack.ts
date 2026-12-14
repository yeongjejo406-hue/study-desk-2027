// 자료 팩(studypack v1): 한 과목의 단원·노트·문제 은행. Claude가 자료로 만들어 주고 앱은 가져와서 쓴다.
export const questionTypes = { mcq: '객관식', short: '단답', card: '카드', order: '순서', cloze: '빈칸', essay: '서술(자가채점)' } as const;
export type QuestionType = keyof typeof questionTypes;
export type Unit = { id: string; title: string };
export type Note = { id: string; unit: string; title: string; body: string };
export type Question = {
  id: string; unit: string; type: QuestionType; prompt: string;
  answer: string | string[]; choices?: string[]; explain?: string; source: string; archived?: boolean;
};
export type Pack = { format: 'studypack'; version: 1; id: string; subject: string; title: string; units: Unit[]; notes: Note[]; questions: Question[]; updated?: string };

const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export function parsePack(raw: unknown): { ok: true; pack: Pack } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: ['팩은 JSON 객체여야 해요.'] };
  if (raw.format !== 'studypack' || raw.version !== 1) errors.push('format은 "studypack", version은 1이어야 해요.');
  for (const k of ['id', 'subject', 'title'] as const) if (!isStr(raw[k])) errors.push(`${k}가 비어 있어요.`);
  for (const k of ['units', 'notes', 'questions'] as const) if (!Array.isArray(raw[k])) errors.push(`${k}는 배열이어야 해요.`);
  if (errors.length) return { ok: false, errors };

  const units = (raw.units as unknown[]).filter((u, i): u is Unit => isObj(u) && isStr(u.id) && isStr(u.title) || (errors.push(`units[${i}] 형식이 틀렸어요.`), false));
  const unitIds = new Set(units.map(u => u.id));
  const notes = (raw.notes as unknown[]).filter((n, i): n is Note => {
    if (!isObj(n) || !isStr(n.id) || !isStr(n.title) || typeof n.body !== 'string') { errors.push(`notes[${i}] 형식이 틀렸어요.`); return false; }
    if (!unitIds.has(n.unit as string)) { errors.push(`노트 ${n.id}: 없는 단원 ${String(n.unit)}`); return false; }
    return true;
  });
  const noteIds = new Set(notes.map(n => n.id));
  const seen = new Set<string>();
  const questions = (raw.questions as unknown[]).filter((q, i): q is Question => {
    if (!isObj(q) || !isStr(q.id) || !isStr(q.prompt) || !(q.type as string in questionTypes)) { errors.push(`questions[${i}] 형식이 틀렸어요.`); return false; }
    const id = q.id;
    if (seen.has(id)) { errors.push(`문제 ${id}: id가 중복돼요.`); return false; }
    seen.add(id);
    if (!unitIds.has(q.unit as string)) { errors.push(`문제 ${id}: 없는 단원 ${String(q.unit)}`); return false; }
    if (!noteIds.has(q.source as string)) { errors.push(`문제 ${id}: 근거 노트(source)가 없어요.`); return false; }
    const ans = q.answer;
    const okAnswer = isStr(ans) || (Array.isArray(ans) && ans.length > 0 && ans.every(isStr));
    if (!okAnswer) { errors.push(`문제 ${id}: 정답이 비어 있어요.`); return false; }
    if (q.type === 'mcq') {
      if (!Array.isArray(q.choices) || q.choices.length < 2 || !q.choices.every(isStr)) { errors.push(`문제 ${id}: 객관식 보기가 2개 이상 필요해요.`); return false; }
      const answers = Array.isArray(ans) ? ans : [ans];
      if (!answers.every(a => (q.choices as string[]).includes(a as string))) { errors.push(`문제 ${id}: 정답이 보기에 없어요.`); return false; }
    }
    if (q.type === 'order' && !(Array.isArray(ans) && ans.length >= 2)) { errors.push(`문제 ${id}: 순서 문제의 정답은 2개 이상의 배열이어야 해요.`); return false; }
    return true;
  });
  if (errors.length) return { ok: false, errors };
  return { ok: true, pack: { format: 'studypack', version: 1, id: raw.id as string, subject: raw.subject as string, title: raw.title as string, units, notes, questions, updated: new Date().toISOString() } };
}

/** 같은 팩을 다시 가져올 때: 새 내용으로 바꾸되 사라진 문제는 보관 처리해서 풀이 기록이 남게 한다. */
export function mergePack(existing: Pack | undefined, incoming: Pack): Pack {
  if (!existing) return incoming;
  const ids = new Set(incoming.questions.map(q => q.id));
  const gone = existing.questions.filter(q => !ids.has(q.id)).map(q => ({ ...q, archived: true }));
  return { ...incoming, questions: [...incoming.questions, ...gone] };
}
