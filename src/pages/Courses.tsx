import { ArrowRight, ChevronDown, FolderArchive, Globe2, Plus } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { InstallButton } from '../install/InstallApp';
import { HomeworkCard, QuickHomework } from '../board/Homework';
import { Back, TaskCard } from '../board/Parts';
import { CourseTags } from '../board/CourseTags';
import { useBoard } from '../board/store';
import { activeDPYear, activeSubjects, isAssessment, isHomework, isIB, profileLabel, savedProfile, showsOnBoard, taskContext, type ActiveSubject, type Task, type Theme } from '../board/model';
import { courses, reference, source, type Level } from '../board/templates';

export function Courses() {
  const { data, today, personal } = useBoard();
  const archived = data.tasks.filter(t => t.archived);
  const options = activeSubjects(data);
  const ib = isIB(data);
  const assignmentLabel = !ib || activeDPYear(data) === 1 ? '일상 과제' : '과제';
  const counts = new Map<string, number>();
  for (const task of data.tasks) if (showsOnBoard(data, task)) counts.set(task.subject, (counts.get(task.subject) ?? 0) + 1);
  const setupLink = savedProfile(personal) ? '/setup?step=subjects&from=subjects' : '/setup?from=subjects';
  return <><header className="page-head"><div><h1>수강 과목</h1><p>{ib ? '과목별 숙제와 IB 평가 준비를 확인해요.' : '과목을 열어 이 과목의 숙제를 보거나 추가할 수 있어요.'}</p></div><Link className="btn primary" to={setupLink}>수강 과목 등록·수정</Link></header>
    <section aria-labelledby="regular-subjects-head"><div className="section-head"><h2 id="regular-subjects-head">정규 과목</h2><Link className="btn soft" to="/subjects/additional"><Plus size={17} aria-hidden="true"/>추가 과목 등록</Link></div>
      <div className="course-grid">{options.filter(c => !c.formats).map(c => <CourseLink key={c.id} course={c} count={counts.get(c.id) ?? 0} label={assignmentLabel}/>)}</div></section>
    <section className="spaced" aria-labelledby="additional-subjects-head"><div className="section-head"><div><h2 className="inline" id="additional-subjects-head"><Globe2 size={21} aria-hidden="true"/> 공동교육과정·소인수</h2><p className="muted">학년이나 과정을 바꿔도 유지되는 추가 과목이에요.</p></div></div>
      <div className="course-grid">{options.filter(c => c.formats).map(c => <CourseLink key={c.id} course={c} count={counts.get(c.id) ?? 0} label="일상 과제"/>)}</div>
    </section>
    {archived.length > 0 && <details className="spaced archive-fold" id="archived">
      <summary><h2><span className="inline"><FolderArchive size={20} aria-hidden="true"/>보관된 과제 <span className="section-count">{archived.length}개</span></span><ChevronDown size={19} aria-hidden="true"/></h2></summary>
      <div className="archive-content"><p className="muted">현재 과정이나 과목에 속하지 않는 기록이에요. 이전 과정과 과목(IB는 같은 레벨)을 다시 선택하면 작업판에 돌아와요.</p>
        <div className="course-grid spaced">{archived.map(t => <div key={t.id}><p className="muted">{taskContext(data, t)} {t.level}</p><TaskCard task={t} today={today}/></div>)}</div>
      </div>
    </details>}
  </>;
}

function CourseLink({ course, count, label }: { course: ActiveSubject; count: number; label: string }) {
  return <Link className="panel course-link" to={`/subjects/${course.id}`}><div>{course.level && <small>그룹 {courses.find(c => c.id === course.id)?.group} · {course.level}</small>}<h3>{course.name}</h3>{course.formats && <CourseTags values={course.formats}/>}<span className="muted">{label} {count}개</span></div><ArrowRight size={20} aria-hidden="true"/></Link>;
}

