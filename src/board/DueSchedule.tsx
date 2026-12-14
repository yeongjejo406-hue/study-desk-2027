import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, List } from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { addDays, taskContext, type Task } from './model';
import { Due } from './Parts';
import { useBoard } from './store';

const monthLabel = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', timeZone: 'UTC' });
const dayLabel = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long', timeZone: 'UTC' });
const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
const arrows: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const dateAt = (day: string) => new Date(`${day}T00:00:00Z`);
const firstOfMonth = (day: string) => `${day.slice(0, 7)}-01`;

export function DueSchedule({ tasks, week }: { tasks: Task[]; week: Task[] }) {
  const { data, today } = useBoard();
  const [expanded, setExpanded] = useState(false);
  const heading = useId();
  const calendar = useId();

  return <section className="due-strip deadline-schedule" aria-labelledby={heading}>
    <div className="deadline-overview">
      <div><h2 id={heading}>가까운 마감</h2><p className="muted">{expanded ? '마감일이 있는 미완료 항목' : '오늘부터 7일 이내'}</p></div>
      {!expanded && (week.length ? <div className="due-list">{week.map(t => <Link key={t.id} to={`/task/${t.id}`}>
        <strong><Due date={t.due} today={today}/></strong><span>{taskContext(data, t)} · {t.title}</span>
      </Link>)}</div> : <p className="muted deadline-empty">곧 마감되는 일이 없어요.</p>)}
      <button type="button" className="btn soft deadline-toggle" aria-expanded={expanded} aria-controls={calendar} onClick={() => setExpanded(open => !open)}>
        {expanded ? <List size={17} aria-hidden="true"/> : <CalendarDays size={17} aria-hidden="true"/>}{expanded ? '7일 목록 보기' : '마감 달력 보기'}
      </button>
    </div>
    <div id={calendar} hidden={!expanded}>{expanded && <DeadlineCalendar tasks={tasks}/>}</div>
  </section>;
}

function DeadlineCalendar({ tasks }: { tasks: Task[] }) {
  const { data, today } = useBoard();
  const [selected, select] = useState(today);
  const days = useRef<HTMLDivElement>(null);
  const monthHeading = useId();
  const month = dateAt(firstOfMonth(selected));
  const offset = month.getUTCDay();
  const nextMonth = new Date(month);
  nextMonth.setUTCMonth(month.getUTCMonth() + 1);
  const count = addDays(nextMonth.toISOString().slice(0, 10), -1).slice(-2);
  const byDay = new Map<string, Task[]>();
  for (const task of tasks) {
    if (!task.due.startsWith(selected.slice(0, 7))) continue;
    const list = byDay.get(task.due);
    if (list) list.push(task); else byDay.set(task.due, [task]);
  }
  const picked = byDay.get(selected) ?? [];

  function moveMonth(delta: number) {
    const moved = new Date(month);
    moved.setUTCMonth(moved.getUTCMonth() + delta);
    const first = moved.toISOString().slice(0, 10);
    select(first === firstOfMonth(today) ? today : first);
  }

  function moveDay(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.target instanceof HTMLButtonElement) || !event.target.dataset.day || !Object.hasOwn(arrows, event.key)) return;
    event.preventDefault();
    const next = addDays(event.target.dataset.day, arrows[event.key]);
    select(next);
    requestAnimationFrame(() => days.current?.querySelector<HTMLButtonElement>(`[data-day="${next}"]`)?.focus());
  }

  return <div className="deadline-calendar">
    <div className="calendar-board">
      <div className="calendar-toolbar"><h3 id={monthHeading} aria-live="polite">{monthLabel.format(month)}</h3><div>
        <button type="button" className="btn soft" onClick={() => select(today)}>오늘</button>
        <button type="button" className="btn icon" aria-label="이전 달" onClick={() => moveMonth(-1)}><ChevronLeft size={19} aria-hidden="true"/></button>
        <button type="button" className="btn icon" aria-label="다음 달" onClick={() => moveMonth(1)}><ChevronRight size={19} aria-hidden="true"/></button>
      </div></div>
      <div className="calendar-days" ref={days} role="group" aria-labelledby={monthHeading} onKeyDown={moveDay}>
        {weekdays.map(day => <span key={day} className="calendar-weekday" aria-hidden="true">{day}</span>)}
        {Array.from({ length: offset }, (_, i) => <span key={`blank-${i}`} className="calendar-blank" aria-hidden="true"/>)}
        {Array.from({ length: Number(count) }, (_, i) => {
          const iso = `${selected.slice(0, 7)}-${String(i + 1).padStart(2, '0')}`;
          const entries = byDay.get(iso) ?? [];
          const overdue = iso < today && entries.length > 0;
          return <button type="button" className="calendar-day" key={iso} data-day={iso} data-due={entries.length > 0 || undefined}
            data-overdue={overdue || undefined} tabIndex={iso === selected ? 0 : -1} aria-pressed={iso === selected}
            aria-current={iso === today ? 'date' : undefined} aria-label={`${dayLabel.format(dateAt(iso))}, 마감 ${entries.length}개${overdue ? ', 기한 지남' : ''}`}
            onClick={() => select(iso)}>
            <span className="calendar-day-top" aria-hidden="true"><span className="calendar-number">{i + 1}</span>{entries.length > 0 && <span className="calendar-count">{overdue && '!'}{entries.length > 99 ? '99+' : entries.length}</span>}</span>
            {entries.length > 0 && <span className="calendar-preview" aria-hidden="true">{entries[0].title}</span>}
          </button>;
        })}
      </div>
    </div>
    <div className="calendar-agenda">
      <div aria-live="polite" aria-atomic="true"><p className="muted">선택한 날짜</p><h3>{dayLabel.format(dateAt(selected))}</h3><p className="muted">{picked.length ? `마감 ${picked.length}개${selected < today ? ' · 기한 지남' : ''}` : '이날 마감되는 일이 없어요.'}</p></div>
      {picked.length > 0 && <ul>{picked.map(task => <li key={task.id}><Link to={`/task/${task.id}`}>
        <span><small>{taskContext(data, task)}</small><strong>{task.title}</strong></span><ArrowUpRight size={16} aria-hidden="true"/>
      </Link></li>)}</ul>}
    </div>
  </div>;
}
