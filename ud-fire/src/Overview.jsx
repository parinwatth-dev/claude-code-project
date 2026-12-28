import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, Check, ChevronRight } from 'lucide-react';
import { FORECAST, FORESTS, PER_FOREST, PILOTS, SUGGESTED, TAMBON, forestShare, plusDays, season, share, thai } from './data.js';
import { useStore } from './store.jsx';
import { Card, Count, Ghost, Tabs, Toggle, useReady } from './ui.jsx';

const num = (n) => Math.round(n).toLocaleString('en-US');
const pct = (n) => `${Math.round(n)}%`;

function Kpi({ i, label, value, format = num, unit, down, note }) {
  return (
    <Card i={i}>
      <p className="text-sm text-white/80">{label}</p>
      <p className="mt-1 text-[clamp(24px,2.4vw,34px)] leading-tight font-bold"><Count value={value} format={format} /> <span className="text-base font-medium text-white/80">{unit}</span></p>
      <p className="mt-1 flex flex-wrap items-center gap-x-1 text-[13px] text-white/80">{down && <><ArrowDownRight size={15} /><b className="text-white">{down}</b></>}{note}</p>
    </Card>
  );
}

function Ring({ area, setArea }) {
  const { animated } = useStore();
  const ready = useReady();
  const p = PILOTS.find((x) => x.id === area), drop = ((p.y68 - p.y69) / p.y68) * 100;
  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-4">
      <Tabs label="พื้นที่นำร่อง" items={PILOTS.map((x) => x.name)} value={p.name} onChange={(n) => setArea(PILOTS.find((x) => x.name === n).id)} />
      <div className="relative w-full max-w-[196px]">
        <svg viewBox="0 0 200 200" className="block w-full -rotate-90" role="img" aria-label={`จุดความร้อน${p.name}ลดลง ${drop.toFixed(2)}%`}>
          <circle cx="100" cy="100" r="84" fill="none" stroke="#ffffff24" strokeWidth="17" />
          <motion.circle cx="100" cy="100" r="84" fill="none" stroke="var(--accent)" strokeWidth="17" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: ready ? drop / 100 : 0 }} transition={{ duration: animated ? 0.9 : 0, ease: 'easeOut' }} />
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="text-[36px] leading-none font-bold"><Count value={drop} format={(n) => `${n.toFixed(1)}%`} /></span>
          <span className="mt-1.5 text-[13px] text-white/80">ลดลงใน 1 ปี</span>
        </div>
      </div>
      <p className="text-center text-sm leading-relaxed text-white/85">จาก <b className="text-white">{p.y68}</b> เหลือ <b className="text-white">{p.y69}</b> จุด<br /><span className="text-[13px] text-white/75">เป็นแนวโน้มในพื้นที่ ฝนและอากาศมีผลร่วมด้วย</span></p>
    </div>
  );
}

