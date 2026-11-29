import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Contextual help, reachable by mouse, keyboard and touch, outside clipped panels. */
export function HelpTip({ children, label = 'Ajuda' }: { children: ReactNode; label?: string }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const close = () => { clearTimeout(timer.current); setPosition(null); };
  const open = () => {
    clearTimeout(timer.current);
    const rect = trigger.current?.getBoundingClientRect();
    if (rect) setPosition({ top: Math.min(rect.bottom + 6, window.innerHeight / 2), left: Math.max(8, Math.min(rect.left, window.innerWidth - 376)) });
  };
  const deferClose = () => { timer.current = setTimeout(close, 180); };
  return <>
    <button ref={trigger} type="button" className="help-tip-trigger" aria-label={label}
      aria-describedby={position ? id : undefined} aria-expanded={!!position}
      onMouseEnter={open} onMouseLeave={deferClose} onFocus={open}
      onBlur={(event) => { if (!event.relatedTarget?.closest(`[id="${id}"]`)) close(); }}
      onClick={open} onKeyDown={(event) => { if (event.key === 'Escape') close(); }}>?</button>
    {position && createPortal(<div id={id} role="tooltip" className="help-tip-content" style={position}
      onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={deferClose}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
      onKeyDown={(event) => { if (event.key === 'Escape') { close(); } }}>
      {children}
    </div>, document.body)}
  </>;
}
