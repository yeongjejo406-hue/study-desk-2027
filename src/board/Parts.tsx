import { ArrowUpRight, CalendarDays, ChevronLeft } from 'lucide-react';
import { Link } from 'react-router';
import { current, dayDiff, isCas, nextCheck, states, status, type Task } from './model';

export function Due({ date, today }: { date: string; today: string }) {
  if (!date) return <span className="muted">마감 미입력</span>;
  const d = dayDiff(today, date);
  const [, m, day] = date.split('-');
  return <span className={d < 0 ? 'overdue' : ''}>{d < 0 ? `마감 지남 ${-d}일` : d === 0 ? '오늘 마감' : `D-${d}`} <span className="muted">({Number(m)}/{Number(day)})</span></span>;
}
export function Badge({ task }: { task: Task }) { const s = status(task); return <span className={`badge badge-${s}`}>{states[s]}</span>; }
export function Back({ to, children }: { to: string; children: string }) { return <Link className="btn back" to={to}><ChevronLeft size={17} aria-hidden="true"/>{children}</Link>; }
export function TaskCard({ task, today, heading: Heading = 'h3' }: { task: Task; today: string; heading?: 'h3' | 'h4' }) {
  const stage = current(task);
  const completed = task.stages.filter(s => s.done).length;
  const log = [...task.logs].sort((a, b) => b.date.localeCompare(a.date))[0];
  const last = log?.text.split('\n')[0] ?? '';
  const age = log ? dayDiff(log.date, today) : 0;
  const next = stage && (stage.block?.action ?? nextCheck(stage)?.text ?? stage.title);
  return <article className="task-card">
    <div className="spread"><Badge task={task}/>{!isCas(task) && <span className="date-chip"><CalendarDays size={14} aria-hidden="true"/>{task.due ? <Due date={task.due} today={today}/> : <Link to={`/task/${task.id}#due`}>마감 입력</Link>}</span>}</div>
    <Heading className="task-title"><Link to={`/task/${task.id}`}>{task.title}<ArrowUpRight size={18} aria-hidden="true"/></Link></Heading>
    {isCas(task) ? <p className="muted">창의·활동·봉사 이수 안내</p> : <>
      <div className="task-progress">
        {task.stages.length > 0 && <div className="segments" aria-hidden="true">{task.stages.map(s => <span key={s.id} className={s.done ? 'filled' : s.id === stage?.id ? 'next' : ''}/>)}</div>}
        <p className="stage-label">{task.stages.length > 0 ? <><b>{completed}/{task.stages.length}단계</b><span>{stage ? stage.title : '모든 단계 완료'}</span></> : '추가된 단계가 없어요.'}</p>
        {next && next !== stage?.title && <p className="muted">다음 행동: {next}</p>}
      </div>
      <div className="last-log"><small>{log ? (age <= 0 ? '오늘 기록' : `${age}일 전 기록`) : '작업 기록'}</small><span>{last ? (last.length > 40 ? `${last.slice(0, 40)}…` : last) : '아직 없어요.'}</span></div>
    </>}
  </article>;
}
