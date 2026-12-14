import { ArrowRight, CalendarDays, Clock3, FolderKanban, GraduationCap, Layers3, ListChecks } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useBoard } from '../board/store';
import { DueSchedule } from '../board/DueSchedule';
import { QuickHomework } from '../board/Homework';
import { TaskGroups, TaskSort, type TaskView } from '../board/TaskGroups';
import { activeDPYear, dayDiff, isAssessment, isCas, isHomework, isIB, profileLabel, sessionLabel, showsOnBoard, status } from '../board/model';

export default function Home() {
  const { data, today } = useBoard();
  const [view, setView] = useState<TaskView>('subject');
  const ib = isIB(data);
  const year = activeDPYear(data);
  const active = data.tasks.filter(t => showsOnBoard(data, t));
  const homework = active.filter(isHomework);
  const assessments = ib ? data.tasks.filter(t => !t.archived && isAssessment(t)) : [];
  const projects = data.projects?.length ?? 0;
  const deadlines = active.filter(t => t.due && !['done', 'info'].includes(status(t)));
  const week = deadlines.filter(t => { const d = dayDiff(today, t.due); return d >= 0 && d <= 7; }).sort((a, b) => a.due.localeCompare(b.due));
  const counts = [[ListChecks, '진행 중', active.filter(t => status(t) === 'active').length], [Clock3, '막힘', active.filter(t => status(t) === 'blocked').length], [CalendarDays, '7일 이내 마감', week.length]] as const;

  return <>
    <header className="page-head"><div><p className="eyeline">{ib ? <CalendarDays size={16} aria-hidden="true"/> : <GraduationCap size={17} aria-hidden="true"/>}{profileLabel(data)}{ib && ` · ${sessionLabel(data.session)} 시험 세션`}</p><h1>내 작업판</h1><p>수업에서 받은 숙제를 적고, 끝낸 일은 바로 표시해요.</p></div>{year === 2 && assessments.length > 0 && <a className="btn soft" href="#work-head">평가 준비로 이동</a>}</header>
    {ib && !year && <aside className="year-prompt spaced"><p>내 학년을 고르면 숙제와 평가 준비를 학년에 맞게 볼 수 있어요.</p><Link className="btn soft" to="/setup">학년 선택</Link></aside>}
    <QuickHomework/>
    <section className="homework-list spaced" aria-labelledby="homework-head">
      <div className="section-head"><h2 id="homework-head">일상 과제 <span className="section-count">{homework.length}개</span></h2>{(homework.length > 0 || (year !== 1 && assessments.length > 0)) && <TaskSort view={view} setView={setView}/>}</div>
      {homework.length ? <TaskGroups tasks={homework} view={view} prefix="homework"/> : <div className="home-empty"><strong>아직 등록한 과제가 없어요.</strong><p className="muted">위의 ‘과제 추가’에서 문제 풀이, 읽기 숙제, 짧은 발표 준비를 적어 보세요.</p></div>}
    </section>
    <section className="assessment-door spaced" aria-labelledby="home-projects"><span className="quick-mark"><FolderKanban size={20} aria-hidden="true"/></span>
      <div><h2 id="home-projects">프로젝트 <span className="section-count">{projects}개</span></h2><p className="muted">학교 활동과 개인 탐구, 대회 준비를 과목과 따로 묶어요.</p></div><Link className="btn soft" to="/projects">프로젝트 보기 <ArrowRight size={16} aria-hidden="true"/></Link></section>
    {year === 1 && <aside className="assessment-door spaced" aria-label="평가 준비 안내">
      <span className="quick-mark"><Layers3 size={20} aria-hidden="true"/></span><div><h2>평가 준비</h2><p className="muted">IO·IA·TOK·EE 등 장기 과제와 기존 기록은 여기서 따로 확인해요.</p></div><Link className="btn soft" to="/assessment">평가 준비 열기 <ArrowRight size={16} aria-hidden="true"/></Link>
    </aside>}
    <div className="spaced home-insight">
    <div className="metrics">{counts.map(([Icon, label, value]) => <div key={label}><Icon size={18} aria-hidden="true"/><span>{label}</span><b>{value}<small>개</small></b></div>)}</div>
    <section className="time-hero" aria-labelledby="time-head">
      <div className="clock-stamp" aria-hidden="true"><Clock3 size={21}/></div>
      <h2 id="time-head">지금 몇 분 쓸 수 있나요?</h2>
      <p>쓸 수 있는 시간에 맞춰 바로 시작할 일을 골라요.</p>
      <div className="time-options">{[15, 30, 60, 90].map(n => <Link key={n} className={n === 30 ? 'featured' : ''} to={`/now?minutes=${n}`}>{n}분{n === 30 && <ArrowRight size={16} aria-hidden="true"/>}</Link>)}</div>
      <div className="time-art" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/><i/></div>
    </section>
    <DueSchedule tasks={deadlines} week={week}/>
    </div>
    {ib && year !== 1 && <section aria-labelledby="work-head"><div className="section-head"><div><h2 id="work-head">평가 준비 <span className="section-count">{assessments.filter(t => !isCas(t)).length}개</span></h2><p className="muted">IO·IA·TOK·EE 등 단계별로 준비하는 장기 과제예요.</p></div></div>
      {assessments.length ? <TaskGroups tasks={assessments} view={view} prefix="home-assessment"/> : <p className="muted">표시할 평가 카드가 없어요.</p>}
    </section>}
  </>;
}
