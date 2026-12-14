import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { activeDPYear, isAssessment, isIB } from '../board/model';
import { Back } from '../board/Parts';
import { useBoard } from '../board/store';
import { TaskGroups, TaskSort, type TaskView } from '../board/TaskGroups';
import { courses } from '../board/templates';

export default function Assessment() {
  const { data } = useBoard();
  const [view, setView] = useState<TaskView>('subject');
  const [params] = useSearchParams();
  if (!isIB(data)) return <><Back to="/board">작업판</Back><section className="panel narrow"><h1>IB 평가 준비</h1><p>일반과정에서는 IB 평가 카드를 만들지 않아요. 이전 과정의 평가 기록은 ‘과목’에서 볼 수 있어요.</p><Link className="btn soft" to="/subjects">수강 과목 보기</Link></section></>;
  const subject = courses.find(course => course.id === params.get('subject') && data.selected[course.id]);
  const tasks = data.tasks.filter(task => !task.archived && isAssessment(task) && (!subject || task.subject === subject.id));

  return <><Back to={subject ? `/subjects/${subject.id}` : '/'}>{subject ? subject.name : '작업판'}</Back>
    <header className="page-head"><div><h1>{subject ? `${subject.name} 평가 준비` : '평가 준비'}</h1><p>장기 과제와 단계별 기록이에요. 실제 과제 시기는 담당 선생님 안내를 확인해 주세요.</p></div>{tasks.length > 0 && <TaskSort view={view} setView={setView}/>}</header>
    {activeDPYear(data) === 1 && <p className="assessment-note muted">DP 1년차에는 이 카드들이 홈과 ‘지금 할 일’에 나오지 않아요. 여기서 단계와 기록을 계속 관리할 수 있어요.</p>}
    {tasks.length ? <TaskGroups tasks={tasks} view={view} prefix="assessment"/> : <div className="panel"><p>표시할 평가 카드가 없어요.</p></div>}
  </>;
}
