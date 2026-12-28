import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ACCENTS, initial } from './data.js';

const KEY = 'glassy-crm-1';
const load = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s ? { ...initial, ...s, settings: { ...initial.settings, ...s.settings } } : initial;
  } catch { return initial; }
};

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [state, setState] = useState(load);
  const reduced = useReducedMotion();
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable */ } }, [state]);
  useEffect(() => { document.documentElement.style.setProperty('--accent', ACCENTS[state.settings.accent]); }, [state.settings.accent]);

  const api = useMemo(() => {
    const patch = (key, id, change) => setState((s) => ({ ...s, [key]: s[key].map((x) => (x.id === id ? { ...x, ...change } : x)) }));
    const merge = (key, change) => setState((s) => ({ ...s, [key]: { ...s[key], ...change } }));
    const add = (key, item) => setState((s) => ({ ...s, [key]: [{ id: Date.now(), ...item }, ...s[key]] }));
    const remove = (key, id) => setState((s) => ({ ...s, [key]: s[key].filter((x) => x.id !== id) }));
    return { patch, merge, add, remove, reset: () => setState(initial) };
  }, []);

  const { compact, motion } = state.settings;
  const money = (n) => compact && Math.abs(n) >= 1000
    ? (n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : `$${Math.round(n / 1000)}k`)
    : `$${Math.round(n).toLocaleString('en-US')}`;
  return <Ctx.Provider value={{ ...state, ...api, money, animated: motion && !reduced }}>{children}</Ctx.Provider>;
}
