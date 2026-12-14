import { ArrowUpRight, BookOpenText, FolderKanban, Plus, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Due, TaskCard } from './Parts';
import { RequiredDueDate } from './RequiredDueDate';
import { useBoard } from './store';
import { activeSubjects, courseFormats, homeworkMinutes, newHomework, newProjectTask, type ActiveSubject, type Task } from './model';

type TaskInput = { title: string; due: string; minutes: number; picked: string };
const homeworkCopy = { Icon: BookOpenText, title: '숙제 바로 담기', label: '과제', placeholder: '예: 연습문제 1~5번 풀기' };
const projectCopy = { Icon: FolderKanban, title: '프로젝트 할 일 담기', label: '할 일', placeholder: '예: 실험에 필요한 재료 정리하기' };

export function QuickHomework({ subject }: { subject?: string }) {
  const { data, today } = useBoard();
  const options = activeSubjects(data);
  return <QuickTask copy={homeworkCopy} description={subject ? '제목과 마감일을 적어 추가해요.' : '과목, 제목, 마감일을 적어 추가해요.'}
    availability={options.length > 0} options={subject ? undefined : options} create={({ picked, title, due, minutes }) => {
      const course = options.find(c => c.id === (subject ?? picked));
      return course ? newHomework(course.id, course.level, title, due, minutes, today) : undefined;
    }}/>;
}

export function QuickProjectTask({ projectId }: { projectId: string }) {
  const { today } = useBoard();
  return <QuickTask copy={projectCopy} description="제목과 마감일을 적어 추가해요." availability
    create={({ title, due, minutes }) => newProjectTask(projectId, title, due, minutes, today)}/>;
}

function QuickTask({ copy: { Icon, title: heading, label, placeholder }, description, availability, create, options }: {
  copy: { Icon: LucideIcon; title: string; label: string; placeholder: string }; description: string; availability: boolean;
  create: (input: TaskInput) => Task | undefined; options?: ActiveSubject[];
}) {
  const { update } = useBoard();
  const [open, setOpen] = useState(false);
  const [lastSubject, setLastSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const formId = useId();
  const titleInput = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (open) titleInput.current?.focus(); }, [open]);

  function setForm(shown: boolean) {
    setMessage(''); setError(''); setOpen(shown);
    if (!shown) opener.current?.focus({ preventScroll: true });
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const title = String(fields.get('title') ?? '').trim();
    if (!title) { setError('제목을 적어 주세요.'); titleInput.current?.focus(); return; }
    const picked = String(fields.get('subject') ?? '');
    const due = String(fields.get('due') ?? '');
    if (!due) return;
    const minutes = Number(fields.get('minutes')) || homeworkMinutes;
    const task = create({ picked, title, due, minutes });
    if (!task) return;
    update(board => ({ ...board, tasks: [task, ...board.tasks] }));
    setLastSubject(picked); setForm(false); setMessage(`‘${title}’을 추가했어요.`);
  }

  return <section className="panel quick-homework" aria-labelledby={`${formId}-title`}>
    <div className="quick-head">
      <span className="quick-mark"><Icon size={21} aria-hidden="true"/></span>
      <div><h2 id={`${formId}-title`}>{heading}</h2><p className="muted">{description}</p></div>
      {availability && <button ref={opener} type="button" className={open ? 'btn soft' : 'btn primary'} aria-expanded={open} aria-controls={formId} onClick={() => setForm(!open)}>{!open && <Plus size={18} aria-hidden="true"/>}{open ? '입력 닫기' : `${label} 추가`}</button>}
    </div>
    <div id={formId} hidden={!open}>{open && <form className="quick-form" autoComplete="off" onSubmit={submit}>
      <div className="quick-fields">
        {options && <label><span>과목 <span aria-hidden="true">*</span></span><select name="subject" required defaultValue={options.some(c => c.id === lastSubject) ? lastSubject : ''}><option value="" disabled>과목 선택</option>{options.map(c => <option key={c.id} value={c.id}>{c.name}{c.formats && ` · ${c.formats.map(f => courseFormats[f]).join('·')}`}</option>)}</select></label>}
        <label><span>{label} 제목 <span aria-hidden="true">*</span></span><input ref={titleInput} name="title" maxLength={100} required placeholder={placeholder} aria-invalid={!!error} aria-describedby={error ? `${formId}-error` : undefined} onChange={() => setError('')}/></label>
      </div>
      {error && <p className="review-error" id={`${formId}-error`} role="alert">{error}</p>}
      <div className="form-row quick-schedule"><RequiredDueDate/><label>예상 시간(분, 선택)<input name="minutes" type="number" min={1} max={1440} step={1} placeholder={`기본 ${homeworkMinutes}분`}/></label></div>
      <button type="submit" className="btn primary">{label} 저장</button>
    </form>}</div>
    <p role="status" className={message ? 'log-feedback' : 'sr-only'}>{message}</p>
  </section>;
}

export function HomeworkCard({ task, heading: Heading = 'h3' }: { task: Task; heading?: 'h3' | 'h4' }) {
  const { today, updateTask } = useBoard();
  if (task.archived || task.stages.length !== 1) return <TaskCard task={task} today={today} heading={Heading}/>;
  const [step] = task.stages;
  return <article className="task-card homework-card" data-done={step.done || undefined}>
    <label className="homework-tick tick"><input name="homework-done" type="checkbox" checked={step.done} onChange={e => {
      const done = e.target.checked;
      updateTask(task.id, t => t.archived || t.stages.length !== 1 || t.stages[0].id !== step.id ? t : { ...t, stages: [{ ...t.stages[0], done }] });
    }}/><span className="sr-only">{task.title} 완료</span></label>
    <div className="homework-main"><Heading className="task-title"><Link to={`/task/${task.id}`}>{task.title}<ArrowUpRight size={16} aria-hidden="true"/></Link></Heading>
      <div className="homework-meta"><span>{step.minutes}분</span>{step.done ? <span className="homework-done-label">완료</span> : <>{task.due ? <Due date={task.due} today={today}/> : <Link className="text-link" to={`/task/${task.id}#due`}>마감일 입력</Link>}{step.block && <span className="badge badge-blocked">막힘</span>}{task.paused && <span className="badge badge-paused">보류</span>}</>}</div>
    </div>
  </article>;
}
