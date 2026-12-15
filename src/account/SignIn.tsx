import { ArrowRight, CalendarDays, Check, Clock3, SquareStack } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { content } from '../content';
import { InstallButton } from '../install/InstallApp';
import type { AccountClient } from './client';
import './account.css';

export function AccountFrame({ children }: { children: ReactNode }) {
  return <div className="board-app access-page">
    <a className="skip-link" href="#access-main">본문으로 건너뛰기</a>
    <header className="access-header"><Link className="brand" to="/"><span><SquareStack size={22} aria-hidden="true"/></span><div><strong translate="no">{content.title}</strong><small>개인 작업판</small></div></Link><InstallButton/></header>
    <main id="access-main" className="access-layout">
      <div className="access-intro"><h1>공부 데스크</h1><p>과목 자료·퀴즈 기록·과제 보드를 휴대폰, 태블릿, 노트북에서 이어서 써요.</p>
        <div className="access-sample" aria-hidden="true"><div><span>내 작업판 미리보기</span><span>예시</span></div>
          <p><Check size={17}/> 수학 연습문제 풀기</p><p><CalendarDays size={17}/> 과학 탐구 초안 제출 <small>내일 마감</small></p><p><Clock3 size={17}/> 지금 30분 쓸 수 있어요</p>
        </div>
      </div>
      <section className="panel access-panel" aria-labelledby="access-title">{children}</section>
    </main>
  </div>;
}

export function SignIn({ client }: { client: AccountClient }) {
  const [useCode, setUseCode] = useState(false);
  if (!useCode) return <PasswordSignIn client={client} onCode={() => setUseCode(true)}/>;
  return <CodeSignIn client={client}/>;
}

// 혼자 쓰는 앱: Supabase 대시보드에서 만든 계정(이메일+비밀번호)으로 로그인한다. 메일 설정이 필요 없다.
function PasswordSignIn({ client, onCode }: { client: AccountClient; onCode: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setError(error.status === 429 ? '시도가 많아요. 잠시 뒤 다시 해 주세요.' : '이메일이나 비밀번호가 맞지 않아요.');
    } catch { setError('연결을 확인하고 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  return <AccountFrame><h2 id="access-title">로그인</h2>
    <p className="muted">한 번 로그인하면 이 기기에서는 계속 유지돼요. 휴대폰·태블릿·노트북에서 같은 계정으로 로그인하면 기록이 이어져요.</p>
    <form onSubmit={submit}>
      <label htmlFor="pw-email">이메일<input id="pw-email" type="email" autoComplete="email" autoCapitalize="none" required value={email} onChange={e => { setEmail(e.target.value); setError(''); }}/></label>
      <label htmlFor="pw-pass">비밀번호<input id="pw-pass" type={show ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={password} onChange={e => { setPassword(e.target.value); setError(''); }}/></label>
      <label className="inline small"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)}/> 비밀번호 보기</label>
      <button className="btn primary" type="submit" disabled={busy}>{busy ? '확인하는 중…' : '로그인'}</button>
    </form>
    {error && <p className="review-error" role="alert">{error}</p>}
    <button type="button" className="btn back" onClick={onCode}>이메일 코드로 로그인</button>
  </AccountFrame>;
}

function CodeSignIn({ client }: { client: AccountClient }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [retryAt, setRetryAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!retryAt) return;
    const tick = () => setRemaining(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [retryAt]);
  useEffect(() => { if (sent) codeRef.current?.focus(); }, [sent]);

  async function send(address: string) {
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await client.auth.signInWithOtp({ email: address, options: { shouldCreateUser: true } });
      if (response.error) {
        if (response.error.status === 429) { setRetryAt(Date.now() + 60_000); setRemaining(60); setError('요청이 많아요. 잠시 기다렸다가 다시 보내 주세요.'); }
        else setError('인증 메일을 보내지 못했어요. 주소와 연결을 확인하고 다시 시도해 주세요.');
        return;
      }
      setSent(address); setCode(''); setMessage('인증 코드를 보냈어요. 받은편지함과 스팸함을 확인해 주세요.');
      setRetryAt(Date.now() + 60_000); setRemaining(60);
    } catch { setError('연결을 확인하고 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const { data, error } = await client.auth.verifyOtp({ email: sent, token: code, type: 'email' });
      if (error || !data.session) {
        setError(error?.status === 429 ? '시도 횟수가 많아요. 잠시 후 다시 시도해 주세요.' : '코드가 다르거나 만료됐어요. 메일을 확인하거나 새 코드를 받아 주세요.');
        codeRef.current?.focus();
      }
    } catch { setError('연결을 확인하고 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }

  return <AccountFrame><h2 id="access-title">{sent ? '메일의 코드를 입력해 주세요' : '이메일로 시작하기'}</h2>
    {sent ? <>
      <p className="muted access-address">받는 주소 <strong>{sent}</strong></p>
      <form onSubmit={verify}>
        <label htmlFor="access-code">인증 코드<input id="access-code" name="code" ref={codeRef} autoComplete="one-time-code" inputMode="numeric" required pattern="[0-9]{6,10}" maxLength={10} value={code} aria-describedby="access-code-hint" onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setError(''); }}/></label>
        <p id="access-code-hint" className="muted">메일에 적힌 숫자 코드를 입력해 주세요.</p>
        <button className="btn primary" type="submit" disabled={busy}>{busy ? '확인하는 중…' : '로그인'}</button>
      </form>
      <div className="access-actions" aria-label="메일이 오지 않나요?">
        <button type="button" className="btn back" disabled={busy || remaining > 0} onClick={() => void send(sent)}>{remaining ? `코드 다시 받기 (${remaining}초)` : '코드 다시 받기'}</button>
        <button type="button" className="btn back" disabled={busy} onClick={() => { setSent(''); setError(''); setMessage(''); requestAnimationFrame(() => emailRef.current?.focus()); }}>이메일 바꾸기</button>
      </div>
    </> : <>
      <p className="muted">처음이라면 코드 확인 후 내 작업판을 만들어요. 이미 가입했다면 기존 작업판을 열어요.</p>
      <form onSubmit={e => { e.preventDefault(); if (!busy) void send(email.trim()); }}>
        <label htmlFor="access-email">이메일<input id="access-email" name="email" type="email" autoComplete="email" placeholder="name@example.com" required maxLength={254} ref={emailRef} value={email} onChange={e => { setEmail(e.target.value); setError(''); }}/></label>
        <button className="btn primary" type="submit" disabled={busy}>{busy ? '보내는 중…' : '인증 코드 받기'}<ArrowRight size={17} aria-hidden="true"/></button>
      </form>
    </>}
    {error && <p className="review-error" role="alert">{error}</p>}
    <p className={message ? 'muted access-message' : 'sr-only'} role="status">{message}</p>
  </AccountFrame>;
}
