import { useEffect, useMemo, useRef, useState } from 'react';
import { useDesktop } from '../Desktop';
import { useStudy, study } from '../../study/store';
import { renderNote } from '../../study/render';
import { quizModes, type QuizMode } from '../../study/quiz';
import { folderName } from '../subjects';

export function FolderApp({ subject, focusNote }: { subject: string; focusNote?: string }) {
  const s = useStudy();
  const { open } = useDesktop();
  const packs = s.packs.filter(p => p.subject === subject);
  const units = useMemo(() => packs.flatMap(p => p.units.map(u => ({ ...u, pack: p.id, packTitle: p.title }))), [packs]);
  const startUnit = focusNote ? units.find(u => packs.find(p => p.id === u.pack)?.notes.some(n => n.id === focusNote && n.unit === u.id)) : undefined;
  const [sel, setSel] = useState<string | null>(startUnit ? `${startUnit.pack}/${startUnit.id}` : null);
  const [count, setCount] = useState(10);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => { if (startUnit) setSel(`${startUnit.pack}/${startUnit.id}`); }, [focusNote]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (focusNote) body.current?.querySelector(`[data-note="${CSS.escape(focusNote)}"]`)?.scrollIntoView({ block: 'start' }); }, [focusNote, sel]);

  if (!s.ready) return <p className="muted pad">불러오는 중…</p>;
  if (!packs.length) return <div className="pad empty">
    <h3>{folderName(subject)} 자료가 아직 없어요</h3>
    <p className="muted">자료를 Claude에게 주고 '자료 팩'으로 만들어 달라고 한 뒤, 설정 창에서 가져오세요. 팩의 subject 값을 <code>{subject}</code>로 두면 이 폴더에 들어와요.</p>
    <button type="button" className="btn primary" onClick={() => open({ app: 'settings' })}>설정에서 팩 가져오기</button>
  </div>;

  const current = sel ? units.find(u => `${u.pack}/${u.id}` === sel) : undefined;
  const pack = current ? packs.find(p => p.id === current.pack)! : undefined;
  const notes = pack && current ? pack.notes.filter(n => n.unit === current.id) : [];
  const today = study.today();
  const qsOf = (filter: (packId: string, unit: string) => boolean) => packs.flatMap(p => p.questions.filter(q => !q.archived && filter(p.id, q.unit)).map(q => ({ pack: p.id, q })));
  const scoped = current ? qsOf((p, u) => p === current.pack && u === current.id) : qsOf(() => true);
  const due = scoped.filter(({ pack, q }) => { const pr = s.progress[`${pack}/${q.id}`]; return !pr || pr.due <= today; }).length;
  const weak = scoped.filter(({ pack, q }) => (s.progress[`${pack}/${q.id}`]?.wrong ?? 0) > 0).length;
  const scopeTitle = current ? `${folderName(subject)} · ${current.title}` : folderName(subject);
  const start = (mode: QuizMode) => open({ app: 'quiz', req: { title: `${scopeTitle} (${quizModes[mode]})`, mode, count, subject, pack: current?.pack, unit: current?.id } });

  return <div className="folder">
    <nav className="folder-side" aria-label="단원">
      <button type="button" className={!sel ? 'on' : ''} onClick={() => setSel(null)}>전체 개요</button>
      {packs.map(p => <div key={p.id}><small className="muted">{p.title}</small>
        {p.units.map(u => { const k = `${p.id}/${u.id}`; const n = p.questions.filter(q => !q.archived && q.unit === u.id).length;
          return <button key={k} type="button" className={sel === k ? 'on' : ''} onClick={() => setSel(k)}>{u.title}<em>{n}</em></button>; })}
      </div>)}
    </nav>
    <div className="folder-main" ref={body}>
      <div className="quiz-bar">
        <span><b>{scopeTitle}</b> · {scoped.length}문제 · 복습 {due} · 약점 {weak}</span>
        <label className="count">문항 수<select value={count} onChange={e => setCount(Number(e.target.value))}>{[5, 10, 20, 40].map(n => <option key={n}>{n}</option>)}</select></label>
        <div className="inline">
          <button type="button" className="btn primary" disabled={!scoped.length} onClick={() => start('random')}>랜덤 퀴즈</button>
          <button type="button" className="btn soft" disabled={!due} onClick={() => start('due')}>복습할 것</button>
          <button type="button" className="btn soft" disabled={!weak} onClick={() => start('weak')}>약점</button>
        </div>
      </div>
      {!current ? <div className="overview">
        {units.map(u => { const p = packs.find(x => x.id === u.pack)!; const ns = p.notes.filter(n => n.unit === u.id);
          return <button key={`${u.pack}/${u.id}`} type="button" className="unit-card" onClick={() => setSel(`${u.pack}/${u.id}`)}>
            <b>{u.title}</b><span className="muted">노트 {ns.length} · 문제 {p.questions.filter(q => !q.archived && q.unit === u.id).length}</span>
            <small className="muted">{ns.slice(0, 4).map(n => n.title).join(' · ')}</small>
          </button>; })}
      </div> : notes.length ? notes.map(n => <article key={n.id} data-note={n.id} className={`note${n.id === focusNote ? ' focus' : ''}`}>
        <h3>{n.title}</h3>
        <div className="note-body" dangerouslySetInnerHTML={{ __html: renderNote(n.body) }}/>
      </article>) : <p className="muted">이 단원에는 노트가 없어요.</p>}
    </div>
  </div>;
}
