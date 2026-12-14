export type Level = 'SL' | 'HL';
export type Kind = 'internal' | 'external' | 'core-requirement' | 'custom';
type Template = { id: string; title: string; kind: Kind; steps: string[] };
type Assessment = [name: string, format: string, marks: string, weight: string, size: string];
type Course = { id: string; name: string; group: number; levels: Level[]; tasks: (level: Level) => Template[]; assessments: (level: Level) => Assessment[] };

export const reference = '이 앱은 IB 및 학교와 무관한 비공식 학습 도구입니다. 평가 구조는 2027년 11월 세션 기준 학습용 정리이며, 최종 기준은 담당 선생님과 IB 공식 가이드입니다.';
export const source = 'DP 보드 PRD v0.1 7장 · 포산고 기준 학습용 정리';
const both: Level[] = ['SL', 'HL'];
const task = (id: string, title: string, kind: Kind, steps: string): Template => ({ id, title, kind, steps: steps.split('|') });
const ia = (title: string, marks: string, weight: string, size: string): Assessment => [title, '내부평가', marks, weight, size];
const ex = (title: string, marks: string, weight: string, size: string): Assessment => [title, '외부 제출', marks, weight, size];
const paper = (title: string, marks: string, weight: string, size: string): Assessment => [title, '시험', marks, weight, size];
const scienceTask = task('science-ia', '과학 탐구(IA)', 'internal', '주제와 연구 질문 정하기|방법 설계 및 교사 확인|예비 실험·방법 수정|본 데이터 수집|데이터 처리·불확도 분석|초안 작성|교사 피드백 반영|최종본 제출');
const sciences: Course[] = (['biology', 'chem', 'physics'] as const).map(id => {
  const name = { biology: '생명과학', chem: '화학', physics: '물리학' }[id];
  const physics = id === 'physics';
  return { id, name, group: 4, levels: both, tasks: () => [scienceTask], assessments: (l) => [
    ia('과학 탐구(IA)', '24', '20%', '최대 3,000단어'),
    paper('Paper 1 (1A + 1B)', l === 'SL' ? (physics ? '45 (25 + 20)' : '55 (30 + 25)') : (physics ? '60 (40 + 20)' : '75 (40 + 35)'), '36%', l === 'SL' ? '1시간 30분' : '2시간'),
    paper('Paper 2 서술형', l === 'SL' ? '50' : id === 'biology' ? '80' : '90', '44%', l === 'SL' ? '1시간 30분' : '2시간 30분'),
  ] };
});

