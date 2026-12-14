import { ArrowDown, ArrowUp, Plus, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { Back, Badge } from '../board/Parts';
import { RequiredDueDate } from '../board/RequiredDueDate';
import { useBoard } from '../board/store';
import { WorkLog } from '../board/WorkLog';
import { current, isCas, newStep, reasons, showsOnBoard, taskContext, uid, type Block, type Step, type Task as TaskData } from '../board/model';
import { coreReference, courses } from '../board/templates';

const kindLabel = { internal: '내부평가', external: '외부 제출', 'core-requirement': '이수 요건', custom: '직접 추가' };

function StepEditor({ stage, index, total, active, update, move, remove }: { stage: Step; index: number; total: number; active: boolean; update: (fn: (s: Step) => Step) => void; move: (direction: number) => void; remove: () => void }) {
  const [check, setCheck] = useState('');
  const [name, setName] = useState(stage.title);
  return <article className={`step-row ${active ? 'current-step' : ''}`}>
    <div className="step-top">
      <label className="tick"><input type="checkbox" checked={stage.done} onChange={e => { const done = e.target.checked; update(s => ({ ...s, done, block: done ? null : s.block })); }}/><span className="sr-only">{stage.title} 단계 완료</span></label>
      <div><h3>{index + 1}. {stage.title}</h3><p className="muted">{active ? '현재 단계 · ' : ''}예상 {stage.minutes}분{stage.original ? ' · 기본 단계' : ''}</p></div>
    </div>
    {stage.checks.length > 0 && <ul className="check-items">{stage.checks.map(c => <li key={c.id}><label className="checkbox-line"><input type="checkbox" checked={c.done} onChange={e => { const done = e.target.checked; update(s => ({ ...s, checks: s.checks.map(item => item.id === c.id ? { ...item, done } : item) })); }}/><span>{c.text}{c.minutes && <small className="check-origin muted">{c.minutes}분{c.fromLog?.source === 'ai' ? ' · AI 제안 승인' : ''}</small>}</span></label><button className="btn icon" type="button" aria-label={`${c.text} 체크 항목 삭제`} onClick={() => update(s => ({ ...s, checks: s.checks.filter(x => x.id !== c.id) }))}><Trash2 size={16} aria-hidden="true"/></button></li>)}</ul>}
    <details className="step-edit"><summary>단계 편집</summary>
      <form onSubmit={e => { e.preventDefault(); if (!name.trim()) return; const fields = new FormData(e.currentTarget); update(s => ({ ...s, title: name.trim(), minutes: Number(fields.get('minutes')), note: String(fields.get('note')).trim(), original: false })); }}>
        <div className="form-row"><label>단계 이름<input value={name} maxLength={100} required onChange={e => setName(e.target.value)}/></label><label>예상 시간(분)<input name="minutes" type="number" min={1} max={1440} required defaultValue={stage.minutes}/></label></div>
        <label>단계 메모<textarea name="note" rows={2} defaultValue={stage.note} maxLength={500}/></label><button className="btn primary" disabled={!name.trim()}>단계 저장</button>
      </form>
      <form className="compact-form" onSubmit={e => { e.preventDefault(); if (!check.trim()) return; const item = { id: uid(), text: check.trim(), done: false }; update(s => ({ ...s, checks: [...s.checks, item] })); setCheck(''); }}><label>새 체크 항목<input value={check} required maxLength={100} onChange={e => setCheck(e.target.value)}/></label><button className="btn soft" disabled={!check.trim()}>체크 항목 추가</button></form>
      <div className="inline"><button type="button" className="btn soft" disabled={index === 0} onClick={() => move(-1)}><ArrowUp size={16} aria-hidden="true"/> 위로</button><button type="button" className="btn soft" disabled={index === total - 1} onClick={() => move(1)}><ArrowDown size={16} aria-hidden="true"/> 아래로</button><button type="button" className="btn danger" onClick={remove}>단계 삭제</button></div>
    </details>
  </article>;
}

function BlockEditor({ stage, save }: { stage: Step; save: (block: Block | null) => void }) {
  const [open, setOpen] = useState(!!stage.block);
  return <section className="panel"><h2>막힘 표시</h2><p className="muted">현재 단계: {stage.title}</p>
    {!open ? <button type="button" className="btn soft" onClick={() => setOpen(true)}>막힘 사유 입력</button> :
    <form onSubmit={e => {
      e.preventDefault(); const f = new FormData(e.currentTarget); const action = String(f.get('action')).trim();
      const reason = f.get('reason') as Block['reason']; const minutes = Number(f.get('minutes'));
      if (action) save({ reason, action, minutes, fromLog: stage.block?.action === action && stage.block.minutes === minutes ? stage.block.fromLog : undefined });
    }}>
      <label>막힌 사유<select name="reason" defaultValue={stage.block?.reason}>{reasons.map(r => <option key={r}>{r}</option>)}</select></label>
      <label>막힘을 풀 행동<input name="action" defaultValue={stage.block?.action} maxLength={150} required placeholder="예: 선생님께 질문 보내기"/></label>
      <label>예상 시간(분)<input name="minutes" type="number" min={1} max={240} defaultValue={stage.block?.minutes ?? 5} required/></label>
      {stage.block?.fromLog?.source === 'ai' && <small className="muted">AI 제안을 승인한 행동이에요.</small>}
      <div className="inline"><button className="btn primary">막힘 저장</button><button className="btn soft" type="button" onClick={() => { save(null); setOpen(false); }}>{stage.block ? '막힘 해제' : '취소'}</button></div>
    </form>}
  </section>;
}

function Reference({ task }: { task: TaskData }) {
  const course = courses.find(c => c.id === task.subject);
  const rowIndex = task.subject === 'langlit' && task.template === 'essay' ? 1 : task.subject === 'theatre' ? ['proposal', 'presentation', 'collab'].indexOf(task.template ?? '') : 0;
  const row = task.template && course && task.level ? course.assessments(task.level)[rowIndex] : null;
  const detail = task.template && (task.subject === 'core' || task.subject === 'shared') ? coreReference[task.template] : null;
  if (!detail && !row) return null;
  return <details className="panel reference"><summary>평가 참고 정보</summary><p>{detail ?? (row && `${row[0]} · 배점 ${row[2]} · 비중 ${row[3]} · ${row[4]}`)}</p><p className="muted">학습용 정리예요. 최종 기준은 담당 선생님과 IB 공식 가이드를 확인해 주세요.</p></details>;
}

function ManualDeadline({ due, save }: { due: string; save: (value: string) => void }) {
  const [saved, setSaved] = useState(false);
  return <form autoComplete="off" onChange={() => setSaved(false)} onSubmit={e => {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get('due') ?? '');
    if (!value) return;
    save(value); setSaved(true);
  }}>
    <RequiredDueDate id="due" initial={due} remind/>
    <div className="inline"><button className="btn soft" type="submit">마감일 저장</button>{saved && <span className="log-feedback" role="status">마감일을 저장했어요.</span>}</div>
  </form>;
}

