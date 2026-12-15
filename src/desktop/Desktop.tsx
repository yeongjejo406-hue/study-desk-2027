import { BookOpenCheck, CalendarClock, Folder as FolderIcon, LayoutGrid, Moon, Settings2, Sun, Timer, Wrench, XCircle } from 'lucide-react';
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { InstallButton } from '../install/InstallApp';
import { useStudy, study } from '../study/store';
import { content } from '../content';
import { useAccount } from '../account/useAccount';
import { folders, folderName, ksatDate } from './subjects';
import { Window } from './Window';
import { FolderApp } from './apps/FolderApp';
import { QuizApp, type QuizRequest } from './apps/QuizApp';
import { WrongApp } from './apps/WrongApp';
import { TimerApp } from './apps/TimerApp';
import { DdayApp, daysUntil } from './apps/DdayApp';
import { ToolsApp } from './apps/ToolsApp';
import { SettingsApp } from './apps/SettingsApp';
import '../board/board.css';
import './desktop.css';

export type AppSpec =
  | { app: 'folder'; subject: string; note?: string }
  | { app: 'quiz'; req: QuizRequest }
  | { app: 'wrong' } | { app: 'timer' } | { app: 'dday' } | { app: 'tools' } | { app: 'settings' };
type Win = { id: number; spec: AppSpec; title: string; x: number; y: number; w: number; h: number; z: number; min: boolean; max: boolean };

const DesktopCtx = createContext<{ open: (spec: AppSpec) => void } | null>(null);
export const useDesktop = () => useContext(DesktopCtx)!;

const themeKey = 'dpboard:theme:v1';
const narrowQuery = window.matchMedia('(max-width: 767px)');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const sub = (q: MediaQueryList) => (cb: () => void) => { q.addEventListener('change', cb); return () => q.removeEventListener('change', cb); };

function titleOf(spec: AppSpec) {
  switch (spec.app) {
    case 'folder': return folderName(spec.subject);
    case 'quiz': return `퀴즈 · ${spec.req.title}`;
    case 'wrong': return '오답 노트';
    case 'timer': return '타이머·통계';
    case 'dday': return 'D-day';
    case 'tools': return '도구';
    case 'settings': return '설정·자료 팩';
  }
}
const sameWindow = (a: AppSpec, b: AppSpec) => a.app === b.app && a.app !== 'quiz' && (a.app !== 'folder' || a.subject === (b as { subject: string }).subject);

