import { Monitor, CalendarDays, Clock3, FolderKanban, FolderOpen, GraduationCap, LayoutGrid, LogOut, Moon, Settings2, SquareStack, Sun } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import type { Session } from '@supabase/supabase-js';
import { openAccountClient, type AccountClient } from '../account/client';
import { AccountFrame, SignIn } from '../account/SignIn';
import { accountSource } from '../account/source';
import { BoardSync } from '../account/sync';
import { content } from '../content';
import { presetBoard, blankBoard, demoBoard, isIB, loadBoard, localDay, profileLabel, sessionLabel, storageKey, type Board, type Task } from './model';
import { BoardContext, type BoardMode } from './store';
import './board.css';

const nav = [[Monitor, '바탕화면', '/'], [LayoutGrid, '홈', '/board'], [Clock3, '지금 할 일', '/now'], [FolderOpen, '과목', '/subjects'], [FolderKanban, '프로젝트', '/projects'], [Settings2, '설정', '/settings']] as const;
const themeKey = 'dpboard:theme:v1';
const legacyClaimed = 'dpboard:legacy-copied:v1';
const trialKey = 'dpboard:trial-mode:v1';
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
function subscribeToColorScheme(onChange: () => void) {
  prefersDark.addEventListener('change', onChange);
  return () => prefersDark.removeEventListener('change', onChange);
}
function withDeviceTheme(board: Board): Board {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'dark' || saved === 'light' || saved === 'system') return { ...board, theme: saved };
  } catch { /* The demo still works without browser storage. */ }
  return board;
}

type AuthState = { status: 'loading' | 'unavailable' | 'unconfigured' | 'mail-pending' } | { status: 'ready'; client: AccountClient; session: Session | null };

export default function Shell() {
  const loc = useLocation();
  const query = new URLSearchParams(loc.search);
  const requested = query.get('demo') === '1' ? 'demo' : query.get('local') === '1' ? 'local' : null;
  const [trial, setTrial] = useState<'demo' | 'local' | null>(() => {
    if (loc.pathname === '/login' || requested) return loc.pathname === '/login' ? null : requested;
    try { const stored = sessionStorage.getItem(trialKey); if (stored === 'demo' || stored === 'local') return stored; }
    catch { /* Trial routes also work without browser storage. */ }
    return null;
  });
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' });
  const [retry, setRetry] = useState(0);
  const [legacy] = useState(loadBoard);
  useEffect(() => {
    if (loc.pathname !== '/login' && !requested) return;
    const next = loc.pathname === '/login' ? null : requested;
    setTrial(next);
    try { if (next) sessionStorage.setItem(trialKey, next); else sessionStorage.removeItem(trialKey); }
    catch { /* No personal records are kept in the trial mode flag. */ }
  }, [loc.pathname, requested]);
  useEffect(() => {
    const controller = new AbortController();
    let unsubscribe: (() => void) | undefined;
    void openAccountClient(controller.signal).then(client => {
      if (controller.signal.aborted) return;
      if (!client) { setAuth({ status: 'unconfigured' }); return; }
      if (client === 'mail-pending') { setAuth({ status: 'mail-pending' }); return; }
      const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
        if (!controller.signal.aborted) setAuth({ status: 'ready', client, session });
      });
      unsubscribe = () => subscription.unsubscribe();
    }).catch(() => { if (!controller.signal.aborted) setAuth({ status: 'unavailable' }); });
    return () => { controller.abort(); unsubscribe?.(); };
  }, [retry]);

  if (auth.status === 'ready' && auth.session) {
    if (loc.pathname === '/login') return <Navigate to="/" replace/>;
    if (requested) return <Navigate to="/board" replace/>;
    return <AccountWorkspace key={auth.session.user.id} client={auth.client} user={auth.session.user} legacy={legacy.board}/>;
  }
  const trialMode = loc.pathname === '/login' ? null : requested ?? trial;
  if (trialMode === 'demo') return loc.pathname === '/setup' ? <Navigate to="/login" replace/> : <DemoWorkspace/>;
  if (auth.status === 'unconfigured' || auth.status === 'mail-pending' || auth.status === 'unavailable') return <LocalWorkspace initial={legacy.board ?? presetBoard()}/>;
  if (auth.status === 'ready') return <SignIn client={auth.client}/>;
  return <AccountFrame><h2 id="access-title">이메일로 시작하기</h2>
    {auth.status === 'loading' ? <p className="muted" role="status">로그인 상태를 확인하는 중…</p> : auth.status === 'unavailable' ? <>
      <p role="alert">로그인 화면을 불러오지 못했어요. 연결을 확인해 주세요.</p>
      <button type="button" className="btn soft" onClick={() => { setAuth({ status: 'loading' }); setRetry(n => n + 1); }}>다시 불러오기</button>
    </> : <>
      <p className="muted">{auth.status === 'mail-pending' ? '계정 저장은 연결됐어요. 인증 메일 설정이 끝나면 이메일로 로그인할 수 있어요.' : '아직 이메일 로그인이 연결되지 않았어요. 지금은 가상 작업판을 둘러볼 수 있어요.'}</p>
      {legacy.board && <Link className="btn soft" to="/board?local=1">이 브라우저의 기존 작업판 열기</Link>}
      {legacy.error && <p className="notice" role="alert">{legacy.error}</p>}
    </>}
    <Link className="btn primary" to="/board?demo=1">가상 작업판 둘러보기</Link>
  </AccountFrame>;
}

