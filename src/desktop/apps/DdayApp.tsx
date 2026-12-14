import { useNavigate } from 'react-router';
import { loadBoard, taskContext, showsOnBoard, status } from '../../board/model';
import { useStudy, study } from '../../study/store';
import { ksatDate } from '../subjects';

export const daysUntil = (to: string, from: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

export function DdayApp() {
  const s = useStudy();
  const navigate = useNavigate();
  const today = study.today();
  const board = loadBoard().board;
  const tasks = board ? board.tasks.filter(t => t.due && showsOnBoard(board, t) && !['done', 'archived', 'paused'].includes(status(t))).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 8) : [];
  return <div className="pad dday">
    <div className="dday-big"><div><small>수능</small><b>D-{daysUntil(ksatDate, today)}</b><span className="muted">{ksatDate}</span></div>
      <div><small>IB 최종시험 (11월 세션)</small><b>D-{daysUntil(s.settings.ibExam, today)}</b>
        <label className="muted small">시작일 <input type="date" value={s.settings.ibExam} onChange={e => e.target.value && study.setIbExam(e.target.value)}/></label>
        <span className="muted small">학교 공지로 확인한 첫 시험일로 바꿔 주세요.</span></div></div>
    <h4>가까운 과제 마감</h4>
    {tasks.length ? <ul className="due-list">{tasks.map(t => { const d = daysUntil(t.due, today);
      return <li key={t.id}><button type="button" className="text-link" onClick={() => navigate(`/task/${encodeURIComponent(t.id)}`)}>{taskContext(board!, t)} · {t.title}</button><b className={d < 0 ? 'late' : d <= 3 ? 'soon' : ''}>{d < 0 ? `${-d}일 지남` : d === 0 ? '오늘' : `D-${d}`}</b></li>; })}</ul>
      : <p className="muted">마감일이 있는 진행 중 과제가 없어요. 과제 보드에서 마감일을 넣으면 여기에 보여요.</p>}
  </div>;
}