let nextId = 1;
const syncLabel = { off: '동기화 꺼짐', syncing: '동기화 중…', synced: '동기화됨', offline: '오프라인 · 연결되면 동기화', error: '동기화 실패 · 눌러서 확인' } as const;
export default function Desktop() {
  const navigate = useNavigate();
  const narrow = useSyncExternalStore(sub(narrowQuery), () => narrowQuery.matches);
  const systemDark = useSyncExternalStore(sub(darkQuery), () => darkQuery.matches);
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem(themeKey) ?? 'system'; } catch { return 'system'; } });
  const dark = theme === 'dark' || (theme === 'system' && systemDark);
  const [wins, setWins] = useState<Win[]>([]);
  const [now, setNow] = useState(() => new Date());
  const s = useStudy();
  const acct = useAccount();
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 20_000); return () => clearInterval(t); }, []);
  useEffect(() => { document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#131a28' : '#ffffff'); }, [dark]);

  const top = Math.max(0, ...wins.map(w => w.z));
  function open(spec: AppSpec) {
    setWins(ws => {
      const z = Math.max(0, ...ws.map(w => w.z)) + 1;
      const found = ws.find(w => sameWindow(w.spec, spec));
      if (found) return ws.map(w => w === found ? { ...w, spec, z, min: false } : w);
      const n = ws.length % 6;
      const big = spec.app === 'folder' || spec.app === 'quiz';
      return [...ws, { id: nextId++, spec, title: titleOf(spec), x: 120 + n * 32, y: 40 + n * 28, w: big ? 880 : 520, h: big ? 600 : 520, z, min: false, max: false }];
    });
  }
  const patch = (id: number, p: Partial<Win>) => setWins(ws => ws.map(w => w.id === id ? { ...w, ...p } : w));
  const focus = (id: number) => setWins(ws => ws.map(w => w.id === id ? { ...w, z: Math.max(0, ...ws.map(x => x.z)) + 1, min: false } : w));
  const close = (id: number) => setWins(ws => ws.filter(w => w.id !== id));
  function toggleTheme() {
    const next = dark ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem(themeKey, next); } catch { /* 저장이 막혀도 이번 화면에는 적용 */ }
  }

  const today = study.today();
  const dueCount = s.packs.reduce((n, p) => n + p.questions.filter(q => !q.archived && s.progress[`${p.id}/${q.id}`] && s.progress[`${p.id}/${q.id}`].due <= today).length, 0);
  const todayMin = s.sessions.filter(x => x.date === today).reduce((n, x) => n + x.minutes, 0);
  const counts = (id: string) => s.packs.filter(p => p.subject === id).reduce((n, p) => n + p.questions.filter(q => !q.archived).length, 0);
  const extra = [...new Set(s.packs.map(p => p.subject))].filter(id => !folders.some(f => f.id === id));
  const visible = narrow ? wins.filter(w => !w.min).sort((a, b) => b.z - a.z).slice(0, 1) : wins.filter(w => !w.min);

  const apps: [ReactNode, string, () => void][] = [
    [<LayoutGrid size={26}/>, '과제 보드', () => navigate('/board')],
    [<XCircle size={26}/>, '오답 노트', () => open({ app: 'wrong' })],
    [<Timer size={26}/>, '타이머', () => open({ app: 'timer' })],
    [<CalendarClock size={26}/>, 'D-day', () => open({ app: 'dday' })],
    [<Wrench size={26}/>, '도구', () => open({ app: 'tools' })],
    [<Settings2 size={26}/>, '설정', () => open({ app: 'settings' })],
  ];

  return <DesktopCtx.Provider value={{ open }}>
    <div className="board-app desk" data-theme={dark ? 'dark' : 'light'}>
      <main className="desk-surface" aria-label="바탕화면">
        <section className="desk-summary" aria-label="오늘 요약">
          <strong>{content.title}</strong>
          <span>수능 D-{daysUntil(ksatDate, today)}</span>
          <span>IB 시험 D-{daysUntil(s.settings.ibExam, today)}</span>
          <span>복습할 문제 {dueCount}개</span>
          <span>오늘 공부 {todayMin}분</span>
          {acct.status === 'ready' && (acct.session
            ? <button type="button" className={`sync-chip ${s.sync}`} onClick={() => open({ app: 'settings' })} title={acct.session.user.email ?? ''}>{syncLabel[s.sync]}</button>
            : <button type="button" className="sync-chip off" onClick={() => navigate('/login')}>로그인하면 기기 간 동기화</button>)}
        </section>
        <h2 className="desk-label">과목</h2>
        <div className="desk-grid">
          {[...folders, ...extra.map(id => ({ id, name: id, tag: '기타', hue: 0 }))].map(f =>
            <button key={f.id} type="button" className="desk-icon" onClick={() => open({ app: 'folder', subject: f.id })}>
              <span className="desk-glyph fold" style={{ '--hue': f.hue } as React.CSSProperties}><FolderIcon size={30} aria-hidden="true"/><em>{f.tag}</em></span>
              <span className="desk-name">{f.name}</span>
              <small>{s.ready ? `${counts(f.id)}문제` : ''}</small>
            </button>)}
        </div>
        <h2 className="desk-label">앱</h2>
        <div className="desk-grid">
          {apps.map(([icon, name, act]) => <button key={name} type="button" className="desk-icon" onClick={act}>
            <span className="desk-glyph app" aria-hidden="true">{icon}</span><span className="desk-name">{name}</span>
          </button>)}
        </div>
      </main>
      {visible.map(w => <Window key={w.id} title={w.title} narrow={narrow} active={w.z === top}
        frame={{ x: w.x, y: w.y, w: w.w, h: w.h, max: w.max }} z={w.z}
        onFocus={() => focus(w.id)} onMove={(x, y) => patch(w.id, { x, y })} onResize={(ww, hh) => patch(w.id, { w: ww, h: hh })}
        onMin={() => patch(w.id, { min: true })} onMax={() => patch(w.id, { max: !w.max })} onClose={() => close(w.id)}>
        <AppBody spec={w.spec}/>
      </Window>)}
      <footer className="taskbar">
        <button type="button" className="task-start" onClick={() => setWins(ws => ws.map(w => ({ ...w, min: true })))} title="창 모두 내리기"><BookOpenCheck size={19} aria-hidden="true"/><span>바탕화면</span></button>
        <div className="task-wins">{wins.map(w => <button key={w.id} type="button" className={w.z === top && !w.min ? 'on' : ''} onClick={() => w.z === top && !w.min ? patch(w.id, { min: true }) : focus(w.id)}>{w.title}</button>)}</div>
        <InstallButton/>
        <button type="button" className="btn icon" onClick={toggleTheme} aria-label={dark ? '라이트 모드로 전환' : '다크 모드로 전환'}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
        <time className="task-clock">{now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</time>
      </footer>
    </div>
  </DesktopCtx.Provider>;
}

function AppBody({ spec }: { spec: AppSpec }) {
  switch (spec.app) {
    case 'folder': return <FolderApp subject={spec.subject} focusNote={spec.note}/>;
    case 'quiz': return <QuizApp req={spec.req}/>;
    case 'wrong': return <WrongApp/>;
    case 'timer': return <TimerApp/>;
    case 'dday': return <DdayApp/>;
    case 'tools': return <ToolsApp/>;
    case 'settings': return <SettingsApp/>;
  }
}
