import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ACCENTS, iso } from './data.js';

/**
 * ข้อมูลสองชุด
 *  local  : การตั้งค่า ร่างฟอร์ม และจุดความร้อนที่นำเข้า (เบราว์เซอร์นี้)
 *  shared : รายงาน งาน และความก้าวหน้า (ฐานข้อมูลร่วมของหน้า ถ้าไม่มีสิทธิ์จะเก็บในเบราว์เซอร์นี้)
 *  ผู้ที่ไม่มีสิทธิ์จะเห็นฐานข้อมูลเป็นชุดว่างโดยไม่มี error จึงต้องถาม can('data.write') ก่อนเชื่อมต่อ
 */
const LOCAL = 'udfire-local-1', SHARED = 'udfire-shared-1';
const blank = { reports: {}, tasks: {}, progress: {} };
const base = {
  settings: { accent: 'เปลวไฟ', motion: true, dim: false },
  counted: { palao: true, huaipong: true, thawa: true, palaonuea: true },
  spots: null,
  draft: { type: 'ลาดตระเวน', forest: 'palao', date: '', detail: '', moisture: '', lat: '', lon: '' },
};
const read = (key, fallback) => { try { return { ...fallback, ...JSON.parse(localStorage.getItem(key)) }; } catch { return fallback; } };
const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } };

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [local, setLocal] = useState(() => { const l = read(LOCAL, base); return { ...l, settings: { ...base.settings, ...l.settings } }; });
  const [shared, setShared] = useState(() => read(SHARED, blank));
  const [mode, setMode] = useState(window.claude?.use ? 'connecting' : 'local');
  const [notice, setNotice] = useState('');
  const db = useRef(null);
  const link = useRef({ sure: false, stop: () => {} });
  const live = useRef(shared);
  live.current = shared;
  const reduced = useReducedMotion();

  useEffect(() => { save(LOCAL, local); }, [local]);
  useEffect(() => { document.documentElement.style.setProperty('--accent', ACCENTS[local.settings.accent] || ACCENTS['เปลวไฟ']); }, [local.settings.accent]);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 5000); return () => clearTimeout(t); }, [notice]);

  useEffect(() => {
    if (!window.claude?.use) return;
    let off = [], ended = false;
    const timer = setTimeout(() => setMode((m) => (m === 'connecting' ? 'local' : m)), 10000);
    link.current.stop = () => { ended = true; clearTimeout(timer); off.forEach((f) => f?.()); };
    window.claude.use('db').then(async (d) => {
      const user = d && await window.claude.use('user');
      const may = user ? await user.can('data.write') : null;
      if (may === false) d = null;
      link.current.sure = may === true;
      if (ended || !d) { clearTimeout(timer); if (!ended) setMode('local'); return; }
      // ส่งรายการที่เคยบันทึกไว้เฉพาะเครื่องขึ้นฐานข้อมูลร่วม โดยไม่ทับของเดิม
      const mine = live.current;
      try {
        for (const key of ['reports', 'tasks', 'progress']) for (const [id, v] of Object.entries(mine[key])) {
          const s = await d.doc(`${key}/${id}`).get();
          if (!s.exists && !s.metadata?.fromCache) await d.doc(`${key}/${id}`).set(v);
        }
        save(SHARED, blank);
      } catch (e) { if (!link.current.sure && e?.code === 'invalid_argument') { link.current.stop(); setMode('local'); return; } }
      if (ended) return;
      const fail = () => { clearTimeout(timer); if (!db.current) setMode('local'); };
      off = ['reports', 'tasks', 'progress'].map((key) => d.collection(key).onSnapshot((snap) => {
        clearTimeout(timer); db.current = d; setMode('shared');
        setShared((s) => ({ ...s, [key]: Object.fromEntries(snap.docs.map((x) => [x.id, x.data()])) }));
      }, fail));
    }).catch(() => { clearTimeout(timer); setMode('local'); });
    return () => link.current.stop();
  }, []);

  const api = useMemo(() => {
    const put = async (key, id, value) => {
      const before = live.current[key][id];
      const apply = (v) => {
        const group = { ...live.current[key] };
        if (v) group[id] = v; else delete group[id];
        live.current = { ...live.current, [key]: group };
        setShared(live.current);
      };
      apply(value);
      if (db.current) {
        try { const ref = db.current.doc(`${key}/${id}`); await (value ? ref.set(value) : ref.delete()); }
        catch (e) {
          // ไม่มีสิทธิ์เขียน: เลิกใช้ฐานข้อมูลร่วม แล้วเก็บรายการนี้ในเบราว์เซอร์แทน
          if (!link.current.sure && e?.code === 'invalid_argument') { link.current.stop(); db.current = null; setMode('local'); apply(value); save(SHARED, live.current); return; }
          apply(before); setNotice('บันทึกไม่สำเร็จ ตรวจอินเทอร์เน็ตหรือสิทธิ์ของบัญชีนี้');
        }
      } else if (!save(SHARED, live.current)) setNotice('เบราว์เซอร์นี้ไม่ยอมให้เก็บข้อมูล รายการจะหายเมื่อปิดหน้า');
    };
    const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    return {
      put, setNotice,
      add: (key, v) => put(key, newId(), { ...v, at: Date.now() }),
      merge: (key, change) => setLocal((s) => ({ ...s, [key]: { ...s[key], ...change } })),
      setSpots: (spots) => setLocal((s) => ({ ...s, spots })),
      clearDraft: () => setLocal((s) => ({ ...s, draft: base.draft })),
    };
  }, []);

  const list = (o) => Object.entries(o).map(([id, v]) => ({ ...v, id })).sort((a, b) => (b.at || 0) - (a.at || 0));
  const value = {
    ...local, ...api, mode, notice, today: iso(),
    draft: { ...local.draft, date: local.draft.date || iso() },
    reports: list(shared.reports), tasks: list(shared.tasks), progress: shared.progress,
    locked: mode === 'connecting', animated: local.settings.motion && !reduced,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
