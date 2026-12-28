import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Check, ChevronRight } from 'lucide-react';
import { MONTHS, NOW, PERIODS, STAGES, TEAM, closedDeals, openDeals, stats, sum } from './data.js';
import { useStore } from './store.jsx';
import { Avatar, Card, Count, Toggle, useReady } from './ui.jsx';

const pct = (n) => `${Math.round(n)}%`;

function Kpi({ i, label, value, format, before, note }) {
  const change = before ? ((value - before) / before) * 100 : null;
  const Arrow = change < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <Card i={i}>
      <p className="text-sm text-white/75">{label}</p>
      <p className="mt-1 text-[clamp(24px,2.4vw,34px)] leading-tight font-bold tracking-tight"><Count value={value} format={format} /></p>
      <p className="mt-1 flex items-center gap-1 text-[13px] text-white/75">
        {change !== null && <><Arrow size={15} /><b className="font-semibold text-white">{Math.abs(change).toFixed(0)}%</b></>}{note}
      </p>
    </Card>
  );
}

function Ring({ done, goal }) {
  const { animated, money, counted } = useStore();
  const ready = useReady();
  const share = goal ? done / goal : 0;
  const reps = Object.values(counted).filter(Boolean).length;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4">
      <div className="relative w-full max-w-[210px]">
        <svg viewBox="0 0 200 200" className="block w-full -rotate-90" role="img" aria-label={`${pct(share * 100)} of the quarterly target closed`}>
          <circle cx="100" cy="100" r="84" fill="none" stroke="#ffffff1f" strokeWidth="17" />
          {share > 0 && (
            <motion.circle cx="100" cy="100" r="84" fill="none" stroke="var(--accent)" strokeWidth="17" strokeLinecap="round"
              initial={{ pathLength: 0 }} animate={{ pathLength: ready ? Math.min(share, 1) : 0 }} transition={{ duration: animated ? 0.9 : 0, ease: 'easeOut' }} />
          )}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="text-[42px] leading-none font-bold tracking-tight"><Count value={share * 100} format={pct} /></span>
          <span className="mt-1 text-[13px] text-white/75">of Q4 target</span>
        </div>
      </div>
      <p className="text-center text-sm text-white/80">
        <b className="text-white">{money(done)}</b> closed of {money(goal)}<br />
        {!reps ? 'Turn on a rep to see progress' : done >= goal ? 'Target reached' : `${money(goal - done)} to go, 3 days left`}
      </p>
    </div>
  );
}

