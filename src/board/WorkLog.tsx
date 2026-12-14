import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { logReviewError, validateLogReview, type ActionIdea, type LogReview } from './log-review';
import { current, reasons, showsOnBoard, uid, type Block, type Log, type LogOrigin, type Step, type Task } from './model';
import { useBoard } from './store';

type Draft = { log: Log; state: 'loading' | 'manual' } | { log: Log; state: 'error'; error: string } | { log: Log; state: 'ready'; result: LogReview };
type Approval = { text: string; minutes: number; reason: Block['reason'] | null; source: LogOrigin['source'] };

function ReviewForm({ stage, result, recommend, approve, close }: { stage: Step; result?: LogReview; recommend: boolean; approve: (action: Approval) => void; close: () => void }) {
  const formId = useId();
  const [choice, setChoice] = useState<number | 'manual' | null>(result?.actions.length ? null : 'manual');
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [unblock, setUnblock] = useState(false);
  const [error, setError] = useState('');
  const idea = typeof choice === 'number' ? result?.actions[choice] : undefined;
  const edited = !!idea && (title.trim() !== idea.title || Number(time) !== idea.minutes || unblock !== idea.resolvesBlock);
  function select(index: number | 'manual', picked?: ActionIdea) {
    setChoice(index); setTitle(picked?.title ?? ''); setTime(picked ? String(picked.minutes) : ''); setUnblock(picked?.resolvesBlock ?? false); setError('');
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const action = title.trim(), minutes = Number(time);
    if (!action) {
      setError('다음 행동을 한 문장으로 적어 주세요.');
      e.currentTarget.querySelector<HTMLInputElement>('input[name="action"]')?.focus();
      return;
    }
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240) return;
    const reason = new FormData(e.currentTarget).get('reason') as Block['reason'] | null;
    approve({ text: action, minutes, reason: unblock ? reason ?? '기타' : null, source: idea ? edited ? 'edited' : 'ai' : 'manual' });
  }

  return <div className="review-content">
    {result && <>
      <p className="muted">AI가 찾은 내용이 맞는지 확인해 주세요. 승인하지 않고 닫으면 과제 단계나 막힘 상태는 바뀌지 않아요.</p>
      <dl className="review-findings"><div><dt>끝낸 일</dt><dd>{result.done.length ? result.done.join(' / ') : '명시된 내용이 없어요.'}</dd></div><div><dt>막힌 이유</dt><dd>{result.blocked ?? '명시된 내용이 없어요.'}</dd></div></dl>
      {result.actions.length ? <fieldset className="review-options"><legend>다음 행동 후보 · 한 개 선택</legend>
        {result.actions.map((item, i) => <label className="review-option" key={item.title}><input type="radio" name={`${formId}-candidate`} checked={choice === i} onChange={() => select(i, item)}/><span><b>{item.title}</b><small>{item.minutes}분 · {item.resolvesBlock ? '막힘 풀기' : '과제 이어 하기'} · AI 제안</small><small>기록 근거: “{item.excerpt}”</small></span></label>)}
        <label className="review-option"><input type="radio" name={`${formId}-candidate`} checked={choice === 'manual'} onChange={() => select('manual')}/> 직접 입력</label>
      </fieldset> : <p className="muted">기록에서 제안할 행동을 찾지 못했어요. 다음 행동을 직접 적을 수 있어요.</p>}
    </>}
    {choice !== null && <form className="approval-form" onSubmit={submit} autoComplete="off">
      <label>다음 행동<input name="action" value={title} onChange={e => { setTitle(e.target.value); setError(''); }} maxLength={100} required placeholder="예: 장비 사용 가능 시간 확인하기…" aria-invalid={!!error} aria-describedby={error ? `${formId}-error` : undefined}/></label>
      {error && <p className="review-error" id={`${formId}-error`} role="alert">{error}</p>}
      <div className="form-row"><label>예상 시간(분)<input name="minutes" type="number" value={time} onChange={e => setTime(e.target.value)} min={1} max={240} step={1} required/></label>
        <label>행동 유형<select name="kind" value={unblock ? 'unblock' : 'work'} onChange={e => setUnblock(e.target.value === 'unblock')}><option value="work">과제 이어 하기</option><option value="unblock">막힘 풀기</option></select></label></div>
      {unblock && <label>막힘 분류<select name="reason" defaultValue={stage.block?.reason ?? '기타'}>{reasons.map(r => <option key={r}>{r}</option>)}</select></label>}
      <p className="muted">{recommend ? (unblock ? stage.block ? '승인하면 기존 막힘 행동을 바꾸고 ‘확인 먼저’에 보여줘요.' : '승인하면 이 단계를 막힘으로 표시하고 ‘확인 먼저’에 보여줘요.' : stage.block ? '체크 항목으로 추가해요. 현재 막힘을 해제한 뒤 추천에 반영돼요.' : '현재 단계의 체크 항목에 추가하고, 가용 시간에 맞춰 추천해요.') : `${unblock ? '이 단계의 막힘 행동으로 저장해요.' : '현재 단계의 체크 항목에 추가해요.'} DP 1년차 추천에는 숙제와 프로젝트 할 일이 나와요.`}</p>
      <div className="inline"><button className="btn primary"><Check size={16} aria-hidden="true"/>{unblock ? '막힘 행동 승인' : '다음 행동 승인'}</button><button type="button" className="btn soft" onClick={close}>반영 안 함</button></div>
    </form>}
    {choice === null && <button type="button" className="btn soft" onClick={close}>반영 안 함</button>}
  </div>;
}

