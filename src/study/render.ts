// 노트 본문(Markdown + $수식$)을 HTML로. 수식은 KaTeX로 먼저 바꿔 두고 Markdown을 처리한다.
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { marked } from 'marked';

export function renderNote(src: string): string {
  const math: string[] = [];
  const hold = (tex: string, display: boolean) => {
    math.push(katex.renderToString(tex, { displayMode: display, throwOnError: false, output: 'html' }));
    return `@@MATH${math.length - 1}@@`;
  };
  const text = src
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => hold(t, true))
    .replace(/(^|[^\\$])\$([^$\n]+?)\$/g, (_, pre, t) => pre + hold(t, false));
  const html = marked.parse(text, { async: false, gfm: true, breaks: true }) as string;
  return html.replace(/@@MATH(\d+)@@/g, (_, i) => math[Number(i)]);
}

/** 문항·보기처럼 한 줄짜리 글: 수식만 바꾼다. */
export function renderInline(src: string): string {
  const esc = src.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
  return esc.replace(/\$([^$\n]+?)\$/g, (_, t) => katex.renderToString(t, { throwOnError: false, output: 'html' }));
}