function Bars({ area, setArea }) {
  const ready = useReady();
  const { animated } = useStore();
  const [year, setYear] = useState('y69');
  const [hover, setHover] = useState(null);
  const pilots = PILOTS.slice(1), max = 248;
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 items-stretch gap-6 pt-7" onMouseLeave={() => setHover(null)}>
        {pilots.map((p) => (
          <div key={p.id} className="flex flex-1 flex-col">
            <div className="flex min-h-40 flex-1 gap-2 border-b border-white/25">
              {['y68', 'y69'].map((y) => {
                const on = area === p.id && year === y;
                return (
                  <button key={y} type="button" aria-pressed={on} aria-label={`${p.name} ปี 25${y.slice(1)}: ${p[y]} จุด`} onClick={() => { setArea(p.id); setYear(y); }} onMouseEnter={() => setHover(p.id + y)}
                    className="group flex flex-1 items-end justify-center">
                    <motion.span initial={{ height: 0 }} animate={{ height: ready ? `${(p[y] / max) * 100}%` : 0 }} transition={{ duration: animated ? 0.6 : 0, ease: 'easeOut' }}
                      className={`relative block w-full max-w-12 rounded-t-[6px] transition-colors ${on ? 'bg-accent' : hover === p.id + y ? 'bg-white/50' : 'bg-white/30'}`}>
                      <b className="absolute inset-x-0 bottom-full mb-1 text-center text-sm">{p[y]}</b>
                    </motion.span>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 pt-1.5 text-center text-[13px] text-white/80"><span className="flex-1">2568</span><span className="flex-1">2569</span></div>
            <p className="mt-1 text-center text-sm font-semibold">{p.name}<span className="block text-[13px] font-normal text-white/75">{p.place}</span></p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Overview({ go }) {
  const s = useStore();
  const { counted, progress, tasks, reports } = s;
  const [area, setArea] = useState('all');
  const fire = season();
  const on = FORESTS.filter((f) => counted[f.id]);
  const total = (m) => on.reduce((t, f) => t + (progress[f.id]?.[m.id] || 0), 0);
  const rows = [
    ...PER_FOREST.slice(0, 2).map((m) => ({ ...m, done: total(m), goal: m.goal * on.length })),
    ...TAMBON.slice(0, 2).map((m) => ({ ...m, done: progress.tambon?.[m.id] || 0 })),
  ];
  const next = [...tasks].sort((a, b) => a.done - b.done || a.due.localeCompare(b.due)).slice(0, 4);
  return (
    <div className="grid gap-3.5">
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Kpi i={0} label={fire.on ? 'อยู่ในฤดูไฟ เหลืออีก' : 'ถึงฤดูไฟในอีก'} value={fire.days} unit="วัน" note="ฤดูไฟ ก.พ. ถึง เม.ย." />
        <Kpi i={1} label="เป้าพื้นที่ปลอดการเผา" value={320} unit="ไร่" note="ป่า 120 ไร่ สวนชายป่า 200 ไร่" />
        <Kpi i={2} label="จุดความร้อนพื้นที่นำร่อง ปี 2569" value={297} unit="จุด" note="ขุนยวมและน้ำมวบ" />
        <Kpi i={3} label="คาดการณ์ ต.สะเอียบ ฤดู 2570" value={FORECAST.value} unit="จุด" note={`ช่วง ${FORECAST.lo}–${FORECAST.hi} (ปี 2568 จริง ${FORECAST.last})`} />
      </div>
      <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        <Card i={4} title="ป่าชุมชน ต.สะเอียบ" action={<span className="text-[13px] text-white/80">นับรวม {on.length} จาก 4</span>}>
          <ul className="flex flex-1 flex-col justify-between gap-2">
            {FORESTS.map((f) => {
              const v = forestShare(progress[f.id]) * 100;
              return (
                <li key={f.id} className={`flex items-center gap-3 transition-opacity ${counted[f.id] ? '' : 'opacity-55'}`}>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex justify-between gap-2 text-sm"><b className="font-semibold">{f.name}</b><b><Count value={v} format={pct} /></b></div>
                    <div className="h-2 rounded-full bg-white/14"><motion.div initial={{ width: 0 }} animate={{ width: `${v}%` }} className="h-full rounded-full bg-white/75" /></div>
                  </div>
                  <Toggle on={counted[f.id]} label={`นับ${f.name}ในภาพรวม`} onChange={(x) => s.merge('counted', { [f.id]: x })} />
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[13px] text-white/75">เฉลี่ยจากหลุมดักความชื้น ลาดตระเวน และกติกาชุมชน</p>
        </Card>
        <Card i={5} title="จุดความร้อนลดลงเท่าไร"><Ring area={area} setArea={setArea} /></Card>
        <Card i={6} title="เทียบปี 2568 กับ 2569" className="md:col-span-2 lg:col-span-1"><Bars area={area} setArea={setArea} /></Card>

        <Card i={7} title="ความก้าวหน้ามาตรการ" action={<More onClick={() => go('measures')} label="เปิดหน้ามาตรการ" />}>
          <div className="flex flex-1 flex-col justify-between gap-3">
            {rows.map((m) => (
              <div key={m.id}>
                <div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="min-w-0">{m.name}</span><span className="shrink-0"><b>{m.done.toLocaleString('en-US')}</b> / {m.goal.toLocaleString('en-US')} {m.unit}</span></div>
                <div className="h-2 rounded-full bg-white/14"><motion.div initial={{ width: 0 }} animate={{ width: `${m.goal ? share(m.done, m.goal) * 100 : 0}%` }} className="h-full rounded-full bg-white/75" /></div>
              </div>
            ))}
          </div>
        </Card>
        <Card i={8} title="งานถัดไป" action={<More onClick={() => go('tasks')} label="เปิดหน้างาน" />}>
          {next.length ? <ul>{next.map((t) => <TaskRow key={t.id} task={t} />)}</ul> : <NoTasks />}
        </Card>
        <Card i={9} title="รายงานล่าสุด" action={<More onClick={() => go('field')} label="เปิดหน้ารายงานภาคสนาม" />} className="md:col-span-2 lg:col-span-1">
          {reports.length ? (
            <ul className="divide-y divide-white/10">{reports.slice(0, 4).map((r) => (
              <li key={r.id} className="flex min-h-12 items-center justify-between gap-3 text-sm"><span className="min-w-0"><b className="font-semibold">{r.type}</b> <span className="text-white/80">{FORESTS.find((f) => f.id === r.forest)?.name}</span></span><span className="shrink-0 text-[13px] text-white/80">{thai(r.date)}</span></li>
            ))}</ul>
          ) : <div className="flex flex-1 flex-col items-start justify-center gap-3"><p className="text-sm text-white/85">ยังไม่มีรายงานจากภาคสนาม</p><Ghost onClick={() => go('field')}>เริ่มบันทึก</Ghost></div>}
        </Card>
      </div>
      <p className="text-[13px] leading-relaxed text-white/75">ที่มา: รายงานผลผลิตโครงการ วช. 2568 (N71E680177) และเอกสารข้อเสนอ สวก. ต.สะเอียบ ธันวาคม 2569 คาดการณ์ ต.สะเอียบ นับจาก VIIRS ทั้งตำบล จึงเทียบกับตัวเลขพื้นที่นำร่องโดยตรงไม่ได้ ความก้าวหน้ามาจากที่ผู้ใช้บันทึกในแอปนี้</p>
    </div>
  );
}

const More = ({ label, ...p }) => <button type="button" aria-label={label} {...p} className="-my-1.5 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"><ChevronRight size={18} /></button>;

export function NoTasks() {
  const { add, locked } = useStore();
  return (
    <div className="flex flex-1 flex-col items-start justify-center gap-3">
      <p className="text-sm leading-relaxed text-white/85">ยังไม่มีงาน เริ่มจากงานก่อนฤดูไฟ {SUGGESTED.length} รายการตามแผนโครงการ แล้วปรับแก้ได้</p>
      <Ghost disabled={locked} onClick={() => SUGGESTED.forEach((text, i) => add('tasks', { text, due: plusDays(7 * (i + 1)), done: false }))}>เพิ่มงานก่อนฤดูไฟ</Ghost>
    </div>
  );
}

export function TaskRow({ task, children }) {
  const { put, today, locked } = useStore();
  const { id, ...body } = task;
  const late = !task.done && task.due < today;
  return (
    <li className="flex items-center gap-1">
      <button type="button" role="checkbox" aria-checked={task.done} disabled={locked} onClick={() => put('tasks', id, { ...body, done: !task.done })} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl py-1.5 text-left">
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border transition ${task.done ? 'border-accent bg-accent text-neutral-950' : 'border-white/50'}`}>{task.done && <Check size={15} strokeWidth={3} />}</span>
        <span className={`min-w-0 flex-1 text-sm leading-snug font-medium ${task.done ? 'text-white/70 line-through' : ''}`}>{task.text}</span>
        <span className={`shrink-0 text-[13px] ${late ? 'font-semibold text-accent' : 'text-white/80'}`}>{late ? 'เลยกำหนด ' : ''}{task.due === today ? 'วันนี้' : thai(task.due, { day: 'numeric', month: 'short' })}</span>
      </button>
      {children}
    </li>
  );
}
