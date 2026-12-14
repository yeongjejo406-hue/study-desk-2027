import { Atom, BookOpenText, ChartNoAxesColumnIncreasing, Dna, FlaskConical, Landmark, Languages, Layers3, ListChecks, Pi, Theater, UsersRound, type LucideIcon } from 'lucide-react';
import { HomeworkCard } from './Homework';
import { activeSubjects, isHomework, states, status, subjectTitle, type Task } from './model';
import { TaskCard } from './Parts';
import { useBoard } from './store';

const subjectMarks: Record<string, LucideIcon> = {
  langlit: BookOpenText, englishb: Languages, history: Landmark, economics: ChartNoAxesColumnIncreasing,
  biology: Dna, chem: FlaskConical, physics: Atom, math: Pi, theatre: Theater, core: Layers3, shared: UsersRound,
};
export type TaskView = 'subject' | 'status' | 'due';

export function TaskSort({ view, setView }: { view: TaskView; setView: (view: TaskView) => void }) {
  return <label className="sort-field"><span className="sr-only">작업 보기</span><select name="task-view" value={view} onChange={e => setView(e.target.value as TaskView)}><option value="subject">과목별</option><option value="due">마감순</option><option value="status">상태별</option></select></label>;
}

export function TaskGroups({ tasks, view = 'subject', prefix }: { tasks: Task[]; view?: TaskView; prefix: string }) {
  const { data, today } = useBoard();
  const bySubject = view === 'subject';
  const subjectTasks = new Map<string, Task[]>();
  if (bySubject) {
    for (const { id } of activeSubjects(data)) subjectTasks.set(id, []);
    for (const task of tasks) {
      const group = subjectTasks.get(task.subject);
      if (group) group.push(task);
      else subjectTasks.set(task.subject, [task]);
    }
  }
  const groups = bySubject ? [...subjectTasks].filter(([, list]) => list.length > 0).map(([id, list]) => ({ id, title: subjectTitle(data, id), tasks: list })) :
    view === 'status' ? Object.entries(states).map(([id, title]) => ({ id, title, tasks: tasks.filter(t => status(t) === id) })) :
      [{ id: 'due', title: '마감순', tasks: [...tasks].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')) }];
  return <div className="work-groups">{groups.filter(g => g.tasks.length).map(g => {
    const Icon = bySubject ? subjectMarks[g.id] ?? BookOpenText : ListChecks;
    const level = bySubject ? data.selected[g.id] : undefined;
    const groupId = `${prefix}-${g.id}`;
    return <section key={g.id} aria-labelledby={groupId} className={bySubject ? 'subject-folder' : 'sorted-group'} data-subject={bySubject ? g.id : undefined}>
      <header className="folder-head">
        {bySubject && <span className="subject-mark"><Icon size={22} aria-hidden="true"/></span>}
        <div className="folder-title"><h3 id={groupId}>{g.title}</h3><div className="folder-meta">{level && <span className="level">{level}</span>}<span>{g.tasks.length}개 카드</span></div></div>
      </header>
      <div className={bySubject ? 'subject-tasks' : 'sorted-tasks'}>{g.tasks.map(t => isHomework(t) ? <HomeworkCard key={t.id} task={t} heading="h4"/> : <TaskCard key={t.id} task={t} today={today} heading="h4"/>)}</div>
    </section>;
  })}</div>;
}
