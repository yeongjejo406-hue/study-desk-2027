import { Globe2, Plus } from 'lucide-react';
import { useId, useRef, useState, type FormEvent } from 'react';
import { CurriculumPicker } from '../board/CurriculumPicker';
import { CourseTags } from '../board/CourseTags';
import { courseSearchKey, tidyName } from '../board/curriculum';
import { Back } from '../board/Parts';
import { courseFormats, uid, type CourseFormat } from '../board/model';
import { useBoard } from '../board/store';

const formats = Object.entries(courseFormats) as [CourseFormat, string][];

function FormatFields({ values, change }: { values: CourseFormat[]; change: (next: CourseFormat[]) => void }) {
  return <fieldset className="additional-flags"><legend>수강 유형 (복수 선택)</legend>{formats.map(([value, label]) =>
    <label className="checkbox-line" key={value}><input type="checkbox" name="course-format" value={value} checked={values.includes(value)} onChange={e => change(e.target.checked ? [...values, value] : values.filter(x => x !== value))}/>{label}</label>)}</fieldset>;
}

export default function AdditionalSubjects() {
  const { data, update } = useBoard();
  const [name, setName] = useState('');
  const [values, setValues] = useState<CourseFormat[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const heading = useId();
  const list = data.additionalSubjects ?? [];

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = tidyName(name);
    if (!value) { setError('과목 이름을 적어 주세요.'); input.current?.focus(); return; }
    if (list.some(item => courseSearchKey(item.name) === courseSearchKey(value))) { setError('같은 이름으로 등록한 추가 과목이 있어요.'); input.current?.focus(); return; }
    if (!values.length) { setError('공동교육과정이나 소인수를 하나 이상 골라 주세요.'); e.currentTarget.querySelector<HTMLInputElement>('[name="course-format"]')?.focus(); return; }
    const subject = { id: `additional-${uid()}`, name: value, formats: values };
    update(b => ({ ...b, additionalSubjects: [...(b.additionalSubjects ?? []), subject] }));
    setName(''); setValues([]); setError(''); setNotice(`‘${value}’ 과목을 추가했어요.`); input.current?.focus();
  }

  return <><Back to="/subjects">수강 과목</Back><header className="page-head"><div>
    <p className="eyeline"><Globe2 size={17} aria-hidden="true"/> 일반과정·IB 공통</p><h1>공동교육과정·소인수 과목</h1>
    <p>정규 과목과 별도로 등록해요. 학년이나 과정을 바꿔도 과목과 숙제가 남고, IB 조합에는 포함되지 않아요.</p>
  </div><a className="btn soft" href="#additional-catalog">목록에서 과목 찾기</a></header>
    <div className="setup-grid extra-setup">
      <aside className="stack extra-register" aria-labelledby={heading}>
        <section className="panel"><h2 id={heading}>추가 과목 등록</h2><p className="muted">목록에서 고른 과목을 등록하거나, 없는 과목은 직접 적어요.</p>
          <form onSubmit={submit} autoComplete="off"><label>과목 이름<input ref={input} name="additional-course-name" value={name} maxLength={40} placeholder="예: 고급 물리학…" required onChange={e => { setName(e.target.value); setError(''); setNotice(''); }}/></label>
            <FormatFields values={values} change={next => { setValues(next); setError(''); }}/>
            {error && <p className="review-error" role="alert">{error}</p>}
            <button className="btn primary" type="submit"><Plus size={17} aria-hidden="true"/>추가 과목 저장</button>
          </form><p className={notice ? 'log-feedback' : 'sr-only'} role="status">{notice}</p>
        </section>
        <section className="panel"><h2>등록한 추가 과목</h2>{list.length > 0 ? <ul className="additional-list">{list.map(s => <li key={s.id}><strong>{s.name}</strong><CourseTags values={s.formats}/></li>)}</ul> : <p className="muted">아직 등록한 추가 과목이 없어요.</p>}</section>
      </aside>
      <CurriculumPicker sectionId="additional-catalog" selected={list.map(s => s.name)} add={value => { setName(value); setError(''); setNotice(''); input.current?.focus(); }}/>
    </div>
  </>;
}
