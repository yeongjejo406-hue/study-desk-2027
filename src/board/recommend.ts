import { current, dayDiff, homeworkStep, isHomework, nextCheck, projectStep, showsOnBoard, status, taskGroup, type Board, type Task } from './model';
import { courses } from './templates';

export type Lane = 'now' | 'later' | 'blocked';
type Candidate = { task: Task; lane: Lane; action: string; minutes: number; score: number; why: string[]; age: number; due: number; fromLog: boolean };
const order = [...courses.map(c => c.id), 'core', 'shared'];
export function recommend(data: Board, minutes: number, today: string) {
  const lanes: Record<Lane, Candidate[]> = { now: [], later: [], blocked: [] };
  const skipped = data.skipped.date === today ? new Set(data.skipped.ids) : new Set<string>();
  for (const task of data.tasks) {
    if (!showsOnBoard(data, task) || !['new', 'active', 'blocked'].includes(status(task)) || skipped.has(task.id)) continue;
    const step = current(task);
    if (!step) continue;
    const last = task.logs.reduce((last, log) => last > log.date ? last : log.date, task.logs.length ? '' : task.created);
    const age = dayDiff(last, today);
    const due = task.due ? dayDiff(today, task.due) : Infinity;
    const deadline = !task.due ? 15 : due < 0 ? 100 : due <= 3 ? 80 : due <= 7 ? 60 : due <= 14 ? 40 : due <= 30 ? 20 : 10;
    const remaining = task.stages.reduce((sum, s) => s.done ? sum : sum + s.minutes, 0);
    const daily = remaining / Math.max(due, 1);
    const effort = daily >= 60 ? 20 : daily >= 30 ? 10 : 0;
    const idle = age >= 14 ? 15 : age >= 7 ? 8 : 0;
    const star = task.starred ? 15 : 0;
    const check = nextCheck(step);
    const actionMinutes = check?.minutes ?? step.minutes;
    const lane: Lane = step.block ? 'blocked' : actionMinutes > minutes ? 'later' : 'now';
    const reason = step.block ? `‘${step.block.reason}’ 때문에 멈춰 있어요.` : lane === 'later' ? `예상 ${actionMinutes}분이라 지금 시간으로는 부족해요.` : `${check?.fromLog ? '이 행동은' : '이 단계는'} 예상 ${actionMinutes}분으로, 선택한 시간 안에 들어요.`;
    const ranked = [
      { points: task.due ? deadline : 0, text: due < 0 ? `마감이 ${-due}일 지났어요.` : due === 0 ? '오늘이 마감이에요.' : `마감까지 ${due}일 남았어요.` },
      { points: effort, text: `마감까지 하루 약 ${Math.round(daily)}분이 필요해요.` },
      { points: idle, text: task.logs.length ? `마지막 기록이 ${age}일 전이에요.` : `카드를 만든 지 ${age}일 됐고 작업 기록이 없어요.` },
      { points: star, text: '중요 표시한 과제예요.' },
    ].filter(x => x.points > 0).sort((a, b) => b.points - a.points);
    const singleStep = task.projectId ? projectStep : isHomework(task) ? homeworkStep : null;
    const stepTitle = task.stages.length === 1 && step.title === singleStep ? task.title : step.title;
    lanes[lane].push({ task, lane, minutes: step.block ? step.block.minutes ?? 5 : actionMinutes, action: step.block?.action ?? (lane === 'now' || check?.fromLog ? check?.text ?? stepTitle : stepTitle), fromLog: !!(step.block ? step.block.fromLog : check?.fromLog), score: deadline + effort + idle + star, why: [reason, ...(ranked[0] ? [ranked[0].text] : [])], age, due });
  }
  for (const lane of Object.values(lanes)) lane.sort((a, b) => b.score - a.score || a.due - b.due || b.age - a.age || order.indexOf(taskGroup(a.task)) - order.indexOf(taskGroup(b.task)));
  const perGroup = new Map<string, number>();
  return { now: lanes.now.filter(({ task }) => { const id = taskGroup(task); const count = perGroup.get(id) ?? 0; perGroup.set(id, count + 1); return count < 2; }).slice(0, 3), later: lanes.later.slice(0, 2), blocked: lanes.blocked.slice(0, 2) };
}
