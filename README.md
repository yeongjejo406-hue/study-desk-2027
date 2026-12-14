# 공부 데스크

조영제 개인용 전 과목 공부 앱. '다음 칸' 과제 보드 위에 바탕화면·과목 폴더·정리 노트·랜덤 퀴즈·오답·간격 복습·타이머·D-day를 얹었다.

- 실행: `npm install` → `npm run dev`
- 테스트: `npm test`
- 빌드: `npm run build` → `dist/` 를 그대로 GitHub Pages 등에 올리면 된다(상대 경로, 해시 라우팅).
- 계정 동기화(선택): `public/account-config.json` 에 `{ "url": "https://xxxx.supabase.co", "publishableKey": "sb_publishable_..." }` 를 넣고 `supabase/migrations/` 의 SQL을 적용한다. 비워 두면 기기 저장 모드.

## 자료 팩 형식 (studypack v1)
`public/packs/sample-physics.json` 참고. 문제마다 `source`(근거 노트 id)가 필수이고, 없으면 가져오기에서 거부된다.
문제 유형: mcq(객관식) · short(단답) · card(카드) · order(순서) · cloze(빈칸) · essay(서술 자가채점).
과목 폴더 id: langlit, math, physics, chem, englishb, history, ksat-kor, ksat-math, ksat-eng, ksat-sci.
