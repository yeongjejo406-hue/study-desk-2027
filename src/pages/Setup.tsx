import { ArrowRight, BookOpenText, Check, ChevronLeft, CircleAlert, GraduationCap, LockKeyhole } from 'lucide-react';
import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { enrollment, initialChoices, scienceCourses, type Choices, type Track } from '../board/enrollment';
import { blankBoard, defaultSession, dpYearForGrade, registerGeneral, registerIB, savedProfile, type Board, type Grade, type Program, type SchoolProfile, type Selection, type Session } from '../board/model';
import { Back } from '../board/Parts';
import { useBoard } from '../board/store';
import { courses, type Level } from '../board/templates';
import GeneralSubjects from '../board/GeneralSubjects';

const tracks = [
  { id: 'math', first: '수학 AA HL', second: '영어 B SL', science: '과학 2과목 · HL 1개와 SL 1개' },
  { id: 'english', first: '영어 B HL', second: '수학 AA SL', science: '과학 1과목 · 영어연극 SL 자동 추가' },
] as const;

function SciencePick({ label, value, setValue, exclude }: { label: string; value: string; setValue: (id: string) => void; exclude?: string }) {
  return <label>{label}<select value={value} onChange={e => setValue(e.target.value)} required><option value="">과학 과목 선택</option>{scienceCourses.map(c => <option key={c.id} value={c.id} disabled={c.id === exclude}>{c.name}</option>)}</select></label>;
}
function LevelPick({ label, value, setValue }: { label: string; value: '' | Level; setValue: (level: '' | Level) => void }) {
  return <label>{label}<select value={value} onChange={e => setValue(e.target.value as '' | Level)} required><option value="">레벨 선택</option><option value="SL">SL</option><option value="HL">HL</option></select></label>;
}

