import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleCheckBig, Columns3, LayoutGrid, Plus, Search, SlidersHorizontal, UsersRound } from 'lucide-react';
import room from './room.jpg?inline';
import { STAGES, TEAM } from './data.js';
import { useStore } from './store.jsx';
import Overview from './Overview.jsx';
import { Contacts, Pipeline, Settings, Tasks } from './Pages.jsx';
import { Dialog, Primary, Tabs } from './ui.jsx';

const NAV = { overview: ['Overview', LayoutGrid], pipeline: ['Pipeline', Columns3], contacts: ['Contacts', UsersRound], tasks: ['Tasks', CircleCheckBig], preferences: ['Preferences', SlidersHorizontal] };
const fromHash = () => (NAV[location.hash.slice(1)] ? location.hash.slice(1) : 'overview');

export default function App() {
  const { settings } = useStore();
  const [page, setPage] = useState(fromHash);
  const [period, setPeriod] = useState('Quarter');
  const [adding, setAdding] = useState(false);
  const [contact, setContact] = useState(null);
  const scroller = useRef(null);
  useEffect(() => {
    const f = () => setPage(fromHash());
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  useEffect(() => { scroller.current.scrollTop = 0; }, [page]);
  const go = (id) => { setPage(id); location.hash = id; };

  return (
    <div className="relative h-full overflow-hidden">
      <img src={room} alt="" className={`absolute inset-0 h-full w-full object-cover grayscale transition-[filter] duration-500 ${settings.dim ? 'brightness-[.4]' : 'brightness-[.8]'}`} />
      <div className="relative mx-auto flex h-full max-w-[1560px] flex-col-reverse gap-3 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-5 lg:p-7">
        <nav aria-label="Main" className="glass z-20 mx-auto flex shrink-0 gap-1.5 rounded-full p-2 backdrop-blur-2xl sm:mx-0 sm:flex-col">
          {Object.entries(NAV).map(([id, [name, Icon]]) => (
            <button key={id} type="button" aria-label={name} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}
              className={`group relative grid h-12 w-12 place-items-center rounded-full transition-colors ${page === id ? 'text-neutral-950' : 'text-white/80 hover:bg-white/12 hover:text-white'}`}>
              {page === id && <motion.span layoutId="nav" transition={{ type: 'spring', stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-full bg-accent" />}
              <Icon size={21} className="relative" />
              <span className="pointer-events-none absolute left-full ml-4 hidden rounded-xl bg-white px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-neutral-900 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">{name}</span>
            </button>
          ))}
        </nav>
        <main className="glass flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-[28px] backdrop-blur-2xl sm:h-full">
          <header className="relative z-10 flex flex-wrap items-center gap-x-3 gap-y-2.5 px-4 pt-4 pb-3.5 sm:px-6 sm:pt-5">
            <h1 className="mr-auto text-[28px] leading-tight font-bold tracking-tight">{NAV[page][0]}</h1>
            {page === 'overview' && <div className="order-last sm:order-none"><Tabs label="Period" items={['Month', 'Quarter', 'Year']} value={period} onChange={setPeriod} /></div>}
            <Finder go={go} openContact={(id) => { go('contacts'); setContact(id); }} />
            <Primary onClick={() => setAdding(true)} aria-label="Add deal"><Plus size={18} /><span className="hidden sm:inline">Add deal</span></Primary>
          </header>
          <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-6 sm:pb-5">
            <div key={page}>
              {page === 'overview' && <Overview period={period} go={go} />}
              {page === 'pipeline' && <Pipeline />}
              {page === 'contacts' && <Contacts openId={contact} setOpenId={setContact} />}
              {page === 'tasks' && <Tasks />}
              {page === 'preferences' && <Settings />}
            </div>
            <p className="mt-4 text-[13px] text-white/70">Sample data, as of 28 December 2026.</p>
          </div>
        </main>
      </div>
      <AnimatePresence>{adding && <AddDeal onClose={() => setAdding(false)} done={() => { setAdding(false); go('pipeline'); }} />}</AnimatePresence>
    </div>
  );
}

function Finder({ go, openContact }) {
  const { deals, contacts } = useStore();
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const input = useRef(null);
  useEffect(() => {
    const f = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current.focus(); } };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, []);
  const has = (s) => s.toLowerCase().includes(q.trim().toLowerCase());
  const hits = !q.trim() ? [] : [
    ...Object.entries(NAV).filter(([, [n]]) => has(n)).map(([id, [n]]) => ({ key: id, name: n, kind: 'Page', run: () => go(id) })),
    ...contacts.filter((x) => has(`${x.name} ${x.company}`)).map((x) => ({ key: 'c' + x.id, name: x.name, kind: x.company, run: () => openContact(x.id) })),
    ...deals.filter((x) => has(`${x.name} ${x.company}`)).map((x) => ({ key: 'd' + x.id, name: x.name, kind: x.stage, run: () => go('pipeline') })),
  ].slice(0, 6);
  const choose = (h) => { h.run(); setQ(''); input.current.blur(); };
  const key = (e) => {
    if (e.key === 'Escape') setQ('');
    if (!hits.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((at + 1) % hits.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAt((at - 1 + hits.length) % hits.length); }
    if (e.key === 'Enter') choose(hits[at] ?? hits[0]);
  };
  return (
    <div className="relative w-36 sm:w-44 xl:w-60" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setQ('')}>
      <Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-white/75" />
      <input ref={input} id="search" role="combobox" aria-expanded={!!q.trim()} aria-controls="hits" aria-label="Search deals, contacts and pages" autoComplete="off" placeholder="Search" value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={key} className="field !rounded-full !pl-10" />
      {q.trim() && (
        <div id="hits" role="listbox" className="absolute top-full right-0 z-30 mt-2 w-72 rounded-2xl border border-white/20 bg-smoke p-1.5 shadow-2xl">
          {hits.map((h, i) => (
            <button key={h.key} type="button" role="option" aria-selected={i === at} onMouseEnter={() => setAt(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(h)} className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-sm ${i === at ? 'bg-white/14' : ''}`}>
              <b className="truncate font-semibold">{h.name}</b><span className="shrink-0 text-[13px] text-white/75">{h.kind}</span>
            </button>
          ))}
          {!hits.length && <p className="p-3 text-sm text-white/80">Nothing found for “{q}”.</p>}
        </div>
      )}
    </div>
  );
}

function AddDeal({ onClose, done }) {
  const { draft, merge, add } = useStore();
  const set = (k) => (e) => merge('draft', { [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    add('deals', { ...draft, name: draft.name.trim(), company: draft.company.trim(), value: Number(draft.value) });
    merge('draft', { name: '', company: '', value: '' });
    done();
  };
  const label = 'grid gap-1.5 text-sm font-semibold';
  return (
    <Dialog title="Add deal" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <label className={label}>Deal name<input id="deal-name" required pattern=".*\S.*" value={draft.name} onChange={set('name')} className="field font-normal" /></label>
        <label className={label}>Company<input id="deal-company" required pattern=".*\S.*" value={draft.company} onChange={set('company')} className="field font-normal" /></label>
        <label className={label}>Value in dollars<input id="deal-value" required type="number" min="1" max="99999999" value={draft.value} onChange={set('value')} className="field font-normal" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Rep<select id="deal-owner" value={draft.owner} onChange={set('owner')} className="field font-normal">{TEAM.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className={label}>Stage<select id="deal-stage" value={draft.stage} onChange={set('stage')} className="field font-normal">{STAGES.map((x) => <option key={x}>{x}</option>)}</select></label>
        </div>
        <Primary className="mt-1">Add deal</Primary>
      </form>
    </Dialog>
  );
}
