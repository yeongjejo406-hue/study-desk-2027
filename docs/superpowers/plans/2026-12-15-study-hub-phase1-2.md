# 공부 총합 앱 1·2단계 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** '다음 칸' 코드 위에 바탕화면형 공부 앱(과목 폴더·노트·랜덤 퀴즈·오답·타이머·D-day)을 얹고, 과제 보드 기능은 전부 유지한다.

**Architecture:** 정적 Vite SPA + HashRouter(GitHub Pages·미리보기 어디서든 동작). `#/`는 바탕화면, 과제 보드는 기존 라우트 그대로 두고 보드 홈만 `#/board`로 옮긴다. 공부 데이터는 IndexedDB(기기 우선), 과제 보드는 기존 Supabase 동기화(설정 시) 또는 기기 저장.

**Tech Stack:** React 19, react-router 7, Vite 7, Tailwind 4(기존), katex, marked, idb-keyval, vitest.

**Spec:** `docs/superpowers/specs/2026-12-14-study-hub-design.md`

## Global Constraints

- 기본 프로필: IB, 고3(DP 2년차), 2027년 11월 세션, 과목 langlit HL · math HL · physics HL · chem SL · englishb SL · history SL.
- 다크·라이트 전환, 설치형(PWA), 오프라인 동작.
- 모든 문제는 `source` 노트 id를 가져야 하며 없으면 가져오기 거부.
- 간격 복습 상자 5단계, 간격 1·3·7·14·30일, 오답 시 1단계.
- D-day: 수능 2027-11-18, IB 최종시험 2027년 11월 세션(시작일은 설정에서 수정, 기본 2027-10-25로 표시하고 '예상'이라 표기).
- 번호 표기에 원문자 사용 금지.

## Review Focus

1. 깨진 JSON·필드 누락 팩 → 앱이 멈추지 않고 오류 목록을 보여야 함 (Task 2 테스트).
2. 같은 팩을 고쳐 다시 가져오기 → 풀이 기록 유지 (Task 2 `mergePack` 테스트).
3. 문제 0개 단원에서 퀴즈 시작 → 빈 상태 안내 (Task 2 `pickQuiz` 테스트).
4. 휴대폰 폭(390px)에서 창 → 전체 화면 시트 (Task 6 스크린샷 확인).
5. 오프라인 새로고침 → 앱 셸 로드 (Task 6 서비스 워커 확인).

---

### Task 1: 정리·로컬 기본 모드·라우팅

**Files:** Modify `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `public/manifest.webmanifest`, `public/account-config.json`, `src/main.tsx`, `src/routes.tsx`, `src/board/Shell.tsx`, `src/board/model.ts`, `src/content.ts`, 보드 내부 `to="/"` 링크.

- [ ] 서버·관리자 코드 삭제(완료), `content.ts`는 `title`만 남김.
- [ ] `createHashRouter`, vite `base: './'`.
- [ ] `presetBoard(): Board` in `model.ts` — Global Constraints 프로필로 `registerIB` 호출.
- [ ] Shell: 계정 미설정 시 데모 대신 `LocalWorkspace`(기기 저장, 초기값 `loadBoard().board ?? presetBoard()`).
- [ ] 보드 홈 `/board`, `/`는 Desktop. 레일에 '바탕화면' 링크.
- [ ] `npm run build` 통과.

### Task 2: 공부 핵심 로직 (TDD)

**Files:** Create `src/study/pack.ts`, `src/study/schedule.ts`, `src/study/quiz.ts`, tests `src/study/*.test.ts`.

**Interfaces (produces):**
- `type Question = { id; unit; type: 'mcq'|'short'|'card'|'order'|'cloze'|'essay'; prompt; answer: string|string[]; choices?: string[]; explain?: string; source: string }`
- `type Note = { id; unit; title; body }`, `type Pack = { format:'studypack'; version:1; id; subject; title; units: {id; title}[]; notes: Note[]; questions: Question[] }`
- `parsePack(raw: unknown): { ok: true; pack: Pack } | { ok: false; errors: string[] }`
- `mergePack(existing: Pack|undefined, incoming: Pack): Pack` (삭제된 문제는 `archived:true`)
- `type Progress = { box: 1..5; due: string; wrong: number; right: number; last: string }`
- `review(p: Progress|undefined, correct: boolean, today: string): Progress`
- `pickQuiz(qs: Question[], prog: Record<string,Progress>, mode: 'random'|'due'|'weak', n: number, today: string, rng?: () => number): Question[]`
- `grade(q: Question, response: string|string[]): boolean` (단답: 공백·대소문자 무시, 배열 정답이면 하나라도 일치)

- [ ] 테스트: 누락 source → 오류, 잘못된 JSON 형태 → 오류 목록, 정상 → ok.
- [ ] 테스트: review 정답 시 box 1→2, due +3일; 오답 → box1, due +1일; box5 정답 유지 +30일.
- [ ] 테스트: pickQuiz 'due'는 due ≤ today만, 'weak'은 wrong 많은 순, 빈 배열 → [].
- [ ] 테스트: mergePack 기존 id 유지·삭제 id archived.
- [ ] 구현 후 `npx vitest run` 통과.

### Task 3: 공부 저장소

**Files:** Create `src/study/store.ts`.
- `useStudy()` → `{ packs, progress, attempts, sessions, importPack(raw), removePack(id), record(qid, correct), addSession(subject, minutes), exportAll(), importAll(json) }` (idb-keyval, 키 `study:v1:*`).

### Task 4: 바탕화면·창 관리자

**Files:** Create `src/desktop/Desktop.tsx`, `src/desktop/Window.tsx`, `src/desktop/desktop.css`, `src/desktop/subjects.ts`.
- 과목 폴더 10개(IB 6 + 수능 국어·수학·영어·과학), 앱 아이콘: 과제 보드, 오답 노트, 타이머, D-day, 도구, 설정.
- ≥768px 끌어 옮기기·앞으로 가져오기·최소화, 미만은 전체 화면 시트.
- 작업 표시줄: 열린 창, 시계, 테마 전환(보드와 같은 테마 키).

### Task 5: 폴더·퀴즈·오답·타이머·D-day·도구·설정 창

**Files:** Create `src/desktop/apps/*.tsx`, `src/study/render.ts`(marked + katex).
- 폴더: 단원 목록, 노트 렌더, '이 단원 퀴즈 / 복습할 것 / 약점 / 전체 랜덤'.
- 퀴즈: 유형별 입력, 채점, 해설과 근거 노트 링크, 결과 요약.
- 설정: 팩 가져오기(파일·붙여넣기), 백업 내보내기·복원.

### Task 6: PWA·예시 팩·검증

**Files:** `public/sw.js`, `public/packs/sample-physics.json`, `supabase/migrations/*_study.sql`.
- [ ] 서비스 워커: 앱 셸 캐시, 네트워크 우선 + 캐시 대체.
- [ ] 예시 팩(물리 A.1 기본 개념, '예시' 표기).
- [ ] Playwright로 1280px·390px 스크린샷, 오프라인 새로고침 확인.