export default function Setup() {
  const { data, mode, personal, savePersonal } = useBoard();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const initial = savedProfile(personal);
  const [grade, setGrade] = useState<Grade | undefined>(initial?.grade);
  const [program, setProgram] = useState<Program | undefined>(initial?.program ?? (personal ? 'ib' : undefined));
  const [choices, setChoices] = useState(() => initialChoices(personal?.selected));
  const [session, setSession] = useState<Session>(personal?.session ?? defaultSession);
  const [subjects, setSubjects] = useState(() => personal?.generalSubjects ?? []);
  const heading = useRef<HTMLHeadingElement>(null);
  let profile: SchoolProfile | undefined;
  if (grade === 1) profile = { grade, program: 'general' };
  else if (grade && program) profile = { grade, program };
  const step = profile && params.get('step') === 'subjects' ? 2 : 1;
  const from = params.get('from') === 'subjects' ? '/subjects' : '/settings';

  function goToStep(next: 1 | 2) {
    const search = new URLSearchParams(params);
    if (next === 2) search.set('step', 'subjects'); else search.delete('step');
    setParams(search, { preventScrollReset: true, replace: true });
    requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); });
  }
  function finish(board: Board) {
    savePersonal(board);
    navigate('/board', { replace: !personal });
  }
  const board = () => personal ?? { ...blankBoard(), theme: data.theme, fontScale: data.fontScale };

  return <>
    {step === 2 ? <button className="btn back" type="button" onClick={() => goToStep(1)}><ChevronLeft size={17} aria-hidden="true"/>학년·과정 선택</button> : personal && <Back to={from}>{from === '/subjects' ? '수강 과목' : '설정'}</Back>}
    <header className="page-head setup-head"><div><p className="eyeline setup-step"><span>{step}/2</span> {personal ? '작업판 설정' : '작업판 시작하기'}</p>
      <h1 ref={heading} tabIndex={-1}>{step === 1 ? '어느 학년인가요?' : profile?.program === 'ib' ? 'IB 수강 과목 조합' : '내 수강 과목 고르기'}</h1>
      <p>{step === 1 ? '학년에 맞는 작업판으로 시작해요.' : profile?.program === 'ib' ? `고${profile.grade} · DP ${dpYearForGrade(profile.grade)}년차 — 포산고 과목 조합을 골라요.` : `고${profile?.grade} · 일반과정 — 실제 듣는 과목만 골라요.`}</p></div>
    </header>
    {step === 1 ? <div className="stack setup-profile">
      <fieldset className="panel choice-panel"><legend className="sr-only">학년</legend><h2>학년</h2>
        <div className="path-grid grade-options">{([1, 2, 3] as const).map(year => <label className="path-card grade-card" key={year}>
          <input type="radio" name="school-grade" value={year} checked={grade === year} onChange={() => { if (grade === 1) setProgram(undefined); setGrade(year); }}/>
          <b>고{year}</b>
        </label>)}</div>
      </fieldset>
      {grade !== undefined && grade !== 1 && <fieldset className="panel choice-panel"><legend className="sr-only">과정</legend><h2>과정</h2>
        <div className="path-grid program-options">{([
          { id: 'general', name: '일반과정', note: '직접 과목을 고르고 일상 과제를 관리해요.', Icon: BookOpenText },
          { id: 'ib', name: 'IB', note: `DP ${dpYearForGrade(grade)}년차 · 숙제와 IB 평가를 준비해요.`, Icon: GraduationCap },
        ] as const).map(({ id, name, note, Icon }) => <label className="path-card" key={id}>
          <input type="radio" name="school-program" value={id} checked={program === id} onChange={() => setProgram(id)}/>
          <span><b className="inline"><Icon size={18} aria-hidden="true"/>{name}</b><small>{note}</small></span>
        </label>)}</div>
      </fieldset>}
      <div className="setup-actions"><p className="muted">{personal ? '학년이나 과정을 바꿔도 기존 기록은 삭제되지 않아요.' : '나중에 설정에서 학년과 과목을 바꿀 수 있어요.'}</p><button type="button" className="btn primary" disabled={!profile} onClick={() => goToStep(2)}>과목 선택으로 <ArrowRight size={18} aria-hidden="true"/></button></div>
      {!personal && mode === 'local' && <div className="setup-demo"><Link className="btn back" to="/board?demo=1">가상 작업판 둘러보기 <ArrowRight size={16} aria-hidden="true"/></Link></div>}
    </div> : profile?.program === 'ib' ? <IBSubjects choices={choices} setChoices={setChoices} session={session} setSession={setSession} grade={profile.grade} previous={personal} save={selected => finish(registerIB(board(), profile, session, selected))}/> : profile &&
      <GeneralSubjects subjects={subjects} setSubjects={setSubjects} editing={!!personal} grade={profile.grade} save={list => finish(registerGeneral(board(), profile, list))}/>}
  </>;
}

