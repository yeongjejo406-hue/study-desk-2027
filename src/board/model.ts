import { core, courses, shared, subjectName, type Kind, type Level } from './templates';

export type Session = { year: number; month: 'May' | 'November' };
export type DPYear = 1 | 2;
export const dpYearLabel = (year: DPYear) => `DP ${year}년차 (고${year + 1})`;
export type Grade = 1 | 2 | 3;
export type Program = 'general' | 'ib';
export type GeneralProfile = { grade: Grade; program: 'general' };
export type IBProfile = { grade: 2 | 3; program: 'ib' };
export type SchoolProfile = GeneralProfile | IBProfile;
export type GeneralSubject = { id: string; name: string; enabled: boolean };
export const courseFormats = { joint: '공동교육과정', small: '소인수' } as const;
export type CourseFormat = keyof typeof courseFormats;
export type AdditionalSubject = { id: string; name: string; formats: CourseFormat[] };
export type Project = { id: string; name: string };
export type ActiveSubject = { id: string; name: string; level: Level | null; formats?: CourseFormat[] };
export type Theme = 'light' | 'dark' | 'system';
export type Selection = Partial<Record<string, Level>>;
export const reasons = ['교사 피드백 대기', '장비·재료 대기', '팀원 일정 대기', '자료 부족', '기타'] as const;
export type LogOrigin = { logId: string; source: 'ai' | 'edited' | 'manual' };
export type Block = { reason: typeof reasons[number]; action: string; minutes?: number; fromLog?: LogOrigin };
export type CheckItem = { id: string; text: string; done: boolean; minutes?: number; fromLog?: LogOrigin };
export type Step = { id: string; title: string; minutes: number; done: boolean; original: boolean; note: string; checks: CheckItem[]; block: Block | null };
export type Log = { id: string; date: string; text: string; minutes: number | null };
export type Task = { id: string; subject: string; projectId?: string; level: Level | null; template: string | null; kind: Kind; title: string; stages: Step[]; logs: Log[]; created: string; completed: string | null; due: string; starred: boolean; paused: boolean; archived: boolean };
export type Board = { schemaVersion: 1; profile?: SchoolProfile; dpYear?: DPYear; generalSubjects?: GeneralSubject[]; additionalSubjects?: AdditionalSubject[]; projects?: Project[]; session: Session; selected: Selection; tasks: Task[]; theme: Theme; fontScale: 1 | 2 | 3; skipped: { date: string; ids: string[] }; removed: string[] };

