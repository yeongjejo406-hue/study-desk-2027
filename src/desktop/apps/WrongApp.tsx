import { useDesktop } from '../Desktop';
import { useStudy, pkey } from '../../study/store';
import { renderInline } from '../../study/render';
import { folderName } from '../subjects';

export function WrongApp() {
  const s = useStudy();
  const { open } = useDesktop();
  const rows = s.packs.flatMap(p => p.questions.filter(q => !q.archived && (s.progress[pkey(p.id, q.id)]?.wrong ?? 0) > 0)
    .map(q => ({ p, q, pr: s.progress[pkey(p.id, q.id)] })))
    .sort((a, b) => b.pr.wrong - a.pr.wrong || a.pr.box - b.pr.box);
  const subjects = [...new Set(rows.map(r => r.p.subject))];
  if (!rows.length) return <div className="pad empty"><h3>오답이 아직 없어요</h3><p className="muted">퀴즈에서 틀린 문제가 여기에 모이고, 많이 틀린 순서로 정렬돼요.</p></div>;
  return <div className="pad">
    <div className="inline wrap">
      <button type="button" className="btn primary" onClick={() => open({ app: 'quiz', req: { title: '오답 전체', mode: 'weak', count: 20, ids: rows.map(r => pkey(r.p.id, r.q.id)) } })}>오답 전체 다시 풀기</button>
      {subjects.map(sub => <button key={sub} type="button" className="btn soft" onClick={() => open({ app: 'quiz', req: { title: `오답 · ${folderName(sub)}`, mode: 'weak', count: 20, subject: sub } })}>{folderName(sub)}</button>)}
    </div>
    <table className="wrong-table">
      <thead><tr><th>과목</th><th>문제</th><th>틀림</th><th>맞힘</th><th>상자</th><th>다음 복습</th></tr></thead>
      <tbody>{rows.map(({ p, q, pr }) => <tr key={pkey(p.id, q.id)}>
        <td>{folderName(p.subject)}</td>
        <td><button type="button" className="text-link" onClick={() => open({ app: 'quiz', req: { title: '한 문제', mode: 'random', count: 1, ids: [pkey(p.id, q.id)] } })} dangerouslySetInnerHTML={{ __html: renderInline(q.prompt) }}/></td>
        <td>{pr.wrong}</td><td>{pr.right}</td><td>{pr.box}</td><td>{pr.due}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}