export const courses: Course[] = [
  { id: 'langlit', name: '한국어 A: 언어와 문학', group: 1, levels: ['HL'], tasks: () => [
    task('io', '개별 구술(IO)', 'internal', '세계적 이슈 정하기|문학 작품 1편과 비문학 작품군 1개 선정|발췌문 선정(각 40행 이내)|발표 개요 작성|시간 재며 연습|실시'),
    task('essay', 'HL 에세이', 'external', '대상 작품(또는 작품군) 선정|탐구 질문 세우기|개요 작성|초안 작성|교사 피드백 반영|최종본 제출'),
  ], assessments: () => [ia('개별 구술(IO)', '40', '20%', '발표 10분 + 질문 5분'), ex('HL 에세이', '20', '20%', '1,200~1,500단어'), paper('Paper 1 비문학 분석', '40', '35%', '2시간 15분, 2지문 분석'), paper('Paper 2 문학 비교 에세이', '30', '25%', '1시간 45분')] },
  { id: 'englishb', name: '영어 B', group: 2, levels: both, tasks: l => [task('io', '개별 구술(IO)', 'internal', (l === 'SL' ? '5개 테마별 핵심 표현 정리|시각자료 묘사·해석 연습' : '문학 작품 2편 내용·주제 정리|발췌문 분석 연습') + '|모의 구술(시간 측정)|실시')],
    assessments: l => [ia('개별 구술(IO)', '30', '25%', l === 'SL' ? '준비 15분, 시각자료 기반' : '준비 20분, 문학 작품 발췌문 기반'), paper('Paper 1 작문', '30', '25%', l === 'SL' ? '1시간 15분, 250~400단어' : '1시간 30분, 450~600단어'), paper('Paper 2 듣기 + 읽기', '65', '50%', l === 'SL' ? '1시간 45분' : '2시간')] },
  { id: 'economics', name: '경제', group: 3, levels: both, tasks: () => [1, 2, 3].map(n => task(`commentary-${n}`, `IA 논평 ${n}`, 'internal', '기사 선정|다이어그램과 핵심 개념 정하기|초안 작성(800단어 이내)|교사 피드백 반영|완성')),
    assessments: l => [ia('포트폴리오(논평 3편)', '45', l === 'SL' ? '30%' : '20%', '각 800단어 이내'), paper('Paper 1 서술형 에세이', '25', l === 'SL' ? '30%' : '20%', '1시간 15분'), paper('Paper 2 자료 분석', '40', l === 'SL' ? '40%' : '30%', '1시간 45분'), ...(l === 'HL' ? [paper('Paper 3 정책 분석', '60', '30%', '1시간 45분')] : [])] },
  { id: 'history', name: '역사', group: 3, levels: both, tasks: () => [task('history-ia', '역사 탐구(IA)', 'internal', '탐구 질문 정하기|주요 사료 2건 선정|섹션 1 사료 평가 작성|섹션 2 탐구 본문 작성|섹션 3 성찰 작성|교사 피드백 반영|최종본 제출')],
    assessments: l => [ia('역사 탐구(IA)', '25', l === 'SL' ? '25%' : '20%', '최대 2,200단어'), paper('Paper 1 사료 기반', '24', l === 'SL' ? '30%' : '20%', '1시간'), paper('Paper 2 세계사 에세이', '30', l === 'SL' ? '45%' : '25%', '1시간 30분, 에세이 2편'), ...(l === 'HL' ? [paper('Paper 3 지역사 에세이', '45', '35%', '2시간 30분, 에세이 3편')] : [])] },
  ...sciences,
  { id: 'math', name: '수학 AA', group: 5, levels: both, tasks: () => [task('math-ia', '수학 탐구(IA)', 'internal', '주제 탐색과 목표 정하기|사용할 수학적 방법 검토|개요 작성 및 교사 확인|계산·모델링 수행|초안 작성|교사 피드백 반영|최종본 제출')],
    assessments: l => [ia('수학 탐구(IA)', '20', '20%', '12~20쪽'), ...['Paper 1 (계산기 미사용)', 'Paper 2 (계산기 사용)'].map(title => paper(title, l === 'SL' ? '80' : '110', l === 'SL' ? '40%' : '30%', l === 'SL' ? '1시간 30분' : '2시간')), ...(l === 'HL' ? [paper('Paper 3 문제해결', '55', '20%', '1시간 15분')] : [])] },
  { id: 'theatre', name: '영어연극', group: 6, levels: ['SL'], tasks: () => [
    task('proposal', '제작 제안서(Production Proposal)', 'internal', '희곡 선정(이전에 공부하지 않은 작품)|작품 맥락 조사|연출 의도 정하기|무대·조명·음향·의상 구상|시각 자료와 해설 초안|교사 피드백 반영|제출'),
    task('presentation', '연구 발표(Research Presentation)', 'external', '세계 연극 전통 선정|공연 관습 1개 선정과 맥락 조사|몸으로 탐구·연습|발표 구성|리허설(15분 이내 확인)|촬영·제출'),
    task('collab', '협업 프로젝트(Collaborative Project)', 'external', '팀 구성과 출발점 정하기|의도 합의|장면 창작|리허설|공연·촬영(7~10분)|프로젝트 보고서 작성|제출'),
  ], assessments: () => [ia('제작 제안서', '—', '30%', '최대 12쪽, 글 4,000단어 이내 + 출처'), ex('연구 발표', '—', '30%', '영상 15분 이내 + 출처'), ex('협업 프로젝트', '—', '40%', '공연 영상 7~10분 + 보고서 최대 10쪽(글 4,000단어 이내) + 출처')] },
];

export const core = [
  task('exhibition', 'TOK 지식전시회', 'internal', 'IA 프롬프트 1개 선택|오브젝트 3개 선정|해설 초안 작성|교사 피드백 반영|전시·제출'),
  task('tok-essay', 'TOK 에세이', 'external', '지정 제목 선택|개요 작성(지식 영역, 주장·반론·사례)|초안 작성|교사 피드백 반영|최종본 제출'),
  task('ee', 'EE 소논문', 'external', '과목과 경로 정하기|주제와 연구 질문 정하기|첫 번째 성찰 세션|자료 조사 또는 실험|개요 작성|초안 작성|중간 성찰 세션|수정|최종본 제출|최종 성찰 세션과 성찰문 작성'),
  { id: 'cas', title: 'CAS', kind: 'core-requirement', steps: [] } as const,
];
export const shared = task('csp', '협력 과학 프로젝트(CSP)', 'core-requirement', '팀·주제 확인|프로젝트 수행|성찰 기록');
export const coreReference: Record<string, string> = {
  exhibition: '10점 · TOK 평가의 1/3 · 오브젝트 3개 해설 합계 최대 950단어',
  'tok-essay': '10점 · TOK 평가의 2/3 · 최대 1,600단어',
  ee: '최대 4,000단어 · 2027년 시험부터 30점 · 필수 성찰 세션 3회, 성찰문 최대 500단어',
  cas: '창의·활동·봉사 경험을 기록하는 이수 요건이에요. 이수 여부는 CAS 코디네이터가 판단해요. 시제품에서는 안내만 제공해요.',
  csp: '일정과 방식은 학교 안내를 따라 주세요.',
};

export const subjectName = (id: string) => courses.find(c => c.id === id)?.name ?? (id === 'core' ? 'DP Core' : '공통');
