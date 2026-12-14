import { ArrowRight, CalendarClock, CheckCircle2, Clock3, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useBoard } from '../board/store';
import { recommend } from '../board/recommend';
import { activeDPYear, isIB, taskContext } from '../board/model';

const lanes = [
  ['now', CheckCircle2, '지금 하기', '정한 시간 안에 할 수 있는 행동이나 단계예요.'],
  ['later', CalendarClock, '시간 확보하기', '지금보다 더 긴 시간이 필요한 일이에요.'],
  ['blocked', MessageCircle, '확인 먼저', '과제 대신 막힘을 푸는 행동을 먼저 해 보세요.'],
] as const;
const times = [15, 30, 60, 90];

export default function Now() {
  const { data, today, update } = useBoard();
  const [query, setQuery] = useSearchParams();
  const parsed = Number(query.get('minutes'));
  const duration = Number.isInteger(parsed) && parsed >= 5 && parsed <= 240 ? parsed : 30;
  const [message, setMessage] = useState('');
  const result = recommend(data, duration, today);
  const year = activeDPYear(data);
  const setTime = (n: number) => { setQuery({ minutes: String(n) }, { preventScrollReset: true }); setMessage(''); };
  return <><header className="page-head"><div><p className="eyeline"><Clock3 size={17} aria-hidden="true"/> 시간별 추천</p><h1>지금 할 일</h1><p>시간과 마감, 진행 상태를 함께 보고 다음 행동을 골라요.</p></div></header>
    {year === 1 && <aside className="year-prompt now-year"><p>DP 1년차 추천에는 직접 추가한 숙제와 프로젝트 할 일이 나와요.</p><Link className="btn soft" to="/assessment">평가 준비 따로 보기</Link></aside>}
    <section className="panel time-panel"><h2>쓸 수 있는 시간</h2><div className="inline" role="group" aria-label="가용 시간 빠른 선택">{times.map(n => <button key={n} className={`btn ${n === duration ? 'primary' : 'soft'}`} aria-pressed={n === duration} onClick={() => setTime(n)}>{n}분</button>)}</div>
      <form key={duration} className="compact-form" onSubmit={e => { e.preventDefault(); setTime(Number(new FormData(e.currentTarget).get('minutes'))); }}><label>직접 입력(5~240분)<input type="number" name="minutes" min={5} max={240} step={1} defaultValue={duration} required autoComplete="off"/></label><button className="btn soft">시간 적용</button></form>
    </section>
    <div className="section-head spaced"><h2>{duration}분 기준 추천</h2><span className="muted">같은 조건이면 같은 결과</span></div>
    <p className="sr-only" role="status">{message || `${duration}분 기준 추천, 지금 하기 ${result.now.length}개, 시간 확보하기 ${result.later.length}개, 확인 먼저 ${result.blocked.length}개`}</p>
    {!Object.values(result).some(items => items.length) && <p className="notice">지금 추천할 일이 없어요. {!isIB(data) || year === 1 ? <>새 숙제가 생기면 <Link className="text-link" to="/board">홈에서 과제 추가</Link>를 눌러 보세요.</> : '진행할 과제의 단계와 예상 시간을 확인해 보세요.'}</p>}
    <div className="rec-grid">{lanes.map(([key, Icon, title, description]) => <section className="rec-lane" key={key} aria-label={title}><header><div className="inline"><span className={`rec-icon ${key}`}><Icon size={21} aria-hidden="true"/></span><h3>{title}</h3></div><p>{description}</p></header>
      {result[key].length === 0 && <p className="rec-empty">해당하는 일이 없어요.</p>}
      <div className="card-stack">{result[key].map(item => <article className="task-card rec-card" key={item.task.id}><div className="spread"><span className="muted">{taskContext(data, item.task)} · {item.task.title}</span><span className="level">{item.minutes}분</span></div><h4>{item.action}</h4>{item.fromLog && <small className="rec-origin">작업 기록에서 승인한 행동</small>}<p className="rec-reason">{item.why.join(' ')}</p><div className="inline"><Link className="btn primary" to={`/task/${item.task.id}`}>시작 <ArrowRight size={16} aria-hidden="true"/></Link><button className="btn soft" aria-label={`${item.task.title} 오늘은 넘기기`} onClick={() => { update(b => ({ ...b, skipped: { date: today, ids: [...(b.skipped.date === today ? b.skipped.ids : []), item.task.id] } })); setMessage(`${item.task.title}을 오늘 추천에서 뺐어요.`); }}>오늘은 넘기기</button></div></article>)}</div>
    </section>)}</div>
    <details className="panel spaced reference"><summary>추천 기준 보기</summary><p>마감이 가까울수록, 남은 작업량이 많을수록, 최근 기록이 오래됐을수록 우선순위가 올라가요. 중요 표시한 과제에도 점수가 붙어요. 막힌 단계는 마감과 관계없이 ‘확인 먼저’에만 표시해요.</p></details>
  </>;
}