export const isIB = (board: Board) => board.profile?.program !== 'general';
export const dpYearForGrade = (grade: IBProfile['grade']): DPYear => grade === 2 ? 1 : 2;
export const activeDPYear = (board: Board) => board.profile ? board.profile.program === 'ib' ? dpYearForGrade(board.profile.grade) : undefined : board.dpYear;
export function savedProfile(board: Board | null): SchoolProfile | undefined {
  if (board?.profile) return board.profile;
  if (board?.dpYear) return { grade: board.dpYear === 1 ? 2 : 3, program: 'ib' };
}
export function profileLabel(board: Board) {
  const year = activeDPYear(board);
  return year ? dpYearLabel(year) : board.profile ? `고${board.profile.grade} · 일반과정` : 'IB · 학년 미설정';
}
export const subjectTitle = (board: Board, id: string) => board.additionalSubjects?.find(s => s.id === id)?.name ?? board.generalSubjects?.find(s => s.id === id)?.name ?? subjectName(id);
export const taskGroup = (task: Task) => task.projectId ?? task.subject;
export const taskContext = (board: Board, task: Task) => task.projectId ? board.projects?.find(p => p.id === task.projectId)?.name ?? '프로젝트' : subjectTitle(board, task.subject);
export function activeSubjects(board: Board): ActiveSubject[] {
  const regular: ActiveSubject[] = isIB(board) ? courses.flatMap(({ id, name }) => {
    const level = board.selected[id];
    return level ? [{ id, name, level }] : [];
  }) : (board.generalSubjects ?? []).filter(s => s.enabled).map(({ id, name }) => ({ id, name, level: null }));
  return [...regular, ...(board.additionalSubjects ?? []).map(s => ({ ...s, level: null }))];
}
export const storageKey = 'dpboard:v1';
export const defaultSession: Session = { year: 2027, month: 'November' };
export const sessionLabel = (s: Session) => `${s.year}년 ${s.month === 'May' ? '5월' : '11월'}`;
export const uid = () => typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint32Array(4))].map(n => n.toString(16).padStart(8, '0')).join('');
export function localDay(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
export function addDays(date: string, days: number) { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }
export const dayDiff = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
export const current = (t: Task) => t.stages.find(s => !s.done);
export const nextCheck = (s: Step) => s.checks.find(c => !c.done && c.fromLog) ?? s.checks.find(c => !c.done);
export const isCas = (t: Task) => t.subject === 'core' && t.template === 'cas';
export const isHomework = (t: Task) => t.kind === 'custom' && !t.projectId;
export const isAssessment = (t: Task) => t.kind !== 'custom';
export const showsOnBoard = (b: Board, t: Task) => !t.archived && (!isAssessment(t) || (isIB(b) && activeDPYear(b) !== 1));
export const states = { 'new': '미시작', active: '진행 중', blocked: '막힘', done: '완료', paused: '보류', archived: '보관됨', info: '안내' } as const;
export function status(t: Task): keyof typeof states {
  if (t.archived) return 'archived';
  if (isCas(t)) return 'info';
  if (!current(t) && t.stages.length) return 'done';
  if (t.paused) return 'paused';
  if (current(t)?.block) return 'blocked';
  return t.logs.length || t.stages.some(s => s.done) ? 'active' : 'new';
}
export function newStep(title: string, original = false): Step { return { id: uid(), title, original, minutes: 30, done: false, note: '', checks: [], block: null }; }
export function newTask(subject: string, level: Level | null, title: string, kind: Kind = 'custom', template: string | null = null, steps: readonly string[] = [], created = localDay()): Task {
  return { id: template ? `${subject}:${level ?? '-'}:${template}` : uid(), subject, level, template, title, kind, stages: steps.map(s => newStep(s, true)), logs: [], created, completed: null, due: '', starred: false, paused: false, archived: false };
}
export const homeworkMinutes = 30;
export const homeworkStep = '과제 끝내기';
export const projectStep = '할 일 끝내기';
export function newHomework(subject: string, level: Level | null, title: string, due: string, minutes = homeworkMinutes, created = localDay()): Task {
  if (!due) throw new Error('마감일을 입력해 주세요.');
  const task = newTask(subject, level, title, 'custom', null, [], created);
  return { ...task, due, stages: [{ ...newStep(homeworkStep), minutes }] };
}
export function newProjectTask(projectId: string, title: string, due: string, minutes = homeworkMinutes, created = localDay()): Task {
  if (!due) throw new Error('마감일을 입력해 주세요.');
  const task = newTask('', null, title, 'custom', null, [], created);
  return { ...task, projectId, due, stages: [{ ...newStep(projectStep), minutes }] };
}
export const blankBoard = (): Board => ({ schemaVersion: 1, session: defaultSession, selected: {}, tasks: [], theme: 'light', fontScale: 2, skipped: { date: '', ids: [] }, removed: [] });
export function loadBoard(): { board: Board | null; error: string } {
  try { const raw = localStorage.getItem(storageKey); if (raw) { const data = JSON.parse(raw) as Board; if (data.schemaVersion !== 1 || !Array.isArray(data.tasks) || !data.selected || !data.session || !data.skipped) throw new Error(); return { board: data, error: '' }; } }
  catch { return { board: null, error: '이 브라우저에서 기존 작업판을 불러오지 못했어요.' }; }
  return { board: null, error: '' };
}
function archiveForCourseSelection(board: Board, shouldArchive: (t: Task) => boolean) {
  const independent = new Set((board.additionalSubjects ?? []).map(s => s.id));
  return board.tasks.map(t => {
    if (t.projectId || independent.has(t.subject)) return t;
    const archived = shouldArchive(t);
    return t.archived === archived ? t : { ...t, archived };
  });
}
export function register(board: Board, session: Session, selected: Selection): Board {
  const hasScience = courses.some(c => c.group === 4 && selected[c.id]);
  const make = (id: string, level: Level | null, t: { id: string; title: string; kind: Kind; steps: readonly string[] }) => newTask(id, level, t.title, t.kind, t.id, t.steps);
  const templates = [
    ...courses.flatMap(c => { const l = selected[c.id]; return l ? c.tasks(l).map(t => make(c.id, l, t)) : []; }),
    ...core.map(t => make('core', null, t)),
    ...(hasScience ? [make('shared', null, shared)] : []),
  ];
  const tasks = archiveForCourseSelection(board, t => t.subject === 'core' ? false : t.subject === 'shared' ? !hasScience : selected[t.subject] !== t.level);
  const seen = new Set([...tasks.map(t => t.id), ...board.removed]);
  return { ...board, session, selected, tasks: [...tasks, ...templates.filter(t => !seen.has(t.id))] };
}
export function registerIB(board: Board, profile: IBProfile, session: Session, selected: Selection): Board {
  return register({ ...board, profile, dpYear: dpYearForGrade(profile.grade) }, session, selected);
}
export function registerGeneral(board: Board, profile: GeneralProfile, generalSubjects: GeneralSubject[]): Board {
  const enabled = new Set(generalSubjects.filter(s => s.enabled).map(s => s.id));
  return { ...board, profile, generalSubjects, tasks: archiveForCourseSelection(board, t => !isHomework(t) || !enabled.has(t.subject)) };
}
export function demoBoard(today = localDay()): Board {
  const data = register(blankBoard(), defaultSession, { langlit: 'HL', englishb: 'SL', economics: 'SL', chem: 'SL', physics: 'HL', math: 'HL' });
  const project = { id: 'project-example', name: '예시: 과학탐구대회 준비' };
  const picked = [['physics', 'science-ia', 3, 60, 12, 9], ['math', 'math-ia', 1, 45, 18, 4], ['langlit', 'io', 3, 25, 5, 3], ['economics', 'commentary-1', 1, 25, 5, 3], ['core', 'exhibition', 1, 20, null, 20], ['shared', 'csp', 0, 30, 33, 15]] as const;
  const homework = [
    newHomework('math', 'HL', '연습문제 1~5번 풀기', addDays(today, 2), 25, today),
    newHomework('englishb', 'SL', '다음 수업 단어 복습하기', addDays(today, 1), 15, today),
  ];
  return { ...data, dpYear: 2, projects: [project], tasks: [...homework, newProjectTask(project.id, '실험 재료 목록 만들기', addDays(today, 3), 20, today), ...data.tasks.map<Task>(t => {
    const p = picked.find(([subject, template]) => subject === t.subject && template === t.template);
    if (!p) return t;
    const [, , complete, time, d, age] = p;
    return { ...t, starred: t.subject === 'physics', due: d == null ? '' : addDays(today, d), created: addDays(today, -24),
      stages: t.stages.map((stage, i) => ({ ...stage, done: i < complete, minutes: i === complete ? time : t.subject === 'physics' && i > complete ? 90 : 30, block: t.subject === 'shared' && i === 0 ? { reason: '팀원 일정 대기', action: '팀원에게 가능한 시간 묻기' } : null })),
      logs: [{ id: uid(), date: addDays(today, -age), minutes: 25, text: t.subject === 'physics' ? '예비 실험을 마치고 측정 간격을 정했어요. 다음 주 장비를 쓸 수 있는 시간이 아직 정해지지 않아 본실험을 못 하고 있어요.' : t.subject === 'shared' ? '팀원의 가능한 시간을 확인해야 해요.' : '다음 단계에 필요한 자료를 정리했어요.' }],
    };
  })] };
}

export function presetBoard(): Board {
  return registerIB(blankBoard(), { grade: 3, program: 'ib' }, defaultSession, { langlit: 'HL', math: 'HL', physics: 'HL', chem: 'SL', englishb: 'SL', history: 'SL' });
}
