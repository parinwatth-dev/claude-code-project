import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { animate, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useStore } from './store.jsx';

const Ready = createContext(true);
export const useReady = () => useContext(Ready);

/** Glass card. Its skeleton appears at i × 0.06s, then dissolves into the content. */
export function Card({ i = 0, title, action, className = '', children }) {
  const { animated } = useStore();
  const [ready, setReady] = useState(!animated);
  useEffect(() => {
    if (ready) return;
    const id = setTimeout(() => setReady(true), i * 60 + 420);
    return () => clearTimeout(id);
  }, []);
  return (
    <motion.section
      initial={animated ? { opacity: 0, y: 14, scale: 0.985 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: i * 0.06, duration: 0.35, ease: 'easeOut' }}
      aria-busy={!ready}
      className={`card relative min-w-0 rounded-[22px] p-4 sm:p-5 ${className}`}
    >
      <motion.div initial={false} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: animated ? 0.3 : 0 }} className="flex h-full min-w-0 flex-col">
        {title && (
          <header className="mb-3 flex min-h-8 items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold">{title}</h2>{action}
          </header>
        )}
        <Ready.Provider value={ready}>{children}</Ready.Provider>
      </motion.div>
      {!ready && (
        <div aria-hidden className="absolute inset-0 flex flex-col gap-3 overflow-hidden p-5">
          <div className="shimmer h-4 w-2/5 shrink-0 rounded-full" />
          <div className="shimmer min-h-6 w-full flex-1 rounded-2xl" />
        </div>
      )}
    </motion.section>
  );
}

/** Counts up from 0 on mount (0.8s, easeOut); later changes roll from the current value. */
export function Count({ value, format = (n) => Math.round(n) }) {
  const { animated } = useStore();
  const ready = useReady();
  const el = useRef(null);
  const at = useRef(0);
  const fmt = useRef(format);
  fmt.current = format;
  useEffect(() => {
    if (!ready) return;
    const show = (v) => { at.current = v; if (el.current) el.current.textContent = fmt.current(v); };
    if (!animated) return show(value);
    const run = animate(at.current, value, { duration: 0.8, ease: 'easeOut', onUpdate: show });
    return () => run.stop();
  }, [value, ready, animated, format(value)]);
  return <><span ref={el} aria-hidden className="tabular-nums" /><span className="sr-only">{format(value)}</span></>;
}

export function Toggle({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="grid h-11 w-12 shrink-0 place-items-center rounded-full">
      <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${on ? 'justify-end bg-accent' : 'justify-start bg-white/20'}`}>
        <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 36 }} className="h-5 w-5 rounded-full bg-white shadow" />
      </span>
    </button>
  );
}

export function Tabs({ items, value, onChange, label }) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className="flex shrink-0 rounded-full border border-white/12 bg-black/25 p-1">
      {items.map((x) => (
        <button key={x} type="button" aria-pressed={x === value} onClick={() => onChange(x)}
          className={`relative min-h-9 rounded-full px-3.5 text-sm font-semibold transition-colors ${x === value ? 'text-neutral-900' : 'text-white/75 hover:text-white'}`}>
          {x === value && <motion.span layoutId={id} transition={{ type: 'spring', stiffness: 480, damping: 38 }} className="absolute inset-0 rounded-full bg-white/90" />}
          <span className="relative">{x}</span>
        </button>
      ))}
    </div>
  );
}

const TONES = ['#8f8f96', '#6f6f77', '#a7a7ad', '#5f5f66', '#7d7d85'];
export function Avatar({ name, small }) {
  const tone = TONES[[...name].reduce((s, ch) => s + ch.charCodeAt(0), 0) % 5];
  return (
    <span aria-hidden style={{ background: `linear-gradient(145deg, ${tone}, #3a3a3f)` }}
      className={`grid shrink-0 place-items-center rounded-full border border-white/25 font-bold ${small ? 'h-7 w-7 text-[11px]' : 'h-10 w-10 text-[13px]'}`}>
      {name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
    </span>
  );
}

export function Primary({ className = '', ...p }) {
  return <button {...p} className={`flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-bold text-neutral-950 transition hover:brightness-110 active:scale-[.97] ${className}`} />;
}
export function Ghost({ className = '', ...p }) {
  return <button {...p} className={`flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 text-sm font-semibold transition hover:bg-white/16 ${className}`} />;
}

export function Dialog({ title, onClose, children }) {
  const { animated } = useStore();
  const box = useRef(null);
  useEffect(() => {
    const back = document.activeElement;
    (box.current.querySelector('input,textarea') || box.current.querySelector('button')).focus();
    return () => back?.focus?.();
  }, []);
  const keys = (e) => {
    if (e.key === 'Escape') onClose();
    if (e.key !== 'Tab') return;
    const f = [...box.current.querySelectorAll('button,input,select,textarea')];
    const edge = e.shiftKey ? f[0] : f.at(-1);
    if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus(); }
  };
  return createPortal(
    <motion.div initial={animated ? { opacity: 0 } : false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={keys}
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4">
      <motion.div ref={box} role="dialog" aria-modal="true" aria-label={title}
        initial={animated ? { y: 20, scale: 0.97 } : false} animate={{ y: 0, scale: 1 }} transition={{ duration: 0.25, ease: 'easeOut' }}
        className="w-full max-w-md rounded-[28px] border border-white/20 bg-smoke p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10"><X size={20} /></button>
        </div>
        {children}
      </motion.div>
    </motion.div>, document.body);
}
