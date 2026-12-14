import { useId, useState } from 'react';

export function RequiredDueDate({ id, initial = '', remind = false }: { id?: string; initial?: string; remind?: boolean }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [invalid, setInvalid] = useState(false);
  const [empty, setEmpty] = useState(!initial);
  const hint = invalid ? '마감일을 입력해 주세요.' : remind && empty ? '아직 마감일이 없어요. 날짜를 골라 저장해 주세요.' : '';
  return <div className="due-field">
    <label htmlFor={inputId}><span>마감일 <span aria-hidden="true">*</span></span>
      <input id={inputId} name="due" type="date" required defaultValue={initial} aria-invalid={invalid || undefined}
        aria-describedby={hint ? `${inputId}-hint` : undefined} onInvalid={e => {
          e.preventDefault();
          const field = e.currentTarget;
          if (field.form?.querySelector(':invalid') === field) field.focus();
          setInvalid(true);
        }}
        onChange={e => { setEmpty(!e.target.value); setInvalid(false); }}/>
    </label>
    {hint && <p id={`${inputId}-hint`} className={invalid ? 'review-error' : 'muted'} role={invalid ? 'alert' : undefined}>{hint}</p>}
  </div>;
}
