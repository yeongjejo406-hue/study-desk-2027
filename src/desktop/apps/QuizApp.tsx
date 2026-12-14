import { Check, RotateCcw, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useDesktop } from '../Desktop';
import { useStudy, study, pkey } from '../../study/store';
import { renderInline, renderNote } from '../../study/render';
import { grade, normalize, pickQuiz, type QuizMode } from '../../study/quiz';
import { questionTypes, type Question } from '../../study/pack';

export type QuizRequest = { title: string; mode: QuizMode; count: number; subject?: string; pack?: string; unit?: string; ids?: string[] };
type Item = { pack: string; subject: string; q: Question };
type Result = { item: Item; correct: boolean };

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function QuizApp({ req }: { req: QuizRequest }) {
  const s = useStudy();
  const [round, setRound] = useState(0);
  const items = useMemo<Item[]>(() => {
    const pool = s.packs.filter(p => (!req.subject || p.subject === req.subject) && (!req.pack || p.id === req.pack));
    const all = pool.flatMap(p => p.questions.filter(q => (!req.unit || q.unit === req.unit) && (!req.ids || req.ids.includes(pkey(p.id, q.id)))).map(q => ({ pack: p.id, subject: p.subject, q })));
    const prog: Record<string, typeof s.progress[string]> = {};
    const keyed = all.map(it => ({ ...it.q, id: pkey(it.pack, it.q.id) }));
    for (const q of keyed) if (s.progress[q.id]) prog[q.id] = s.progress[q.id];
    const picked = pickQuiz(keyed, prog, req.mode, req.count, study.today());
    return picked.map(p => all.find(it => pkey(it.pack, it.q.id) === p.id)!);
  }, [round, s.ready]); // eslint-disable-line react-hooks/exhaustive-deps -- 한 판 동안 문제 목록을 고정한다
  const [i, setI] = useState(0);
  const [results, setResults] = useState<Result[]>([]);

  if (!s.ready) return <p className="pad muted">불러오는 중…</p>;
  if (!items.length) return <div className="pad empty"><h3>낼 문제가 없어요</h3><p className="muted">{req.mode === 'due' ? '지금 복습할 문제가 없어요.' : req.mode === 'weak' ? '틀린 기록이 있는 문제가 없어요.' : '이 범위에 문제가 없어요.'}</p></div>;
  if (i >= items.length) {
    const right = results.filter(r => r.correct).length;
    return <div className="pad quiz-done">
      <h3>{right} / {results.length} 맞힘</h3>
      <ul className="result-list">{results.map(({ item, correct }) => <li key={pkey(item.pack, item.q.id)} className={correct ? 'ok' : 'bad'}>{correct ? <Check size={16}/> : <X size={16}/>}<span dangerouslySetInnerHTML={{ __html: renderInline(item.q.prompt) }}/></li>)}</ul>
      <button type="button" className="btn primary" onClick={() => { setRound(r => r + 1); setI(0); setResults([]); }}><RotateCcw size={16}/> 새로 한 판</button>
    </div>;
  }
  const item = items[i];
  return <div className="pad quiz">
    <div className="quiz-progress"><span>{i + 1} / {items.length}</span><span className="muted">{questionTypes[item.q.type]}</span><progress max={items.length} value={i}/></div>
    <Card key={`${round}-${i}`} item={item} onDone={correct => {
      study.record(item.pack, item.q.id, correct);
      setResults(r => [...r, { item, correct }]);
    }} onNext={() => setI(n => n + 1)}/>
  </div>;
}