function IBSubjects({ choices, setChoices, session, setSession, grade, previous, save }: {
  choices: Choices; setChoices: Dispatch<SetStateAction<Choices>>; session: Session; setSession: (session: Session) => void;
  grade: 2 | 3; previous: Board | null; save: (selected: Selection) => void;
}) {
  const { selected, complete, hl, sl, scienceReady, societyReady } = enrollment(choices);
  const changed = previous && courses.some(c => previous.selected[c.id] !== selected[c.id]);
  const setChoice = <K extends keyof Choices>(key: K, value: Choices[K]) => setChoices(old => ({ ...old, [key]: value }));
  function chooseTrack(track: Track) { setChoices(old => old.track === track ? old : { ...old, track, higherScience: '', standardScience: '', singleScience: '', singleLevel: '' }); }

  return <form className="setup-grid" onSubmit={e => { e.preventDefault(); if (complete) save(selected); }}>
      <div className="stack">
        <section className="panel fixed-course"><div className="inline"><LockKeyhole size={19} aria-hidden="true"/><div><strong>한국어 A: 언어와 문학</strong><p className="muted">모든 조합에 포함되는 공통 과목이에요.</p></div></div><span className="level">HL 고정</span></section>
        <fieldset className="panel choice-panel"><legend className="sr-only">수학·영어 조합</legend><h2>1. 수학·영어 조합</h2>
          <div className="path-grid">{tracks.map(t => <label key={t.id} className="path-card"><input type="radio" name="track" value={t.id} checked={choices.track === t.id} onChange={() => chooseTrack(t.id)} required/><span><b>{t.first}</b><span className="path-pair"> + {t.second}</span><small>{t.science}</small></span></label>)}</div>
        </fieldset>
        <section className="panel choice-panel"><h2>2. 과학 과목</h2>
          {!choices.track && <p className="muted">수학·영어 조합을 먼저 고르면 과학 선택지가 열려요.</p>}
          {choices.track === 'math' && <><p className="muted">서로 다른 두 과목을 HL과 SL로 하나씩 골라요.</p><div className="form-row"><SciencePick label="과학 HL" value={choices.higherScience} exclude={choices.standardScience} setValue={id => setChoice('higherScience', id)}/><SciencePick label="과학 SL" value={choices.standardScience} exclude={choices.higherScience} setValue={id => setChoice('standardScience', id)}/></div></>}
          {choices.track === 'english' && <><div className="form-row"><SciencePick label="과학 과목" value={choices.singleScience} setValue={id => setChoice('singleScience', id)}/><LevelPick label="과학 레벨" value={choices.singleLevel} setValue={level => setChoice('singleLevel', level)}/></div><p className="auto-course"><LockKeyhole size={16} aria-hidden="true"/> 과학을 한 과목만 들으므로 <strong>영어연극 SL</strong>이 자동으로 포함돼요.</p></>}
        </section>
        <section className="panel choice-panel"><h2>3. 사회 과목</h2><div className="form-row"><label>사회 과목<select value={choices.society} onChange={e => setChoice('society', e.target.value)} required><option value="">사회 과목 선택</option><option value="history">역사</option><option value="economics">경제</option></select></label><LevelPick label="사회 레벨" value={choices.societyLevel} setValue={level => setChoice('societyLevel', level)}/></div></section>
        <section className="panel choice-panel"><h2>시험 세션</h2><div className="form-row"><label>연도<select value={session.year} onChange={e => setSession({ ...session, year: Number(e.target.value) })}>{Array.from({ length: 13 }, (_, i) => 2024 + i).map(y => <option key={y} value={y}>{y}년</option>)}</select></label><label>시기<select value={session.month} onChange={e => setSession({ ...session, month: e.target.value as Session['month'] })}><option value="May">5월</option><option value="November">11월</option></select></label></div>
          {(session.year !== 2027 || session.month !== 'November') && <p className="notice">이 세션의 평가 구조는 아직 확인하지 않았어요. 과제 카드는 2027년 11월 기준으로 만들어요.</p>}
        </section>
      </div>
      <section className="panel check-panel"><h2>내 조합 미리보기</h2><p className="check-count" role="status"><b>{hl + sl}/6과목</b> · HL {hl} · SL {sl}</p>
        <ul className="selected-courses">{courses.filter(c => selected[c.id]).map(c => <li key={c.id}><span>{c.name}{(c.id === 'langlit' || c.id === 'theatre') && <small className="muted"> · 자동</small>}</span><span className="level">{selected[c.id]}</span></li>)}</ul>
        {complete ? hl === 3 && sl === 3 ? <p className="inline"><Check size={18} aria-hidden="true"/> HL 3과목 · SL 3과목으로 선택했어요.</p> : <p className="notice inline"><CircleAlert size={18} aria-hidden="true"/> HL 3과목 · SL 3과목과 달라요. 실제 수강 조합이면 그대로 진행할 수 있어요.</p> : <p className="muted">{!choices.track ? '수학·영어 조합을 골라 주세요.' : !scienceReady ? '과학 과목과 레벨을 골라 주세요.' : !societyReady ? '사회 과목과 레벨을 골라 주세요.' : '과목을 선택해 주세요.'}</p>}
        <div className="check-footer"><p>{grade === 2 ? 'IO·IA·TOK·EE 등은 홈의 ‘평가 준비’에서 따로 열 수 있어요.' : 'IO·IA·TOK·EE 등은 숙제와 나뉘어 홈에 표시돼요.'}</p>{changed && <p>저장하면 조합에서 빠진 과목과 레벨의 과제는 삭제되지 않고 보관돼요.</p>}
          <button className="btn primary" disabled={!complete}>{previous ? '수강 과목 저장' : '작업판 만들기'} <ArrowRight size={18} aria-hidden="true"/></button></div>
      </section>
    </form>;
}
