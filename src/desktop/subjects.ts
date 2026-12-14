// 바탕화면 과목 폴더. 자료 팩의 subject 값이 폴더 id와 같으면 그 폴더에 들어간다.
export type Folder = { id: string; name: string; tag: string; hue: number };
export const folders: Folder[] = [
  { id: 'langlit', name: '언어와 문학', tag: 'HL', hue: 350 },
  { id: 'math', name: '수학 AA', tag: 'HL', hue: 220 },
  { id: 'physics', name: '물리학', tag: 'HL', hue: 200 },
  { id: 'chem', name: '화학', tag: 'SL', hue: 150 },
  { id: 'englishb', name: '영어 B', tag: 'SL', hue: 30 },
  { id: 'history', name: '역사', tag: 'SL', hue: 15 },
  { id: 'ksat-kor', name: '수능 국어', tag: '수능', hue: 280 },
  { id: 'ksat-math', name: '수능 수학', tag: '수능', hue: 250 },
  { id: 'ksat-eng', name: '수능 영어', tag: '수능', hue: 45 },
  { id: 'ksat-sci', name: '수능 과학', tag: '수능', hue: 170 },
];
export const folderName = (id: string) => folders.find(f => f.id === id)?.name ?? id;
export const ksatDate = '2027-11-18';