export function WorkLog({ task, stage, today, write }: { task: Task; stage?: Step; today: string; write: (fn: (task: Task) => Task) => void }) {
  const { data } = useBoard();
  const recommend = showsOnBoard(data, task);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; approved?: boolean } | null>(null);
  const request = useRef<AbortController | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const notes = [...task.logs].sort((a, b) => b.date.localeCompare(a.date));
  useEffect(() => () => request.current?.abort(), []);
  function close() {
    request.current?.abort(); request.current = null; setDraft(null);
    setFeedback({ text: '추천에는 반영하지 않았어요. 원문 기록은 그대로 있어요.' });
    opener.current?.focus({ preventScroll: true });
  }
  async function organize(log: Log) {
    if (!stage || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setFeedback(null); setDraft({ log, state: 'loading' });
    try {
      const response = await fetch('/api/log-review', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: controller.signal, body: JSON.stringify({ text: log.text, task: task.title, stage: stage.title }) });
      if (!controller.signal.aborted) {
        if (response.ok) {
          const result = validateLogReview(await response.json(), log.text);
          if (!result) throw new Error('invalid review');
          if (!controller.signal.aborted) setDraft({ log, state: 'ready', result });
        } else setDraft({ log, state: 'error', error: response.status === 429 ? '요청이 많아요. 잠시 뒤 다시 시도하거나 직접 입력해 주세요.' : logReviewError });
      }
    } catch {
      if (!controller.signal.aborted) setDraft({ log, state: 'error', error: logReviewError });
    } finally {
      if (request.current === controller) request.current = null;
    }
  }
  function approve(log: Log, action: Approval) {
    if (!stage) return;
    const fromLog = { logId: log.id, source: action.source };
    const check = { id: uid(), text: action.text, done: false, minutes: action.minutes, fromLog };
    write(t => t.archived || current(t)?.id !== stage.id ? t : { ...t, stages: t.stages.map(s => {
      if (s.id !== stage.id) return s;
      if (action.reason) return { ...s, block: { reason: action.reason, action: action.text, minutes: action.minutes, fromLog } };
      return { ...s, checks: [check, ...s.checks.filter(c => c.done || c.text !== check.text)] };
    }) });
    setDraft(null);
    setFeedback({ text: action.reason ? recommend ? '행동을 승인했어요. ‘확인 먼저’에 반영돼요.' : '이 단계의 막힘 행동으로 저장했어요.' : '행동을 승인했어요. 현재 단계의 체크 항목에 추가했어요.', approved: true });
    opener.current?.focus({ preventScroll: true });
  }

  return <section className="panel log-panel" aria-labelledby="work-log">
    <div><h2 id="work-log">작업 기록</h2>{!task.archived && <p className="muted">어디까지 했고, 무엇 때문에 멈췄는지 적어 보세요.</p>}</div>
    {!task.archived && <form autoComplete="off" onSubmit={e => {
      e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const text = String(f.get('text')).trim();
      if (!text) { setFeedback({ text: '기록 내용을 먼저 적어 주세요.' }); form.querySelector('textarea')?.focus(); return; }
      const entry = { id: uid(), date: String(f.get('date')), text, minutes: f.get('log-minutes') ? Number(f.get('log-minutes')) : null };
      write(t => ({ ...t, logs: [entry, ...t.logs] })); form.reset(); setFeedback({ text: '원문 기록을 저장했어요.' });
    }}>
      <div className="form-row"><label>작업 날짜<input name="date" type="date" defaultValue={today} max={today} required/></label><label>소요 시간(분, 선택)<input name="log-minutes" type="number" min={1} max={1440}/></label></div>
      <label>기록 내용<textarea name="text" rows={3} required maxLength={1000} placeholder="예: 예비 실험은 끝냈지만, 장비를 쓸 수 있는 시간이 아직 정해지지 않았어요…"/></label>
      <button className="btn primary"><Check size={16} aria-hidden="true"/> 기록 저장</button>
    </form>}
    {stage && !task.archived && <p className="muted log-privacy">AI 정리에는 선택한 기록과 과제·현재 단계 이름만 보내요. 이름이나 연락처는 기록에 넣지 마세요.</p>}
    <p role="status" className={feedback ? 'log-feedback' : 'sr-only'}>{feedback?.text ?? (draft?.state === 'ready' ? '검토할 정리가 도착했어요.' : '')}</p>
    {feedback?.approved && recommend && <Link className="btn soft" to="/now">지금 할 일에서 확인 <ArrowRight size={16} aria-hidden="true"/></Link>}
    {!notes.length ? <p className="muted">아직 작업 기록이 없어요.</p> : <ul className="logs">{notes.map(log => <li key={log.id}>
      <small>{log.date}{log.minutes ? ` · ${log.minutes}분` : ''}</small><p className="original-log">{log.text}</p>
      {stage && !task.archived && <div className="inline log-actions">
        <button type="button" className="btn soft" aria-disabled={!!draft} onClick={e => { if (draft) return; opener.current = e.currentTarget; void organize(log); }}><Sparkles size={16} aria-hidden="true"/> AI로 기록 정리</button>
        <button type="button" className="btn soft" aria-disabled={!!draft} onClick={e => { if (draft) return; opener.current = e.currentTarget; setFeedback(null); setDraft({ log, state: 'manual' }); }}>다음 행동 직접 입력</button>
      </div>}
      {stage && draft?.log.id === log.id && <section className="log-review" aria-label="다음 행동 검토">
        <div className="inline"><span className="review-mark"><Sparkles size={17} aria-hidden="true"/></span><h3>{draft.state === 'manual' ? '다음 행동 직접 입력' : '기록 정리 · 다음 행동 검토'}</h3></div>
        <small className="muted">현재 단계 · {stage.title}</small>
        {draft.state === 'loading' && <><p role="status">기록에서 끝낸 일과 다음 행동을 찾는 중이에요…</p><button type="button" className="btn soft" onClick={close}>정리 취소</button></>}
        {draft.state === 'error' && <><p className="notice" role="alert">{draft.error}</p><button type="button" className="btn soft" onClick={() => void organize(log)}>다시 시도</button><ReviewForm stage={stage} recommend={recommend} approve={action => approve(log, action)} close={close}/></>}
        {draft.state === 'ready' && <ReviewForm stage={stage} result={draft.result} recommend={recommend} approve={action => approve(log, action)} close={close}/>}
        {draft.state === 'manual' && <ReviewForm stage={stage} recommend={recommend} approve={action => approve(log, action)} close={close}/>}
      </section>}
    </li>)}</ul>}
  </section>;
}
