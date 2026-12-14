import { ArrowRight, FolderKanban, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { courseSearchKey, tidyName } from '../board/curriculum';
import { HomeworkCard, QuickProjectTask } from '../board/Homework';
import { Back } from '../board/Parts';
import { status, uid, type Task } from '../board/model';
import { useBoard } from '../board/store';

export function Projects() {
  const { data, update } = useBoard();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const projects = data.projects ?? [];
  const counts = new Map<string, { total: number; done: number }>();
  for (const task of data.tasks) {
    if (!task.projectId || task.archived) continue;
    const count = counts.get(task.projectId) ?? { total: 0, done: 0 };
    count.total++;
    if (status(task) === 'done') count.done++;
    counts.set(task.projectId, count);
  }

  function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = tidyName(String(new FormData(e.currentTarget).get('project-name') ?? ''));
    if (!name) { setError('프로젝트 이름을 적어 주세요.'); return; }
    if (projects.some(p => courseSearchKey(p.name) === courseSearchKey(name))) { setError('같은 이름의 프로젝트가 이미 있어요.'); return; }
    const project = { id: `project-${uid()}`, name };
    update(b => ({ ...b, projects: [project, ...(b.projects ?? [])] }));
    navigate(`/projects/${project.id}`);
  }

  return <><header className="page-head"><div><p className="eyeline"><FolderKanban size={17} aria-hidden="true"/> 수강 과목과 별도로</p>
    <h1>프로젝트</h1><p>학교 활동, 개인 탐구, 대회 준비를 묶고 하나씩 끝내요.</p></div></header>
    <section className="panel" aria-labelledby="new-project"><h2 id="new-project">새 프로젝트 만들기</h2><form className="compact-form" onSubmit={create} autoComplete="off">
      <label>프로젝트 이름<input name="project-name" maxLength={60} required placeholder="예: 과학탐구대회" onChange={() => setError('')} aria-invalid={!!error} aria-describedby={error ? 'project-error' : undefined}/></label>
      <button className="btn primary" type="submit"><Plus size={18} aria-hidden="true"/>프로젝트 만들기</button>
    </form>{error && <p className="review-error" role="alert" id="project-error">{error}</p>}</section>
    <section className="spaced" aria-labelledby="my-projects"><div className="section-head"><h2 id="my-projects">내 프로젝트 <span className="section-count">{projects.length}개</span></h2></div>
      {projects.length > 0 ? <div className="course-grid">{projects.map(p => {
        const { total, done } = counts.get(p.id) ?? { total: 0, done: 0 };
        return <Link className="panel course-link project-link" key={p.id} to={`/projects/${p.id}`}><div><span className="quick-mark"><FolderKanban size={19} aria-hidden="true"/></span><h3>{p.name}</h3><span className="muted">할 일 {total}개 중 {done}개 완료</span></div><ArrowRight size={20} aria-hidden="true"/></Link>;
      })}</div> : <div className="home-empty"><strong>아직 프로젝트가 없어요.</strong><p className="muted">먼저 프로젝트 이름을 정하고, 그 안에 끝내야 할 일을 하나씩 담아 보세요.</p></div>}
    </section>
  </>;
}

function ProjectTaskList({ title, tasks }: { title: string; tasks: Task[] }) {
  return <section className="spaced"><div className="section-head"><h2>{title} <span className="section-count">{tasks.length}개</span></h2></div>
    {tasks.length > 0 ? <div className="course-grid">{tasks.map(task => <HomeworkCard key={task.id} task={task}/>)}</div> : <p className="muted">위에서 프로젝트 할 일을 추가해 보세요.</p>}
  </section>;
}

export function ProjectDetail() {
  const { projectId } = useParams();
  const { data } = useBoard();
  const project = data.projects?.find(p => p.id === projectId);
  if (!project) return <><Back to="/projects">프로젝트</Back><section className="panel"><h1>프로젝트를 찾지 못했어요</h1><Link className="btn primary" to="/projects">프로젝트 목록 보기</Link></section></>;
  const tasks = data.tasks.filter(t => t.projectId === project.id && !t.archived);
  const completed = tasks.filter(t => status(t) === 'done');
  const open = tasks.filter(t => status(t) !== 'done').sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  return <><Back to="/projects">프로젝트</Back><header className="page-head"><div>
    <p className="eyeline"><FolderKanban size={17} aria-hidden="true"/> 프로젝트</p><h1>{project.name}</h1><p>등록한 할 일은 숙제와 함께 홈 마감 목록과 시간별 추천에 나와요.</p>
  </div><span className="level">{tasks.length}개 중 {completed.length}개 완료</span></header>
    <QuickProjectTask key={project.id} projectId={project.id}/>
    <ProjectTaskList title="남은 할 일" tasks={open}/>
    {completed.length > 0 && <ProjectTaskList title="완료한 일" tasks={completed}/>}
  </>;
}
