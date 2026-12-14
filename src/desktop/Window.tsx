import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import { useRef, type PointerEvent, type ReactNode } from 'react';

type Frame = { x: number; y: number; w: number; h: number; max: boolean };
type Props = {
  title: string; narrow: boolean; active: boolean; frame: Frame; z: number; children: ReactNode;
  onFocus: () => void; onMove: (x: number, y: number) => void; onResize: (w: number, h: number) => void;
  onMin: () => void; onMax: () => void; onClose: () => void;
};

/** 넓은 화면: 끌어 옮기고 오른쪽 아래 모서리로 크기 조절. 좁은 화면(휴대폰): 전체 화면 시트. */
export function Window({ title, narrow, active, frame, z, children, onFocus, onMove, onResize, onMin, onMax, onClose }: Props) {
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const size = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const full = narrow || frame.max;
  const clampX = (x: number) => Math.min(Math.max(x, -frame.w + 120), window.innerWidth - 120);
  const clampY = (y: number) => Math.min(Math.max(y, 0), window.innerHeight - 90);

  function startDrag(e: PointerEvent) {
    if (full || (e.target as HTMLElement).closest('button')) return;
    drag.current = { dx: e.clientX - frame.x, dy: e.clientY - frame.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function startResize(e: PointerEvent) {
    e.stopPropagation();
    size.current = { x: e.clientX, y: e.clientY, w: frame.w, h: frame.h };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  const style = full ? { zIndex: 100 + z } : { zIndex: 100 + z, left: frame.x, top: frame.y, width: Math.min(frame.w, window.innerWidth - 16), height: Math.min(frame.h, window.innerHeight - 70) };
  return <section className={`win${full ? ' full' : ''}${active ? ' active' : ''}`} style={style} role="dialog" aria-label={title} onPointerDown={onFocus}>
    <header className="win-bar" onPointerDown={startDrag}
      onPointerMove={e => { if (drag.current) onMove(clampX(e.clientX - drag.current.dx), clampY(e.clientY - drag.current.dy)); }}
      onPointerUp={() => { drag.current = null; }} onDoubleClick={() => !narrow && onMax()}>
      <strong>{title}</strong>
      <div className="win-btns">
        {!narrow && <button type="button" aria-label="내리기" onClick={onMin}><Minus size={16}/></button>}
        {!narrow && <button type="button" aria-label={frame.max ? '원래 크기' : '최대화'} onClick={onMax}>{frame.max ? <Minimize2 size={15}/> : <Maximize2 size={15}/>}</button>}
        <button type="button" aria-label="닫기" className="close" onClick={onClose}><X size={17}/></button>
      </div>
    </header>
    <div className="win-body">{children}</div>
    {!full && <span className="win-grip" aria-hidden="true" onPointerDown={startResize}
      onPointerMove={e => { const s = size.current; if (s) onResize(Math.max(360, s.w + e.clientX - s.x), Math.max(280, s.h + e.clientY - s.y)); }}
      onPointerUp={() => { size.current = null; }}/>}
  </section>;
}
