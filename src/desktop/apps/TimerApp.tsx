import { Play, Square } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStudy, study } from '../../study/store';
import { addDays } from '../../study/schedule';
import { folders, folderName } from '../subjects';

const KEY = 'study:timer:v1';
type Running = { subject: string; start: number };
const load = (): Running | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };
const save = (r: Running | null) => { try { r ? localStorage.setItem(KEY, JSON.stringify(r)) : localStorage.removeItem(KEY); } catch { /* 메모리로만 동작 */ } };

/** 타이머는 시작 시각을 기기에 저장하므로 창을 닫거나 새로고침해도 계속 잰다. */
export function TimerApp() {
  const s = useStudy();
  const [run, setRun] = useState<Running | null>(load);
  const [subject, setSubject] = useState(run?.subject ?? folders[0].id);
  const [, tick] = useState(0);
  useEffect(() => { if (!run) return; const t = setInterval(() => tick(n => n + 1), 1000); return () => clearInterval(t); }, [run]);
  const elapsed = run ? Math.floor((Date.now() - run.start) / 1000) : 0;
  const hms = `${String(Math.floor(elapsed / 3600)).padStart(2, '0')}:${String(Math.floor(elapsed / 60) % 60).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  function toggle() {
    if (run) { study.addSession(run.subject, elapsed / 60); setRun(null); save(null); }
    else { const r = { subject, start: Date.now() }; setRun(r); save(r); }
  }

  const today = study.today();
  const days = Array.from({ length: 7 }, (_, k) => addDays(today, k - 6));
  const week = s.sessions.filter(x => x.date >= days[0]);
  const bySubject = [...new Set(week.map(x => x.subject))].map(sub => ({ sub, min: week.filter(x => x.subject === sub).reduce((n, x) => n + x.minutes, 0) })).sort((a, b) => b.min - a.min);
  const byDay = days.map(d => ({ d, min: week.filter(x => x.date === d).reduce((n, x) => n + x.minutes, 0) }));
  const maxDay = Math.max(60, ...byDay.map(x => x.min));
  const maxSub = Math.max(1, ...bySubject.map(x => x.min));

  return <div className="pad timer">
    <div className="timer-face"><span className="clock-big">{hms}</span>
      <div className="inline"><select value={run?.subject ?? subject} disabled={!!run} onChange={e => setSubject(e.target.value)} aria-label="과목">{folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
        <button type="button" className="btn primary" onClick={toggle}>{run ? <><Square size={16}/> 멈추고 기록</> : <><Play size={16}/> 시작</>}</button></div>
      {run && <p className="muted small">1분 미만은 기록하지 않아요.</p>}
    </div>
    <h4>최근 7일 (총 {week.reduce((n, x) => n + x.minutes, 0)}분)</h4>
    <div className="bars days">{byDay.map(({ d, min }) => <div key={d} title={`${d} ${min}분`}><span style={{ height: `${(min / maxDay) * 100}%` }}/><small>{d.slice(5).replace('-', '/')}</small><em>{min}</em></div>)}</div>
    <h4>과목별</h4>
    {bySubject.length ? <ul className="hbars">{bySubject.map(({ sub, min }) => <li key={sub}><span>{folderName(sub)}</span><i style={{ width: `${(min / maxSub) * 100}%` }}/><b>{min}분</b></li>)}</ul> : <p className="muted">이번 주 기록이 없어요.</p>}
  </div>;
}
