import { Plus } from 'lucide-react';
import { useId, useState } from 'react';
import { courseSearchKey, curriculum, curriculumSource, curriculumTypes, type CurriculumCourse } from './curriculum';

const pageSize = 16;
const scopes = { standard: '보통 교과', special: '특수목적고 전공', all: '전체 목록' } as const;
type Scope = keyof typeof scopes;

export function CurriculumPicker({ initialType = '', sectionId, selected, add }: {
  initialType?: CurriculumCourse['type'] | ''; sectionId?: string; selected: string[]; add: (name: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [pickedScope, setScope] = useState<Scope | null>(null);
  const [group, setGroup] = useState('');
  const [pickedType, setType] = useState<string | null>(null);
  const [limit, setLimit] = useState(pageSize);
  const title = useId();
  const key = courseSearchKey(query);
  const scope = pickedScope ?? (key ? 'all' : 'standard');
  const type = pickedType ?? (key || scope === 'special' ? '' : initialType);
  const scoped = curriculum.filter(c => scope === 'all' || c.scope === scope);
  const groups = [...new Set(scoped.map(c => c.group))];
  const matches = scoped.filter(c => (!group || c.group === group) && (!type || c.type === type) && (!key || courseSearchKey(c.name).includes(key)));
  const picked = new Set(selected.map(courseSearchKey));

  return <section id={sectionId} className="panel stack curriculum-picker" aria-labelledby={title}>
    <div><h2 id={title}>2022 개정 과목 찾기</h2><p className="muted">전국 기준 목록이에요. 실제 개설 여부는 학교 안내를 확인해 주세요.</p></div>
    <label>과목 이름 검색<input type="search" name="course-query" autoComplete="off" value={query} placeholder="예: 공통수학, 고급 대수…" onChange={e => {
      setQuery(e.target.value); setLimit(pageSize);
    }}/></label>
    <div className="curriculum-filters">
      <label>목록<select name="course-scope" value={scope} onChange={e => { setScope(e.target.value as Scope); setType(''); setGroup(''); setLimit(pageSize); }}>{Object.entries(scopes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>교과<select name="course-group" value={group} onChange={e => { setScope(scope); setGroup(e.target.value); setLimit(pageSize); }}><option value="">전체 교과</option>{groups.map(g => <option key={g}>{g}</option>)}</select></label>
      <label>유형<select name="course-type" value={type} onChange={e => { setScope(scope); setType(e.target.value); setLimit(pageSize); }}><option value="">전체 유형</option>{(scope === 'special' ? curriculumTypes.slice(3) : curriculumTypes).map(t => <option key={t}>{t}</option>)}</select></label>
    </div>
    {type === '대체 이수' && <p className="muted">기본수학·기본영어는 해당 공통 과목을 대신 이수할 때 골라요.</p>}
    <p className="muted" role="status">{matches.length ? `${matches.length}과목 · ${Math.min(matches.length, limit)}개 표시` : '조건에 맞는 과목이 없어요. 필터를 바꾸거나 직접 추가해 주세요.'}</p>
    {matches.length > 0 && <ul className="curriculum-results">{matches.slice(0, limit).map(c => {
      const isSelected = picked.has(courseSearchKey(c.name));
      return <li key={c.name}><div><strong>{c.name}</strong><small>{c.scope === 'special' ? '특수목적고 전공 · ' : ''}{c.group} · {c.type}</small></div>
        <button className="btn soft" type="button" aria-disabled={isSelected || undefined} aria-label={`${c.name} ${isSelected ? '선택됨' : '선택'}`} onClick={() => { if (!isSelected) add(c.name); }}>{!isSelected && <Plus size={16} aria-hidden="true"/>}{isSelected ? '선택됨' : '선택'}</button>
      </li>;
    })}</ul>}
    {limit < matches.length && <button className="btn soft" type="button" onClick={() => setLimit(limit + pageSize)}>과목 더 보기</button>}
    <a className="curriculum-source" href={curriculumSource} target="_blank" rel="noreferrer">출처: 국가교육과정정보센터 · 2022 개정 교육과정 총론 (새 탭)</a>
  </section>;
}
