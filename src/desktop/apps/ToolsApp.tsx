import { ExternalLink } from 'lucide-react';

// 이전에 만든 학습 도구 바로가기. 주소가 바뀌면 이 목록만 고치면 된다.
const tools = [
  { name: '주기성과 유기화학 트레이너', sub: '화학 SL', url: 'https://claude.ai/artifact/UTEFtTXZN2LXwBq5YxaVPg' },
  { name: '화학 개념 정의 사전', sub: '화학 SL', url: 'https://claude.ai/artifact/4o813picLx4Y3bbAX57mwc' },
  { name: '화학 약점 복습', sub: '화학 SL', url: 'https://claude.ai/artifact/U6tLebrGCczrtRMXCf1dEg' },
  { name: 'IB DP 가이드북', sub: '공통', url: 'https://posan-ib-guide.github.io/' },
];

export function ToolsApp() {
  return <div className="pad">
    <ul className="tool-list">{tools.map(t => <li key={t.url}><a href={t.url} target="_blank" rel="noreferrer"><b>{t.name}</b><small className="muted">{t.sub}</small><ExternalLink size={16} aria-hidden="true"/></a></li>)}</ul>
    <p className="muted small">새 탭에서 열려요. Claude 아티팩트는 로그인이 필요할 수 있어요.</p>
  </div>;
}
