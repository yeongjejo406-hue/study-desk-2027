import { ArrowRight, Pencil, Plus } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { CurriculumPicker } from './CurriculumPicker';
import { courseSearchKey, tidyName } from './curriculum';
import { uid, type GeneralSubject, type Grade } from './model';

const nameLimit = 40;

export default function GeneralSubjects({ subjects, setSubjects, editing, grade, save }: {
  subjects: GeneralSubject[]; setSubjects: (list: GeneralSubject[]) => void; editing: boolean; grade: Grade; save: (list: GeneralSubject[]) => void;
}) {
  const [name, setName] = useState('');
  const [addError, setAddError] = useState('');
  const [edit, setEdit] = useState<{ id: string; name: string } | null>(null);
  const [editError, setEditError] = useState('');
  const [message, setMessage] = useState('');
  const addInput = useRef<HTMLInputElement>(null);
  const editInput = useRef<HTMLInputElement>(null);
  const editButtons = useRef(new Map<string, HTMLButtonElement>());
  const count = subjects.filter(s => s.enabled).length;

  function validate(raw: string, ownId?: string) {
    const value = tidyName(raw);
    if (!value) return '과목 이름을 적어 주세요.';
    if (subjects.some(s => s.id !== ownId && courseSearchKey(s.name) === courseSearchKey(value))) return '같은 이름이 이미 있어요. 내 과목 목록에서 선택해 주세요.';
    return '';
  }
  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = validate(name);
    setAddError(error);
    if (error) { addInput.current?.focus(); return; }
    select(tidyName(name));
    setName(''); addInput.current?.focus();
  }
  function select(value: string) {
    const existing = subjects.find(s => courseSearchKey(s.name) === courseSearchKey(value));
    setSubjects(existing ? subjects.map(s => s.id === existing.id ? { ...s, enabled: true } : s) : [...subjects, { id: `general-${uid()}`, name: value, enabled: true }]);
    setMessage(`‘${value}’ 과목을 선택했어요.`);
  }
  function closeEdit() {
    const id = edit?.id;
    setEdit(null); setEditError('');
    if (id) requestAnimationFrame(() => editButtons.current.get(id)?.focus());
  }
  function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!edit) return;
    const error = validate(edit.name, edit.id);
    setEditError(error);
    if (error) { editInput.current?.focus(); return; }
    const value = tidyName(edit.name);
    setSubjects(subjects.map(s => s.id === edit.id ? { ...s, name: value } : s));
    setMessage(`과목 이름을 ‘${value}’으로 바꿨어요.`); closeEdit();
  }

  return <div className="setup-grid">
    <div className="stack">
      <CurriculumPicker key={grade} initialType={grade === 1 ? '공통' : ''} selected={subjects.filter(s => s.enabled).map(s => s.name)} add={select}/>
      {subjects.length > 0 && <fieldset className="panel choice-panel"><legend className="sr-only">선택한 과목 관리</legend><h2>내 과목 목록</h2>
        <p className="muted">체크를 해제해도 이전 숙제는 보관돼요. 다시 체크하면 돌아와요.</p>
        <ul className="subject-editor">{subjects.map(s => <li key={s.id}>
          <div className="subject-edit-row"><label className="checkbox-line"><input type="checkbox" name="general-subject" value={s.id} checked={s.enabled} disabled={edit?.id === s.id} onChange={e => {
            const enabled = e.target.checked;
            setSubjects(subjects.map(item => item.id === s.id ? { ...item, enabled } : item));
          }}/><span>{s.name}</span></label>
            {s.enabled && edit?.id !== s.id && <button ref={node => { if (node) editButtons.current.set(s.id, node); else editButtons.current.delete(s.id); }} type="button" className="btn icon" aria-label={`${s.name} 이름 수정`} disabled={!!edit} onClick={() => {
              setEdit({ id: s.id, name: s.name }); setEditError(''); requestAnimationFrame(() => { editInput.current?.focus(); editInput.current?.select(); });
            }}><Pencil size={17} aria-hidden="true"/></button>}
          </div>
          {edit?.id === s.id && <form className="subject-rename" onSubmit={rename} autoComplete="off">
            <label>새 과목 이름<input ref={editInput} name="renamed-subject" value={edit.name} maxLength={nameLimit} onChange={e => { setEdit({ ...edit, name: e.target.value }); setEditError(''); }} aria-invalid={!!editError} aria-describedby={editError ? 'subject-edit-error' : undefined}/></label>
            {editError && <p className="review-error" role="alert" id="subject-edit-error">{editError}</p>}
            <div className="inline"><button type="submit" className="btn soft">이름 변경</button><button type="button" className="btn back" onClick={closeEdit}>취소</button></div>
          </form>}
        </li>)}</ul>
      </fieldset>}
      <section className="panel"><h2>목록에 없는 과목</h2><form className="compact-form" onSubmit={add} autoComplete="off">
        <label>과목 이름<input ref={addInput} name="subject-name" value={name} maxLength={nameLimit} placeholder="예: 정보…" onChange={e => {setName(e.target.value); setAddError('');}} aria-invalid={!!addError} aria-describedby={addError ? 'subject-add-error' : undefined}/></label>
        <button type="submit" className="btn soft"><Plus size={17} aria-hidden="true"/> 과목 추가</button>
      </form>{addError && <p className="review-error" role="alert" id="subject-add-error">{addError}</p>}</section>
      <p className="sr-only" role="status">{message}</p>
    </div>
    <section className="panel check-panel"><h2>내 수강 과목</h2><p className="check-count" role="status"><b>{count}과목</b> 선택</p>
      {count > 0 && <ul className="selected-courses">{subjects.filter(s => s.enabled).map(s => <li key={s.id}>{s.name}</li>)}</ul>}
      <div className="check-footer"><p>{edit ? '바꾼 이름을 적용하거나 취소해 주세요.' : name.trim() ? '직접 적은 과목은 ‘과목 추가’를 눌러 목록에 넣어 주세요.' : count === 0 ? '과목을 하나 이상 고르거나 직접 추가해 주세요.' : editing ? '체크를 해제한 과목의 과제는 보관돼요. 다시 체크하면 돌아와요.' : '등록한 과목에 숙제를 추가하고, 시간이 날 때 할 일을 추천받아요.'}</p>
        <button type="button" className="btn primary" disabled={!count || !!edit || !!name.trim()} onClick={() => save(subjects)}>{editing ? '수강 과목 저장' : '작업판 만들기'} <ArrowRight size={18} aria-hidden="true"/></button>
      </div>
    </section>
  </div>;
}
