import { Download, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { useStudy, study, syncNow } from '../../study/store';
import { useAccount } from '../../account/useAccount';
import { useNavigate } from 'react-router';
import { folderName } from '../subjects';

type Msg = { ok: boolean; text: string; errors?: string[] };

export function SettingsApp() {
  const s = useStudy();
  const acct = useAccount();
  const navigate = useNavigate();
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState<Msg | null>(null);

  function importText(text: string, label: string) {
    let raw: unknown;
    try { raw = JSON.parse(text); } catch { setMsg({ ok: false, text: `${label}: JSON을 읽지 못했어요. 괄호·쉼표를 확인해 주세요.` }); return; }
    const list = Array.isArray(raw) ? raw : [raw];
    const done: string[] = []; const errors: string[] = [];
    for (const one of list) { const r = study.importPack(one); if (r.ok) done.push(`${r.title}(${r.count}문제)`); else errors.push(...r.errors); }
    setMsg(errors.length ? { ok: false, text: `${label}: ${done.length ? `${done.join(', ')} 가져옴. ` : ''}가져오지 못한 부분이 있어요.`, errors: errors.slice(0, 20) } : { ok: true, text: `${done.join(', ')} 가져왔어요.` });
  }
  async function onFiles(e: ChangeEvent<HTMLInputElement>) {
    for (const f of [...(e.target.files ?? [])]) importText(await f.text(), f.name);
    e.target.value = '';
  }
  async function loadSample() {
    try { const r = await fetch('./packs/sample-physics.json'); importText(await r.text(), '예시 팩'); }
    catch { setMsg({ ok: false, text: '예시 팩을 불러오지 못했어요.' }); }
  }
  function backup() {
    const blob = new Blob([study.exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `공부데스크-백업-${study.today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function restore(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f || !window.confirm('백업 파일의 기록을 지금 기기 기록과 합칠까요? 지워지는 기록은 없어요.')) return;
    const err = study.importAll(await f.text());
    setMsg(err ? { ok: false, text: err } : { ok: true, text: '백업을 합쳤어요.' });
  }

  return <div className="pad settings">
    <section><h4>계정·동기화</h4>
      {acct.status === 'ready' ? acct.session ? <>
        <p className="small">{acct.session.user.email} 로그인됨 · {s.sync === 'synced' ? `마지막 동기화 ${new Date(s.syncedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}` : s.sync === 'syncing' ? '동기화 중…' : s.sync === 'offline' ? '오프라인이에요. 연결되면 자동으로 맞춰요.' : s.sync === 'error' ? '동기화하지 못했어요. 다시 시도해 주세요.' : ''}</p>
        <p className="muted small">자료 팩·퀴즈 진도·오답·타이머·과제 보드가 같은 계정으로 로그인한 휴대폰·태블릿·노트북에 이어져요.</p>
        <div className="inline wrap"><button type="button" className="btn soft" onClick={() => void syncNow()}>지금 동기화</button>
          <button type="button" className="btn soft" onClick={() => void acct.client.auth.signOut({ scope: 'local' })}>이 기기에서 로그아웃</button></div>
      </> : <>
        <p className="muted small">로그인하지 않으면 이 기기에만 저장돼요.</p>
        <button type="button" className="btn primary" onClick={() => navigate('/login')}>로그인</button>
      </> : <p className="muted small">{acct.status === 'loading' ? '확인 중…' : '계정 동기화가 아직 연결되지 않았어요. 지금은 이 기기에만 저장돼요.'}</p>}
    </section>
    <section><h4>자료 팩 가져오기</h4>
      <p className="muted small">Claude가 만들어 준 .json 팩 파일을 고르거나 내용을 붙여 넣으세요. 같은 팩을 다시 가져오면 내용만 바뀌고 풀이 기록은 남아요.</p>
      <div className="inline wrap"><label className="btn primary file-btn"><Upload size={16}/> 파일 고르기<input type="file" accept=".json,application/json" multiple onChange={onFiles}/></label>
        <button type="button" className="btn soft" onClick={() => void loadSample()}>예시 팩(물리) 넣기</button></div>
      <textarea rows={4} value={paste} onChange={e => setPaste(e.target.value)} placeholder='{"format":"studypack","version":1, ...}' aria-label="팩 JSON 붙여넣기"/>
      <button type="button" className="btn soft" disabled={!paste.trim()} onClick={() => { importText(paste, '붙여넣기'); setPaste(''); }}>붙여넣은 팩 가져오기</button>
      {msg && <div className={`notice ${msg.ok ? 'ok' : ''}`} role={msg.ok ? 'status' : 'alert'}><p>{msg.text}</p>{msg.errors && <ul>{msg.errors.map(e => <li key={e}>{e}</li>)}</ul>}</div>}
    </section>
    <section><h4>가져온 팩</h4>
      {s.packs.length ? <ul className="pack-list">{s.packs.map(p => <li key={p.id}><span><b>{p.title}</b><small className="muted">{folderName(p.subject)} · 노트 {p.notes.length} · 문제 {p.questions.filter(q => !q.archived).length}</small></span>
        <button type="button" className="btn icon danger" aria-label={`${p.title} 삭제`} onClick={() => window.confirm(`'${p.title}' 팩을 지울까요? 풀이 기록은 남아 있어 다시 가져오면 이어져요.`) && study.removePack(p.id)}><Trash2 size={16}/></button></li>)}</ul>
        : <p className="muted">아직 없어요.</p>}
    </section>
    <section><h4>백업</h4>
      <p className="muted small">공부 기록은 이 기기에 저장돼요. 다른 기기로 옮기거나 보관하려면 백업 파일을 쓰세요.</p>
      <div className="inline wrap"><button type="button" className="btn soft" onClick={backup}><Download size={16}/> 백업 내려받기</button>
        <label className="btn soft file-btn"><Upload size={16}/> 백업 복원<input type="file" accept=".json" onChange={restore}/></label></div>
    </section>
  </div>;
}