function DemoWorkspace() {
  const [data, setData] = useState(() => withDeviceTheme(demoBoard()));
  return <BoardFrame mode="demo" personal={null} data={data} update={setData} savePersonal={() => {}}>
    <div className="demo-bar"><span><b>가상 작업판</b><span className="demo-explainer">실제 기록이 아니며 과제 변경은 저장되지 않아요.</span></span><Link to="/login" className="btn soft">이메일로 시작하기</Link></div>
  </BoardFrame>;
}

function LocalWorkspace({ initial }: { initial: Board }) {
  const [starting] = useState(() => withDeviceTheme(loadBoard().board ?? initial));
  const [data, setData] = useState(starting);
  const [error, setError] = useState('');
  useEffect(() => {
    if (data === starting) return;
    try { localStorage.setItem(storageKey, JSON.stringify(data)); setError(''); }
    catch { setError('이 브라우저에 변경사항을 저장하지 못했어요. 페이지를 닫으면 사라질 수 있어요.'); }
  }, [data, starting]);
  return <BoardFrame mode="local" personal={data} data={data} update={setData} savePersonal={setData}>
    <div className="demo-bar"><span><b>이 기기에 저장</b><span className="demo-explainer">계정 동기화를 연결하기 전까지 이 기기에만 저장돼요. 설정에서 백업할 수 있어요.</span></span></div>
    {error && <p className="notice" role="alert">{error}</p>}
  </BoardFrame>;
}