function Months({ closed }) {
  const { money, animated } = useStore();
  const ready = useReady();
  const [pick, setPick] = useState(NOW);
  const [hover, setHover] = useState(null);
  const data = useMemo(() => MONTHS.map((_, m) => stats(closed, [m])), [closed]);
  const max = Math.max(...data.map((x) => x.revenue), 1);
  const sel = data[pick];
  const best = [...sel.won].sort((a, b) => b.value - a.value)[0];
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-end justify-between gap-3">
        <p className="text-[28px] leading-none font-bold tracking-tight"><Count value={sel.revenue} format={money} /></p>
        <p className="text-sm text-white/75">{MONTHS[pick]}, {sel.count} {sel.count === 1 ? 'deal' : 'deals'}</p>
      </div>
      <div className="mt-8 flex min-h-36 flex-1 items-stretch" onMouseLeave={() => setHover(null)}>
        {data.map((x, m) => (
          <button key={m} type="button" aria-pressed={m === pick} aria-label={`${MONTHS[m]}: ${money(x.revenue)} won`}
            onClick={() => setPick(m)} onMouseEnter={() => setHover(m)} onFocus={() => setHover(m)} onBlur={() => setHover(null)}
            className="group relative flex min-w-0 flex-1 flex-col items-center rounded-md">
            <span className="relative flex w-full flex-1 items-end justify-center border-b border-white/20">
              <motion.span initial={{ height: 0 }} animate={{ height: ready ? `${(x.revenue / max) * 100}%` : 0 }}
                transition={{ duration: animated ? 0.6 : 0, delay: animated && !ready ? m * 0.03 : 0, ease: 'easeOut' }}
                className={`relative block w-[62%] max-w-6 rounded-t-[5px] transition-colors ${m === pick ? 'bg-accent' : 'bg-white/28 group-hover:bg-white/45'}`}>
                {hover === m && <span className={`absolute bottom-full z-10 mb-1.5 rounded-lg bg-white px-2 py-1 text-[13px] font-bold whitespace-nowrap text-neutral-900 ${m < 2 ? 'left-0' : m > 9 ? 'right-0' : 'left-1/2 -translate-x-1/2'}`}>{money(x.revenue)}</span>}
              </motion.span>
            </span>
            <span className={`pt-1.5 text-[13px] ${m === pick ? 'font-bold' : 'text-white/70'}`}>{MONTHS[m][0]}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 truncate text-sm text-white/80">{best ? <>Largest: <b className="text-white">{best.company}</b>, {money(best.value)}</> : 'No deals closed this month'}</p>
    </div>
  );
}

export default function Overview({ period, go }) {
  const s = useStore();
  const { money, counted, tasks, settings } = s;
  const p = PERIODS[period];
  const closed = useMemo(() => closedDeals(s), [s.deals, counted]);
  const now = stats(closed, p.months);
  const was = p.prev && stats(closed, p.prev);
  const open = openDeals(s);
  const reps = TEAM.filter((x) => counted[x.id]).length;
  const everyone = closedDeals({ deals: s.deals, counted: Object.fromEntries(TEAM.map((x) => [x.id, true])) });
  const byRep = TEAM.map((x) => ({ ...x, total: sum(stats(everyone, p.months).won.filter((w) => w.owner === x.id)) }));
  const stages = STAGES.slice(0, 4).map((name) => ({ name, list: open.filter((x) => x.stage === name) }));
  const top = Math.max(...stages.map((x) => sum(x.list)), 1);
  const next = [...tasks].sort((a, b) => a.done - b.done || a.due - b.due).slice(0, 4);
  const recent = [...closed].reverse().filter((x) => x.won).sort((a, b) => b.month - a.month).slice(0, 4);

  return (
    <div className="grid gap-3.5">
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Kpi i={0} label="Revenue won" value={now.revenue} format={money} before={was?.revenue} note={p.vs} />
        <Kpi i={1} label="Open pipeline" value={sum(open)} format={money} note={`${open.length} open deals today`} />
        <Kpi i={2} label="Win rate" value={now.rate} format={pct} note={`${now.count} deals won in ${p.label}`} />
        <Kpi i={3} label="Average deal" value={now.average} format={money} before={was?.average} note={p.vs} />
      </div>
      <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        <Card i={4} title="Team" action={<span className="text-[13px] text-white/75">{reps} of 5 counted</span>}>
          <ul className="flex flex-1 flex-col justify-between">
            {byRep.map((x) => (
              <li key={x.id} className={`flex items-center gap-3 py-1 transition-opacity ${counted[x.id] ? '' : 'opacity-55'}`}>
                <Avatar name={x.name} />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{x.name}</p><p className="text-[13px] text-white/75">{x.role}</p></div>
                <span className="text-sm font-bold"><Count value={x.total} format={money} /></span>
                <Toggle on={counted[x.id]} label={`Count ${x.name} in totals`} onChange={(v) => s.merge('counted', { [x.id]: v })} />
              </li>
            ))}
          </ul>
        </Card>
        <Card i={5} title="Quarterly target"><Ring done={stats(closed, PERIODS.Quarter.months).revenue} goal={(settings.target * reps) / 5} /></Card>
        <Card i={6} title="Revenue by month" className="md:col-span-2 lg:col-span-1"><Months closed={closed} /></Card>

        <Card i={7} title="Pipeline by stage" action={<More onClick={() => go('pipeline')} label="Open pipeline" />}>
          <div className="flex flex-1 flex-col justify-between gap-3">
            {stages.map((x) => (
              <div key={x.name}>
                <div className="mb-1.5 flex justify-between gap-2 text-sm"><span>{x.name} <span className="text-white/70">{x.list.length}</span></span><b><Count value={sum(x.list)} format={money} /></b></div>
                <div className="h-2 rounded-full bg-white/10"><motion.div initial={{ width: 0 }} animate={{ width: `${(sum(x.list) / top) * 100}%` }} transition={{ duration: s.animated ? 0.7 : 0, delay: s.animated ? 0.8 : 0, ease: 'easeOut' }} className="h-full rounded-full bg-white/65" /></div>
              </div>
            ))}
          </div>
        </Card>
        <Card i={8} title="Next up" action={<More onClick={() => go('tasks')} label="Open tasks" />}>
          <ul>{next.map((x) => <TaskRow key={x.id} task={x} />)}</ul>
          {!next.length && <p className="text-sm text-white/75">Nothing scheduled. Add a task to plan your week.</p>}
        </Card>
        <Card i={9} title="Latest wins" className="md:col-span-2 lg:col-span-1">
          <ul className="flex flex-1 flex-col justify-between">
            {recent.map((x, k) => (
              <li key={k} className="flex min-h-11 items-center gap-3">
                <Avatar small name={TEAM.find((m) => m.id === x.owner).name} />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{x.company}</span>
                <span className="text-[13px] text-white/75">{MONTHS[x.month]}</span><b className="text-sm">{money(x.value)}</b>
              </li>
            ))}
          </ul>
          {!recent.length && <p className="text-sm text-white/75">Turn on a rep to see their wins.</p>}
        </Card>
      </div>
    </div>
  );
}

const More = ({ label, ...p }) => <button type="button" aria-label={label} {...p} className="-my-1.5 -mr-2 grid h-11 w-11 place-items-center rounded-full text-white/75 hover:bg-white/10 hover:text-white"><ChevronRight size={18} /></button>;

export const dueText = (d) => (d < 28 ? `Overdue, ${d} Dec` : d === 28 ? 'Today' : d === 29 ? 'Tomorrow' : `${d} Dec`);

export function TaskRow({ task, children }) {
  const { patch } = useStore();
  return (
    <li className="flex items-center gap-1">
      <button type="button" role="checkbox" aria-checked={task.done} onClick={() => patch('tasks', task.id, { done: !task.done })} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl text-left">
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border transition ${task.done ? 'border-accent bg-accent text-neutral-950' : 'border-white/45'}`}>{task.done && <Check size={15} strokeWidth={3} />}</span>
        <span className={`min-w-0 flex-1 text-sm leading-snug font-medium ${task.done ? 'text-white/65 line-through' : ''}`}>{task.text}</span>
        <span className="shrink-0 text-[13px] text-white/75">{task.done ? 'Done' : dueText(task.due)}</span>
      </button>
      {children}
    </li>
  );
}