export function Course() {
  const { subject } = useParams();
  const { data, today, personal } = useBoard();
  const course = activeSubjects(data).find(c => c.id === subject);
  if (!course) return <><Back to="/subjects">과목</Back><div className="panel"><h1>등록된 과목이 아니에요</h1><Link to={savedProfile(personal) ? '/setup?step=subjects&from=subjects' : '/setup?from=subjects'} className="btn primary">과목 등록</Link></div></>;
  const { level } = course;
  const template = level && courses.find(c => c.id === course.id);
  const courseTasks = data.tasks.filter(t => t.subject === course.id && !t.archived);
  const homework = courseTasks.filter(isHomework);
  const assessment = courseTasks.filter(isAssessment);
  return <><Back to="/subjects">수강 과목</Back>
    <header className="page-head"><div><p className="eyeline">{template ? `그룹 ${template.group} · ${level}` : course.formats ? '추가 과목' : profileLabel(data)}</p><h1>{course.name}</h1>{course.formats && <CourseTags values={course.formats}/>}<p>{template ? '이 과목의 숙제와 평가 준비를 관리해요.' : '이 과목의 숙제를 등록하고 끝낸 일을 표시해요.'}</p></div></header>
    <QuickHomework key={course.id} subject={course.id}/>
    <section className="spaced" aria-labelledby="course-homework"><div className="section-head"><h2 id="course-homework">일상 과제</h2></div>{homework.length ? <div className="course-grid">{homework.map(t => <HomeworkCard key={t.id} task={t}/>)}</div> : <p className="muted">이 과목에 등록한 숙제가 없어요.</p>}</section>
    {template && level && <IBCourseAssessment course={template} level={level} tasks={assessment} today={today} separate={activeDPYear(data) === 1}/>}
  </>;
}

function IBCourseAssessment({ course, level, tasks, today, separate }: { course: typeof courses[number]; level: Level; tasks: Task[]; today: string; separate: boolean }) {
  return <>{separate ? <section className="panel spaced"><h2>평가 준비</h2><Link className="btn soft" to={`/assessment?subject=${course.id}`}>이 과목의 평가 카드 열기 <ArrowRight size={18} aria-hidden="true"/></Link></section> : <section className="spaced" aria-labelledby="course-assessment"><div className="section-head"><h2 id="course-assessment">평가 준비</h2></div>{tasks.length ? <div className="course-grid">{tasks.map(t => <TaskCard key={t.id} task={t} today={today}/>)}</div> : <p className="muted">표시할 평가 카드가 없어요.</p>}</section>}
    <details className="panel spaced reference"><summary>평가 구성 참고</summary><div className="table-scroll" tabIndex={0} role="region" aria-label="평가 구성 표"><table><thead><tr>{['구분', '형식', '배점', '비중', '시간·분량'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{course.assessments(level).map(([name, ...row]) => <tr key={name}><th scope="row">{name}</th>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody></table></div><p className="muted">{reference}</p></details>
  </>;
}

export function Settings() {
  const { data, mode, update } = useBoard();
  return <><header className="page-head"><div><h1>설정</h1><p>수강 과목과 화면의 읽기 환경을 관리해요.</p></div><InstallButton/></header>
    <div className="stack narrow">
      <section className="panel"><h2>학년·과정과 수강 과목</h2><p>{profileLabel(data)}</p><p className="muted">학년이나 과정을 바꿔도 기록은 유지돼요. 현재 과정에서 보이지 않는 과제는 ‘과목’에서 열 수 있어요.</p><Link className="btn primary" to={mode === 'demo' ? '/login' : '/setup'}>{mode === 'demo' ? '로그인하고 내 과목 등록' : '학년·과정·과목 수정'}</Link></section>
      <section className="panel"><h2>화면</h2><div className="form-row"><label>화면 모드<select value={data.theme} onChange={e => { const theme = e.target.value as Theme; update(b => ({ ...b, theme })); }}><option value="system">기기 설정 따름</option><option value="light">밝게</option><option value="dark">어둡게</option></select></label><label>글자 크기<select value={data.fontScale} onChange={e => { const fontScale = Number(e.target.value) as 1 | 2 | 3; update(b => ({ ...b, fontScale })); }}><option value={1}>작게</option><option value={2}>기본</option><option value={3}>크게</option></select></label></div></section>
      <section className="panel"><h2>작업판 안내</h2>{isIB(data) && <><p>{reference}</p><p className="muted">템플릿 출처: {source}</p></>}<p>{mode === 'account' ? '같은 계정으로 로그인하면 다른 기기에서도 내 작업판을 열 수 있어요. 다른 회원과 기록을 공유하지 않아요.' : mode === 'demo' ? '가상 작업판에서 바꾼 내용은 저장되지 않아요.' : '이 작업판은 현재 브라우저에만 저장돼요. 다른 기기와 공유되지 않아요.'}</p><p>AI는 선택한 기록을 정리하고 행동 후보만 제안해요. 승인한 행동과 예상 시간을 바탕으로 공개된 점수 규칙이 추천을 계산해요.</p></section>
    </div>
  </>;
}