function AccountWorkspace({ client, user, legacy }: { client: AccountClient; user: Session['user']; legacy: Board | null }) {
  const navigate = useNavigate();
  const [sync] = useState(() => new BoardSync(accountSource(client, user.id)));
  const [fallback, setFallback] = useState(() => withDeviceTheme(blankBoard()));
  const state = useSyncExternalStore(sync.subscribe, sync.get);
  const [claimed, setClaimed] = useState(() => { try { return localStorage.getItem(legacyClaimed) === '1'; } catch { return false; } });
  const [leaving, setLeaving] = useState(false);
  // 계정에 작업판이 아직 없으면(첫 로그인) 이 기기의 작업판, 없으면 DP 2년차 기본 작업판으로 시작한다.
  useEffect(() => {
    if (state.status !== 'saved' || state.board) return;
    sync.replace(withDeviceTheme(loadBoard().board ?? presetBoard()), () => { try { localStorage.setItem(legacyClaimed, '1'); } catch { /* 원본은 그대로 */ } setClaimed(true); });
  }, [state.status, state.board, sync]);
  const [logoutError, setLogoutError] = useState('');

  useEffect(() => {
    const stop = sync.start();
    const visible = () => { if (!document.hidden) void sync.refresh(); };
    window.addEventListener('online', sync.retry);
    document.addEventListener('visibilitychange', visible);
    return () => { stop(); window.removeEventListener('online', sync.retry); document.removeEventListener('visibilitychange', visible); };
  }, [sync]);
  useEffect(() => {
    if (!state.dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state.dirty]);

  async function logout() {
    if (state.status === 'saving' || (state.dirty && !window.confirm('아직 저장하지 못한 변경이 있어요. 변경을 남기지 않고 로그아웃할까요?'))) return;
    setLeaving(true); setLogoutError('');
    try {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      navigate('/login', { replace: true });
    } catch { setLogoutError('로그아웃하지 못했어요. 연결을 확인하고 다시 시도해 주세요.'); setLeaving(false); }
  }

  const logoutButton = <button type="button" className="btn soft" disabled={leaving || state.status === 'saving'} onClick={() => void logout()}><LogOut size={17} aria-hidden="true"/>{leaving ? '로그아웃하는 중…' : '로그아웃'}</button>;
  if (state.status === 'loading' || state.status === 'load-error') return <AccountFrame><h2 id="access-title">내 작업판 열기</h2>
    {state.status === 'loading' ? <p role="status">계정에 저장된 작업판을 불러오는 중…</p> : <>
      <p role="alert">작업판을 불러오지 못했어요. 기록을 덮어쓰지 않았어요.</p>
      <button type="button" className="btn primary" onClick={sync.retry}>다시 불러오기</button>
    </>}{logoutButton}{logoutError && <p role="alert">{logoutError}</p>}
  </AccountFrame>;

  const statusText = state.status === 'saved' ? (state.board ? '계정에 저장됨' : '새 작업판') : state.status === 'saving' ? '계정에 저장하는 중…' : '저장되지 않은 변경 있음';
  return <BoardFrame mode="account" personal={state.board} data={state.board ?? fallback} savePersonal={board => sync.replace(board)} update={state.board ? fn => sync.edit(fn) : setFallback}>
    <div className="account-strip">
      <div className="account-strip-top"><div><strong>{user.email ?? '내 계정'}</strong><small role="status">{statusText}</small></div>{logoutButton}</div>
      {logoutError && <p className="notice" role="alert">{logoutError}</p>}
      {state.status === 'save-error' && <div className="account-notice"><p role="alert">{state.limitReached ? '작업판이 너무 커서 저장하지 못했어요. 필요 없는 기록을 정리한 뒤 다시 저장해 주세요.' : '계정에 저장하지 못했어요. 이 화면을 닫기 전에 연결을 확인하고 다시 저장해 주세요.'}</p><div><button type="button" className="btn soft" onClick={sync.retry}>다시 저장</button></div></div>}
      {state.status === 'conflict' && <div className="account-notice"><p role="alert">다른 탭이나 기기에서 먼저 저장했어요. 지금 화면의 변경은 아직 저장하지 않았어요.</p><div className="inline">
        <button type="button" className="btn soft" onClick={() => { if (window.confirm('이 화면에서 저장하지 못한 변경을 버리고 계정의 최신 작업판을 불러올까요?')) void sync.refresh(true); }}>최신 작업판 불러오기</button>
        {state.canReplaceRemote && <button type="button" className="btn danger" onClick={() => { if (window.confirm('계정에 먼저 저장된 작업판을 지금 화면의 작업판으로 바꿀까요? 다른 기기에서 한 변경이 사라질 수 있어요.')) void sync.replaceRemote(); }}>내 화면으로 덮어쓰기</button>}
      </div></div>}
    </div>
    {!state.board && legacy && !claimed && <section className="account-notice account-import" aria-labelledby="bring-title">
      <h2 id="bring-title">이 브라우저에 기존 작업판이 있어요</h2><p>본인의 기록이라면 이 계정으로 복사할 수 있어요. 브라우저에 남아 있는 원본은 지우지 않아요.</p>
      <div><button className="btn soft" type="button" onClick={() => {
        if (!window.confirm('이 브라우저의 작업판이 본인 기록인가요? 확인하면 지금 로그인한 계정에 복사해요.')) return;
        const board = loadBoard().board;
        if (board) sync.replace(board, () => { try { localStorage.setItem(legacyClaimed, '1'); } catch { /* The original remains unchanged. */ } setClaimed(true); });
      }}>기존 작업판 가져오기</button></div>
    </section>}
  </BoardFrame>;
}

function BoardFrame({ mode, data, personal, update, savePersonal, children }: {
  mode: BoardMode; data: Board; personal: Board | null; update: (fn: (old: Board) => Board) => void; savePersonal: (board: Board) => void; children: ReactNode;
}) {
  const [today, setToday] = useState(localDay);
  const loc = useLocation();
  const main = useRef<HTMLElement>(null);
  const lastPath = useRef(loc.pathname);
  useEffect(() => {
    const timer = window.setInterval(() => setToday(localDay()), 15000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => { if (lastPath.current !== loc.pathname) { lastPath.current = loc.pathname; main.current?.focus({ preventScroll: true }); } }, [loc.pathname]);
  const onboarding = !personal && mode !== 'demo';
  const systemDark = useSyncExternalStore(subscribeToColorScheme, () => prefersDark.matches);
  const dark = data.theme === 'dark' || (data.theme === 'system' && systemDark);
  const modeLabel = dark ? '라이트 모드' : '다크 모드';
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#131a28' : '#ffffff');
  }, [dark]);
  useEffect(() => {
    if (mode === 'account') return;
    try { localStorage.setItem(themeKey, data.theme); } catch { /* A blocked store must not stop the toggle. */ }
  }, [mode, data.theme]);
  const updateTask = (id: string, fn: (task: Task) => Task) => update(old => ({ ...old, tasks: old.tasks.map(t => {
    if (t.id !== id) return t;
    const next = fn(t);
    const done = next.stages.length > 0 && next.stages.every(s => s.done);
    return { ...next, completed: done ? next.completed ?? localDay() : null };
  }) }));
  if (onboarding && !['/board', '/setup'].includes(loc.pathname)) return <Navigate to="/board" replace/>;
  return <BoardContext.Provider value={{ data, personal, mode, today, update, savePersonal, updateTask }}>
    <div className="board-app" data-theme={dark ? 'dark' : 'light'} data-font={data.fontScale}>
      <a className="skip-link" href="#main-content">본문으로 건너뛰기</a>
      <aside className="rail">
        <div className="rail-brand">
          <Link className="brand" to="/board"><span><SquareStack size={22} aria-hidden="true"/></span><div><strong translate="no">{content.title}</strong><small>개인 작업판</small></div></Link>
          <button type="button" className="btn icon mode-toggle" aria-label={`${modeLabel}로 전환`} title={`${modeLabel}로 전환`} onClick={() => update(b => ({ ...b, theme: dark ? 'light' : 'dark' }))}>
            {dark ? <Sun size={19} aria-hidden="true"/> : <Moon size={19} aria-hidden="true"/>}<span>{modeLabel}</span>
          </button>
        </div>
        {!onboarding && <nav aria-label="작업판 메뉴">{nav.map(([Icon, name, path]) => <NavLink key={path} to={path} end><Icon size={20} aria-hidden="true"/>{name}</NavLink>)}</nav>}
        {!onboarding && <div className="rail-note"><span className="session-icon">{isIB(data) ? <CalendarDays size={17} aria-hidden="true"/> : <GraduationCap size={17} aria-hidden="true"/>}</span><div><small>{isIB(data) ? '시험 세션' : '내 학년과 과정'}</small><strong>{isIB(data) ? sessionLabel(data.session) : profileLabel(data)}</strong></div></div>}
      </aside>
      <main ref={main} tabIndex={-1} className="board-main" id="main-content">
        {children}
        <Outlet />
      </main>
    </div>
  </BoardContext.Provider>;
}
