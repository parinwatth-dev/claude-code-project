import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpDown, Check, Plus, RotateCcw, Star, Trash2 } from 'lucide-react';
import { ACCENTS, STAGES, TEAM, sum } from './data.js';
import { useStore } from './store.jsx';
import { TaskRow } from './Overview.jsx';
import { Avatar, Card, Count, Dialog, Ghost, Primary, Tabs, Toggle } from './ui.jsx';

const rep = (id) => TEAM.find((x) => x.id === id);

export function Pipeline() {
  const { deals, patch, remove, money } = useStore();
  const [owner, setOwner] = useState('all');
  const [over, setOver] = useState(null);
  const shown = deals.filter((x) => owner === 'all' || x.owner === owner);
  const lost = shown.filter((x) => x.stage === 'Lost');
  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/80">Drag a deal between stages, or change its stage on the card. Won deals count toward the Q4 target.</p>
        <select id="owner" aria-label="Filter by rep" value={owner} onChange={(e) => setOwner(e.target.value)} className="field !w-auto">
          <option value="all">All reps</option>{TEAM.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>
      <div className="flex snap-x gap-3.5 overflow-x-auto pb-3">
        {STAGES.map((stage, i) => {
          const list = shown.filter((x) => x.stage === stage);
          return (
            <div key={stage} className={`w-[260px] shrink-0 snap-start rounded-[22px] xl:w-auto xl:flex-1 xl:shrink ${over === stage ? 'ring-2 ring-accent' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setOver(stage); }} onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null)}
              onDrop={(e) => { e.preventDefault(); setOver(null); patch('deals', Number(e.dataTransfer.getData('text')), { stage }); }}>
              <Card i={i} className="h-full min-h-72 !p-3">
                <div className="mb-3 px-1.5 pt-1"><h2 className="text-[15px] font-semibold">{stage} <span className="font-normal text-white/70">{list.length}</span></h2><p className="text-xl font-bold"><Count value={sum(list)} format={money} /></p></div>
                <div className="grid gap-2.5">
                  {list.map((x) => <Deal key={x.id} deal={x} patch={patch} remove={remove} money={money} />)}
                  {!list.length && <p className="rounded-2xl border border-dashed border-white/25 p-4 text-center text-sm text-white/75">Drop a deal here</p>}
                </div>
              </Card>
            </div>
          );
        })}
      </div>
      {lost.length > 0 && (
        <Card title={`Lost, ${lost.length}`} className="mt-2"><ul>{lost.map((x) => (
          <li key={x.id} className="flex items-center gap-3 text-sm"><span className="min-w-0 flex-1 truncate">{x.name}, {x.company}</span><b>{money(x.value)}</b><Ghost onClick={() => patch('deals', x.id, { stage: 'Lead' })}>Reopen</Ghost></li>
        ))}</ul></Card>
      )}
    </>
  );
}

function Deal({ deal: x, patch, remove, money }) {
  return (
    <div draggable onDragStart={(e) => { e.dataTransfer.setData('text', String(x.id)); e.dataTransfer.effectAllowed = 'move'; }}
      className="cursor-grab rounded-2xl border border-white/14 bg-black/25 p-3 transition hover:bg-black/35 active:cursor-grabbing">
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0"><p className="text-sm font-semibold">{x.name}</p><p className="text-[13px] text-white/75">{x.company}</p></div>
        <button type="button" aria-label={`Delete ${x.name}`} onClick={() => remove('deals', x.id)} className="-mt-2 -mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-white/65 hover:bg-white/10 hover:text-white"><Trash2 size={15} /></button>
      </div>
      <div className="mt-2 flex items-center gap-2"><Avatar small name={rep(x.owner).name} /><b className="text-[15px]">{money(x.value)}</b></div>
      <select id={`stage-${x.id}`} aria-label={`Stage of ${x.name}`} value={x.stage} onChange={(e) => patch('deals', x.id, { stage: e.target.value })} className="mt-2 min-h-10 w-full rounded-xl border border-white/14 bg-white/8 px-2 text-sm">
        {[...STAGES, 'Lost'].map((s) => <option key={s}>{s}</option>)}
      </select>
    </div>
  );
}

export function Contacts({ openId, setOpenId }) {
  const { contacts, deals, patch, money } = useStore();
  const [kind, setKind] = useState('All');
  const [q, setQ] = useState('');
  const [asc, setAsc] = useState(null);
  let list = contacts.filter((x) => (kind === 'All' || (kind === 'Starred' ? x.star : x.kind + 's' === kind)) && `${x.name} ${x.company} ${x.title}`.toLowerCase().includes(q.toLowerCase()));
  if (asc !== null) list = [...list].sort((a, b) => a.name.localeCompare(b.name) * (asc ? 1 : -1));
  const who = contacts.find((x) => x.id === openId);
  const theirs = who ? deals.filter((x) => x.company === who.company) : [];
  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center gap-3">
        <div className="max-w-full overflow-x-auto"><Tabs label="Contact type" items={['All', 'Customers', 'Leads', 'Starred']} value={kind} onChange={setKind} /></div>
        <input id="contact-filter" aria-label="Filter contacts" placeholder="Filter by name or company" value={q} onChange={(e) => setQ(e.target.value)} className="field sm:!w-72" />
        <Ghost onClick={() => setAsc(asc === null ? true : !asc)}><ArrowUpDown size={16} />{asc === null ? 'Recent first' : asc ? 'Name, A to Z' : 'Name, Z to A'}</Ghost>
      </div>
      <Card>
        <ul className="divide-y divide-white/10">
          {list.map((x) => (
            <li key={x.id} className="flex items-center gap-2">
              <button type="button" aria-pressed={x.star} aria-label={`Star ${x.name}`} onClick={() => patch('contacts', x.id, { star: !x.star })} className="grid h-11 w-9 shrink-0 place-items-center"><Star size={18} className={x.star ? 'fill-accent text-accent' : 'text-white/55'} /></button>
              <button type="button" onClick={() => setOpenId(x.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-white/8">
                <Avatar name={x.name} />
                <span className="min-w-0 flex-1"><b className="block truncate text-sm font-semibold">{x.name}</b><span className="block truncate text-[13px] text-white/75">{x.title}<span className="md:hidden">, {x.company}</span></span></span>
                <span className="hidden flex-1 truncate text-sm md:block">{x.company}</span>
                <span className="hidden w-24 text-sm text-white/80 sm:block">{x.kind}</span>
                <span className="w-14 shrink-0 text-right text-[13px] text-white/75">{x.last}</span>
              </button>
            </li>
          ))}
        </ul>
        {!list.length && <p className="py-8 text-center text-sm text-white/80">No contacts match. Clear the filter or pick another tab.</p>}
      </Card>
      <AnimatePresence>
        {who && (
          <Dialog title={who.name} onClose={() => setOpenId(null)}>
            <p className="text-sm text-white/80">{who.title}, {who.company}<br />{who.email}<br />Last contact {who.last}</p>
            <h3 className="mt-5 mb-2 text-sm font-semibold">Deals</h3>
            {theirs.map((x) => <p key={x.id} className="flex justify-between gap-3 py-1 text-sm"><span>{x.name} <span className="text-white/70">{x.stage}</span></span><b>{money(x.value)}</b></p>)}
            {!theirs.length && <p className="text-sm text-white/75">No deals yet.</p>}
            <label htmlFor="note" className="mt-5 mb-2 block text-sm font-semibold">Note</label>
            <textarea id="note" rows={3} value={who.note} onChange={(e) => patch('contacts', who.id, { note: e.target.value })} placeholder="Saved as you type" className="field py-3" />
          </Dialog>
        )}
      </AnimatePresence>
    </>
  );
}

export function Tasks() {
  const { tasks, add, remove } = useStore();
  const [tab, setTab] = useState('Open');
  const [text, setText] = useState('');
  const [due, setDue] = useState('29');
  const show = tasks.filter((x) => (tab === 'Done' ? x.done : !x.done && (tab === 'Open' || x.due <= 28))).sort((a, b) => a.due - b.due);
  const done = tasks.filter((x) => x.done).length;
  return (
    <div className="grid items-start gap-3.5 lg:grid-cols-3">
      <Card i={0} title="Tasks" className="lg:col-span-2" action={<Tabs label="Task status" items={['Today', 'Open', 'Done']} value={tab} onChange={setTab} />}>
        <ul className="divide-y divide-white/10">
          {show.map((x) => <TaskRow key={x.id} task={x}><button type="button" aria-label={`Delete ${x.text}`} onClick={() => remove('tasks', x.id)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/65 hover:bg-white/10 hover:text-white"><Trash2 size={16} /></button></TaskRow>)}
        </ul>
        {!show.length && <p className="py-8 text-center text-sm text-white/80">{tab === 'Done' ? 'Nothing finished yet.' : 'All clear here.'}</p>}
      </Card>
      <div className="grid gap-3.5">
        <Card i={1} title="Add a task">
          <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; add('tasks', { text: text.trim(), due: Number(due), owner: 'mara', done: false }); setText(''); if (tab !== 'Open') setTab('Open'); }}>
            <input id="task-text" required aria-label="Task" value={text} onChange={(e) => setText(e.target.value)} placeholder="Follow up with…" className="field" />
            <select id="task-due" aria-label="Due" value={due} onChange={(e) => setDue(e.target.value)} className="field"><option value="28">Today</option><option value="29">Tomorrow</option><option value="30">30 Dec</option><option value="31">31 Dec</option></select>
            <Primary><Plus size={17} />Add task</Primary>
          </form>
        </Card>
        <Card i={2} title="Progress">
          <p className="text-[34px] leading-none font-bold"><Count value={done} /> <span className="text-base font-medium text-white/75">of {tasks.length} done</span></p>
          <div className="mt-4 h-2 rounded-full bg-white/12"><motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%` }} /></div>
        </Card>
      </div>
    </div>
  );
}

export function Settings() {
  const { settings, merge, reset, money } = useStore();
  const [sure, setSure] = useState(false);
  const set = (x) => merge('settings', x);
  const row = (key, name, hint) => (
    <div className="flex items-center justify-between gap-4 py-2"><div><p className="text-sm font-semibold">{name}</p><p className="text-[13px] text-white/75">{hint}</p></div><Toggle label={name} on={settings[key]} onChange={(v) => set({ [key]: v })} /></div>
  );
  return (
    <div className="grid gap-3.5 lg:grid-cols-2">
      <Card i={0} title="Accent colour">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {Object.entries(ACCENTS).map(([name, hex]) => (
            <button key={name} type="button" aria-pressed={settings.accent === name} onClick={() => set({ accent: name })} className={`flex min-h-14 items-center gap-2.5 rounded-2xl border px-3 text-sm font-semibold ${settings.accent === name ? 'border-white/60 bg-white/14' : 'border-white/14 hover:bg-white/8'}`}>
              <span style={{ background: hex }} className="grid h-7 w-7 place-items-center rounded-full text-neutral-950">{settings.accent === name && <Check size={16} strokeWidth={3} />}</span>{name}
            </button>
          ))}
        </div>
      </Card>
      <Card i={1} title="Quarterly target">
        <p className="text-[34px] leading-none font-bold"><Count value={settings.target} format={money} /></p>
        <input id="target" type="range" aria-label="Quarterly target" min="500000" max="2500000" step="50000" value={settings.target} onChange={(e) => set({ target: Number(e.target.value) })} className="mt-4 h-11 w-full" />
        <p className="text-[13px] text-white/75">Split evenly across the five reps. The ring on Overview uses it straight away.</p>
      </Card>
      <Card i={2} title="Display">
        {row('motion', 'Motion', 'Card loading, count-up and ring animation')}
        {row('compact', 'Short amounts', 'Show $84k in place of $84,000')}
        {row('dim', 'Dim the photo', 'Darker room behind the glass')}
      </Card>
      <Card i={3} title="Sample data">
        <p className="mb-4 text-sm text-white/80">Your changes are kept in this browser. Restoring brings back the original deals, contacts, tasks and settings.</p>
        <div className="flex flex-wrap gap-2.5">
          {sure ? <><Primary onClick={() => { reset(); setSure(false); }}>Yes, restore</Primary><Ghost onClick={() => setSure(false)}>Keep my changes</Ghost></> : <Ghost onClick={() => setSure(true)}><RotateCcw size={16} />Restore sample data</Ghost>}
        </div>
        <p className="mt-5 text-[13px] text-white/70">Background: “Natuzzi Italia” by aconline, <a className="underline" href="https://www.flickr.com/photos/aconline/8046994010">Flickr</a>, <a className="underline" href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, converted to black and white.</p>
      </Card>
    </div>
  );
}