function Card({ item, onDone, onNext }: { item: Item; onDone: (correct: boolean) => void; onNext: () => void }) {
  const { q } = item;
  const { open } = useDesktop();
  const s = useStudy();
  const [input, setInput] = useState('');
  const [order, setOrder] = useState<string[]>([]);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [shown, setShown] = useState(false);
  const choices = useMemo(() => q.type === 'mcq' ? shuffle(q.choices ?? []) : q.type === 'order' ? shuffle(q.answer as string[]) : [], [q]);
  const answerText = Array.isArray(q.answer) ? (q.type === 'order' ? q.answer.join(' → ') : q.answer[0]) : q.answer;
  const alsoOk = Array.isArray(q.answer) && q.type !== 'order' && q.type !== 'mcq' ? q.answer.slice(1) : [];
  const note = s.packs.find(p => p.id === item.pack)?.notes.find(n => n.id === q.source);
  const decide = (ok: boolean) => { if (verdict === null) setVerdict(ok); };
  const selfMark = q.type === 'card' || q.type === 'essay';

  return <div className="qcard">
    <div className="qprompt" dangerouslySetInnerHTML={{ __html: renderNote(q.prompt) }}/>
    {q.type === 'mcq' && <div className="choices">{choices.map(c => {
      const state = verdict === null ? '' : normalize(c) === normalize(answerText) || (Array.isArray(q.answer) && q.answer.includes(c)) ? 'right' : c === input ? 'wrong' : '';
      return <button key={c} type="button" className={`choice ${state}`} disabled={verdict !== null} onClick={() => { setInput(c); decide(grade(q, c)); }} dangerouslySetInnerHTML={{ __html: renderInline(c) }}/>;
    })}</div>}
    {(q.type === 'short' || q.type === 'cloze') && <form className="inline answer-form" onSubmit={e => { e.preventDefault(); if (input.trim()) decide(grade(q, input)); }}>
      <input autoFocus value={input} disabled={verdict !== null} onChange={e => setInput(e.target.value)} placeholder="답 입력" aria-label="답"/>
      <button className="btn primary" disabled={verdict !== null}>확인</button>
    </form>}
    {q.type === 'order' && <div className="order">
      <ol className="order-picked">{order.map((o, k) => <li key={k} dangerouslySetInnerHTML={{ __html: renderInline(o) }}/>)}</ol>
      <div className="choices">{choices.filter(c => order.filter(o => o === c).length < choices.filter(x => x === c).length).map((c, k) =>
        <button key={`${c}-${k}`} type="button" className="choice" disabled={verdict !== null} onClick={() => setOrder(o => [...o, c])} dangerouslySetInnerHTML={{ __html: renderInline(c) }}/>)}</div>
      <div className="inline"><button type="button" className="btn soft" disabled={verdict !== null || !order.length} onClick={() => setOrder([])}>다시 고르기</button>
        <button type="button" className="btn primary" disabled={verdict !== null || order.length !== choices.length} onClick={() => decide(grade(q, order))}>확인</button></div>
    </div>}
    {selfMark && verdict === null && (!shown
      ? <button type="button" className="btn primary" onClick={() => setShown(true)}>{q.type === 'essay' ? '모범답안 보기' : '정답 보기'}</button>
      : <div className="inline"><span className="muted">스스로 채점:</span><button type="button" className="btn primary" onClick={() => decide(true)}><Check size={16}/> 맞음</button><button type="button" className="btn soft" onClick={() => decide(false)}><X size={16}/> 틀림</button></div>)}
    {(verdict !== null || shown) && <div className={`feedback ${verdict === null ? '' : verdict ? 'ok' : 'bad'}`}>
      {verdict !== null && !selfMark && <b>{verdict ? '정답' : '오답'}</b>}
      <div><span className="muted">정답</span> <span dangerouslySetInnerHTML={{ __html: renderNote(answerText) }}/></div>
      {alsoOk.length > 0 && <small className="muted">같이 인정: {alsoOk.join(', ')}</small>}
      {q.explain && <div className="explain" dangerouslySetInnerHTML={{ __html: renderNote(q.explain) }}/>}
      {note && <button type="button" className="text-link" onClick={() => open({ app: 'folder', subject: item.subject, note: note.id })}>근거 노트: {note.title}</button>}
    </div>}
    {verdict !== null && <div className="inline">
      <button type="button" className="btn primary" autoFocus onClick={() => { onDone(verdict); onNext(); }}>다음</button>
      {verdict === false && (q.type === 'short' || q.type === 'cloze') && <button type="button" className="btn soft" onClick={() => setVerdict(true)}>표기만 달라요 · 맞음 처리</button>}
    </div>}
  </div>;
}