export default function Task() {
  const { id } = useParams();
  const { data, today, updateTask, update } = useBoard();
  const task = data.tasks.find(t => t.id === id);
  const navigate = useNavigate();
  const { hash, key } = useLocation();
  useEffect(() => { if (hash === '#due') document.getElementById('due')?.focus(); }, [hash, id, key]);
  if (!task) return <><Back to="/board">홈</Back><div className="panel"><h1>과제 카드를 찾지 못했어요</h1><Link className="btn primary" to="/board">작업판 보기</Link></div></>;
  const write = (fn: (t: TaskData) => TaskData) => updateTask(task.id, fn);
  const stage = current(task);
  const editStep = (s: Step, fn: (s: Step) => Step) => write(t => ({ ...t, stages: t.stages.map(x => x.id === s.id ? fn(x) : x) }));
  const projectLink = task.projectId ? `/projects/${task.projectId}` : undefined;
  const back = projectLink ?? (task.archived ? '/subjects' : showsOnBoard(data, task) ? '/' : '/assessment');
  return <><Back to={back}>{projectLink ? '프로젝트' : task.archived ? '수강 과목' : back === '/' ? '작업판' : '평가 준비'}</Back>
    <header className="page-head"><div><p className="eyeline">{taskContext(data, task)}{task.level ? ` ${task.level}` : ''} · {projectLink ? '프로젝트 할 일' : kindLabel[task.kind]}</p><h1>{task.title}</h1><div className="inline"><Badge task={task}/>{task.completed && <span className="muted">완료일 {task.completed}</span>}{task.kind === 'custom' && !task.due && !task.archived && <Link className="btn soft" to="#due">마감일 입력</Link>}</div></div>
      {!isCas(task) && !task.archived && <button className="btn soft" aria-pressed={task.starred} onClick={() => write(t => ({ ...t, starred: !t.starred }))}><Star size={18} fill={task.starred ? 'currentColor' : 'none'} aria-hidden="true"/> 중요 표시</button>}
    </header>
    {isCas(task) ? <section className="panel narrow"><h2>CAS 이수 안내</h2><p>{coreReference.cas}</p></section> : <div className="detail-grid"><div className="stack">
      <WorkLog key={JSON.stringify([task.id, stage?.id, stage?.title, task.title])} task={task} stage={stage} today={today} write={write}/>
      <section className="panel"><h2>과제 단계</h2><p className="muted">기본 단계는 앱의 제안이에요. 실제 진행에 맞게 바꿀 수 있어요.</p>
        {!task.stages.length && <p>아직 단계가 없어요.</p>}
        <div className="steps">{task.stages.map((s, index) => task.archived ? <p key={s.id}>{index + 1}. {s.title} · {s.done ? '완료' : '미완료'}</p> : <StepEditor key={s.id} stage={s} index={index} total={task.stages.length} active={s.id === stage?.id} update={fn => editStep(s, fn)} move={direction => write(t => {
          const stages = [...t.stages]; const here = stages.findIndex(x => x.id === s.id); const there = here + direction;
          if (here < 0 || there < 0 || there >= stages.length) return t;
          [stages[here], stages[there]] = [stages[there], stages[here]]; return { ...t, stages };
        })} remove={() => { if (window.confirm(`‘${s.title}’ 단계를 삭제할까요? 단계의 메모와 체크 항목도 삭제돼요.`)) write(t => ({ ...t, stages: t.stages.filter(x => x.id !== s.id) })); }}/>)}</div>
        {!task.archived && <form className="compact-form" onSubmit={e => { e.preventDefault(); const form = e.currentTarget; const title = String(new FormData(form).get('stage-title')).trim(); if (!title) return; const s = newStep(title); write(t => ({ ...t, stages: [...t.stages, s] })); form.reset(); }}><label>새 단계 이름<input name="stage-title" required maxLength={100}/></label><button className="btn soft"><Plus size={16} aria-hidden="true"/> 단계 추가</button></form>}
      </section>
    </div><div className="stack">
      {!task.archived && <section className="panel"><h2>과제 설정</h2>{task.kind === 'custom' ? <ManualDeadline key={task.id} due={task.due} save={due => write(t => ({ ...t, due }))}/> : <>
        <label>마감일<input id="due" type="date" value={task.due} onChange={e => { const due = e.target.value; write(t => ({ ...t, due })); }}/></label>
        {task.due && <button className="btn soft" onClick={() => write(t => ({ ...t, due: '' }))}>마감 지우기</button>}
      </>}
        {stage && <button className="btn soft" onClick={() => write(t => ({ ...t, paused: !t.paused }))}>{task.paused ? '과제 다시 진행' : '과제 보류'}</button>}
        <form key={task.title} onSubmit={e => { e.preventDefault(); const title = String(new FormData(e.currentTarget).get('task-title')).trim(); if (title) write(t => ({ ...t, title })); }}><label>과제 이름<input name="task-title" defaultValue={task.title} maxLength={100} required/></label><button className="btn soft">이름 저장</button></form>
        <button className="btn danger" onClick={() => { if (!window.confirm(`‘${task.title}’ 카드를 삭제할까요? 모든 단계와 작업 기록이 사라져요.`)) return; update(b => ({ ...b, tasks: b.tasks.filter(t => t.id !== task.id), removed: task.template ? [...b.removed, task.id] : b.removed })); navigate(projectLink ?? '/'); }}>{projectLink ? '할 일 삭제' : '과제 삭제'}</button>
      </section>}
      {stage && !task.archived && <BlockEditor key={JSON.stringify([task.id, stage.id, stage.block])} stage={stage} save={block => editStep(stage, s => ({ ...s, block }))}/>}
      <Reference task={task}/>
    </div></div>}
  </>;
}
