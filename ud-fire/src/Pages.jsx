import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, MapPin, Minus, Plus, Trash2 } from 'lucide-react';
import { ACCENTS, FORESTS, placeOf, PER_FOREST, REPORT_TYPES, STATUSES, TAMBON, forestShare, plusDays, share, thai } from './data.js';
import { useStore } from './store.jsx';
import { NoTasks, TaskRow } from './Overview.jsx';
import { Card, Count, Ghost, Primary, Tabs, Toggle } from './ui.jsx';

const label = 'grid min-w-0 grid-cols-1 gap-1.5 text-sm font-semibold';
const bin = 'grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/75 hover:bg-white/10 hover:text-white';

function Measure({ m, group }) {
  const { progress, put, locked } = useStore();
  const now = progress[group]?.[m.id] || 0;
  const set = (n) => put('progress', group, { ...progress[group], [m.id]: Math.max(0, Math.min(99999, Math.round(n * 10) / 10 || 0)) });
  const round = 'grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/20 bg-white/8 hover:bg-white/16 disabled:opacity-40';
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="min-w-40 flex-1 text-sm font-semibold">{m.name}<span className="block text-[13px] font-normal text-white/80">เป้า {m.goal.toLocaleString('en-US')} {m.unit}</span></p>
        <div className="flex items-center gap-2">
          <button type="button" aria-label={`ลด ${m.name}`} disabled={locked || !now} onClick={() => set(now - m.step)} className={round}><Minus size={16} /></button>
          <input id={`${group}-${m.id}`} aria-label={`${m.name} ที่ทำแล้ว`} type="number" min="0" step={m.step} disabled={locked} value={now} onChange={(e) => set(Number(e.target.value))} className="field !w-24 !px-2 text-center font-bold" />
          <button type="button" aria-label={`เพิ่ม ${m.name}`} disabled={locked} onClick={() => set(now + m.step)} className={round}><Plus size={16} /></button>
        </div>
      </div>
      <div className="mt-2.5 h-2 rounded-full bg-white/14"><motion.div initial={{ width: 0 }} animate={{ width: `${share(now, m.goal) * 100}%` }} className={`h-full rounded-full ${now >= m.goal ? 'bg-accent' : 'bg-white/75'}`} /></div>
    </li>
  );
}

export function Measures() {
  const { progress } = useStore();
  const [name, setName] = useState(FORESTS[0].name);
  const f = FORESTS.find((x) => x.name === name);
  return (
    <div className="grid items-start gap-3.5 lg:grid-cols-2">
      <Card i={0} title="รายป่าชุมชน" action={<b className="text-xl"><Count value={forestShare(progress[f.id]) * 100} format={(n) => `${Math.round(n)}%`} /></b>}>
        <div className="-mx-1 overflow-x-auto px-1 pb-1"><Tabs label="ป่าชุมชน" items={FORESTS.map((x) => x.name)} value={name} onChange={setName} /></div>
        <ul className="divide-y divide-white/10">{PER_FOREST.map((m) => <Measure key={f.id + m.id} m={m} group={f.id} />)}</ul>
        <p className="mt-2 text-[13px] leading-relaxed text-white/80">ประชาชนและโครงการไม่ใช้ไฟในพื้นที่ต้นแบบ การชิงเผาตามหลักวิชาการทำได้เฉพาะหน่วยงานที่มีอำนาจตามกฎหมาย</p>
      </Card>
      <Card i={1} title="ทั้งตำบลสะเอียบ"><ul className="divide-y divide-white/10">{TAMBON.map((m) => <Measure key={m.id} m={m} group="tambon" />)}</ul></Card>
    </div>
  );
}

export function Field({ go }) {
  const { mode, reports, draft, merge, add, put, clearDraft, locked, setNotice } = useStore();
  const [tab, setTab] = useState('ทั้งหมด');
  const set = (k) => (e) => merge('draft', { [k]: e.target.value });
  const list = reports.filter((r) => tab === 'ทั้งหมด' || r.status === tab);
  const moist = draft.type === 'วัดความชื้นดิน';
  const submit = (e) => {
    e.preventDefault();
    add('reports', { ...draft, detail: draft.detail.trim(), moisture: moist ? draft.moisture : '', status: 'ใหม่' });
    clearDraft(); setTab('ทั้งหมด');
  };
  const copy = async () => {
    const cell = (x) => { const s = String(x ?? ''); return `"${(/^[=+\-@]/.test(s) && Number.isNaN(Number(s)) ? "'" + s : s).replaceAll('"', '""')}"`; };
    const rows = [['ประเภท', 'พื้นที่', 'วันที่', 'รายละเอียด', 'ความชื้นดิน (%)', 'ละติจูด', 'ลองจิจูด', 'สถานะ'], ...reports.map((r) => [r.type, placeOf(r), r.date, r.detail, r.moisture, r.lat, r.lon, r.status])];
    try { await navigator.clipboard.writeText(rows.map((r) => r.map(cell).join(',')).join('\n')); setNotice(`คัดลอก ${reports.length} รายการแล้ว วางใน Sheets หรือ Excel ได้`); } catch { setNotice('เบราว์เซอร์ไม่อนุญาตให้คัดลอก'); }
  };
  return (
    <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <Card i={0} title="บันทึกรายงาน">
        <form onSubmit={submit} className="grid gap-3.5">
          <label className={label}>ประเภท<select id="r-type" value={draft.type} onChange={set('type')} className="field font-normal">{REPORT_TYPES.map((x) => <option key={x}>{x}</option>)}</select></label>
          {draft.type === REPORT_TYPES[0] && <p className="rounded-xl bg-accent px-3.5 py-2.5 text-sm leading-relaxed font-semibold text-neutral-950">ไฟกำลังลุกลาม โทร 1362 หรือ 199 ทันที แอปนี้ไม่ได้แจ้งเจ้าหน้าที่ให้อัตโนมัติ</p>}
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>พื้นที่<select id="r-forest" value={draft.forest} onChange={set('forest')} className="field font-normal">{FORESTS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}<option value="other">พื้นที่อื่น</option></select></label>
            <label className={label}>วันที่<input id="r-date" type="date" required value={draft.date} onChange={set('date')} className="field font-normal" /></label>
          </div>
          {draft.forest === 'other' && <label className={label}>ชื่อสถานที่<input id="r-place" required maxLength={120} value={draft.place || ''} onChange={set('place')} placeholder="หมู่บ้าน ตำบล อำเภอ จังหวัด" className="field font-normal" /></label>}
          {moist && <label className={label}>ความชื้นดิน (%)<input id="r-moist" type="number" required min="0" max="100" step="0.1" value={draft.moisture} onChange={set('moisture')} className="field font-normal" /></label>}
          <label className={label}>รายละเอียด<textarea id="r-detail" rows={3} maxLength={1000} value={draft.detail} onChange={set('detail')} placeholder="สิ่งที่พบ ขนาดพื้นที่ การดำเนินการ" className="field py-3 font-normal" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>ละติจูด<input id="r-lat" type="number" step="any" min="5" max="21" required={!!draft.lon} value={draft.lat} onChange={set('lat')} className="field font-normal" /></label>
            <label className={label}>ลองจิจูด<input id="r-lon" type="number" step="any" min="97" max="106" required={!!draft.lat} value={draft.lon} onChange={set('lon')} className="field font-normal" /></label>
          </div>
          <Ghost type="button" onClick={() => go('map')}><MapPin size={16} />เลือกพิกัดจากแผนที่</Ghost>
          <Primary disabled={locked}>บันทึกรายงาน</Primary>
          <p className="text-[13px] leading-relaxed text-white/85">{mode === 'shared' ? 'รายงานเห็นได้เฉพาะผู้ร่วมแก้ไขและสมาชิกองค์กรเดียวกับเจ้าของหน้า' : 'รายงานเก็บในเบราว์เซอร์นี้เท่านั้น ไม่ได้ส่งถึงเจ้าหน้าที่'} พบไฟป่าโทร <a className="font-bold underline" href="tel:1362">1362</a> เหตุเพลิงไหม้โทร <a className="font-bold underline" href="tel:199">199</a></p>
        </form>
      </Card>
      <Card i={1} title={`รายงาน ${reports.length} รายการ`} action={reports.length > 0 && <Ghost onClick={copy}><Copy size={16} />คัดลอก CSV</Ghost>}>
        <div className="mb-2 overflow-x-auto"><Tabs label="สถานะ" items={['ทั้งหมด', ...STATUSES]} value={tab} onChange={setTab} /></div>
        <ul className="divide-y divide-white/10">
          {list.map(({ id, ...r }) => (
            <li key={id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <div className="min-w-48 flex-1 text-sm"><b className="font-semibold">{r.type}{r.moisture && ` ${r.moisture}%`}</b><p className="text-[13px] text-white/80">{placeOf(r)}, {thai(r.date)}{r.lat && `, ${r.lat}, ${r.lon}`}</p>{r.detail && <p className="mt-1 leading-relaxed break-words whitespace-pre-wrap text-white/90">{r.detail}</p>}</div>
              <select id={`status-${id}`} aria-label={`สถานะ ${r.type}`} disabled={locked} value={r.status} onChange={(e) => put('reports', id, { ...r, status: e.target.value })} className="min-h-11 rounded-xl border border-white/20 bg-white/8 px-3 text-sm">{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
              <button type="button" aria-label={`ลบรายงาน ${r.type}`} disabled={locked} onClick={() => put('reports', id, null)} className={bin}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
        {!list.length && <p className="py-10 text-center text-sm text-white/85">{reports.length ? 'ไม่มีรายงานในสถานะนี้' : 'ยังไม่มีรายงาน รายการแรกจะแสดงที่นี่และบนแผนที่ถ้ามีพิกัด'}</p>}
      </Card>
    </div>
  );
}

export function Tasks() {
  const { tasks, add, put, locked } = useStore();
  const [tab, setTab] = useState('ค้างอยู่');
  const [text, setText] = useState('');
  const [due, setDue] = useState(plusDays(7));
  const done = tasks.filter((x) => x.done).length;
  const list = tasks.filter((x) => (tab === 'เสร็จแล้ว' ? x.done : !x.done)).sort((a, b) => a.due.localeCompare(b.due));
  return (
    <div className="grid items-start gap-3.5 lg:grid-cols-3">
      <Card i={0} title="รายการงาน" className="lg:col-span-2" action={<Tabs label="สถานะงาน" items={['ค้างอยู่', 'เสร็จแล้ว']} value={tab} onChange={setTab} />}>
        {!tasks.length ? <NoTasks /> : <ul className="divide-y divide-white/10">{list.map((x) => <TaskRow key={x.id} task={x}><button type="button" aria-label={`ลบ ${x.text}`} disabled={locked} onClick={() => put('tasks', x.id, null)} className={bin}><Trash2 size={16} /></button></TaskRow>)}</ul>}
        {tasks.length > 0 && !list.length && <p className="py-8 text-center text-sm text-white/85">ไม่มีงานในหมวดนี้</p>}
      </Card>
      <div className="grid gap-3.5">
        <Card i={1} title="เพิ่มงาน">
          <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; add('tasks', { text: text.trim(), due, done: false }); setText(''); setTab('ค้างอยู่'); }}>
            <label className={label}>งาน<input id="t-text" required maxLength={200} value={text} onChange={(e) => setText(e.target.value)} className="field font-normal" /></label>
            <label className={label}>กำหนดเสร็จ<input id="t-due" type="date" required value={due} onChange={(e) => setDue(e.target.value)} className="field font-normal" /></label>
            <Primary disabled={locked}><Plus size={17} />เพิ่มงาน</Primary>
          </form>
        </Card>
        <Card i={2} title="เสร็จแล้ว">
          <p className="text-[34px] leading-none font-bold"><Count value={done} /> <span className="text-base font-medium text-white/80">จาก {tasks.length} งาน</span></p>
          <div className="mt-4 h-2 rounded-full bg-white/14"><motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%` }} /></div>
        </Card>
      </div>
    </div>
  );
}

export function Preferences() {
  const { settings, merge, mode } = useStore();
  const row = (key, name, hint) => <div className="flex items-center justify-between gap-4 py-2"><p className="text-sm font-semibold">{name}<span className="block text-[13px] font-normal text-white/80">{hint}</span></p><Toggle label={name} on={settings[key]} onChange={(v) => merge('settings', { [key]: v })} /></div>;
  return (
    <div className="grid gap-3.5 lg:grid-cols-2">
      <Card i={0} title="สีเน้น">
        <div className="grid grid-cols-2 gap-2.5">{Object.entries(ACCENTS).map(([name, hex]) => (
          <button key={name} type="button" aria-pressed={settings.accent === name} onClick={() => merge('settings', { accent: name })} className={`flex min-h-14 items-center gap-2.5 rounded-2xl border px-3 text-sm font-semibold ${settings.accent === name ? 'border-white/60 bg-white/14' : 'border-white/14 hover:bg-white/8'}`}>
            <span style={{ background: hex }} className="grid h-7 w-7 place-items-center rounded-full text-neutral-950">{settings.accent === name && <Check size={16} strokeWidth={3} />}</span>{name}
          </button>
        ))}</div>
      </Card>
      <Card i={1} title="การแสดงผล">
        {row('motion', 'ภาพเคลื่อนไหว', 'การโหลดการ์ดและตัวเลขนับขึ้น')}
        {row('dim', 'หรี่ภาพพื้นหลัง', 'อ่านง่ายขึ้นในที่แสงจ้า')}
      </Card>
      <Card i={2} title="ที่เก็บข้อมูล"><p className="text-sm leading-relaxed text-white/90">{mode === 'shared' ? 'รายงาน งาน และความก้าวหน้าใช้ร่วมกันเฉพาะผู้ร่วมแก้ไขและสมาชิกองค์กรเดียวกับเจ้าของหน้า คนทั่วไปมองไม่เห็น' : mode === 'connecting' ? 'กำลังเชื่อมต่อฐานข้อมูลร่วม' : 'รายงาน งาน และความก้าวหน้าเก็บในเบราว์เซอร์นี้เท่านั้น'} การตั้งค่าและไฟล์จุดความร้อนที่นำเข้าเก็บในเบราว์เซอร์นี้เสมอ</p></Card>
      <Card i={3} title="เกี่ยวกับ">
        <p className="text-sm leading-relaxed text-white/90">UD-FIRE พัฒนาโดย ผศ.ปริญวัฒน์ ธนศิรเธียรชัย มหาวิทยาลัยราชภัฏสวนสุนันทา ระบบหลักอยู่ที่ <a className="underline" href="https://www.udfire.com">udfire.com</a></p>
        <p className="mt-3 text-[13px] leading-relaxed text-white/80">ภาพพื้นหลังโดย eflon, <a className="underline" href="https://www.flickr.com/photos/eflon/5598505681">Flickr</a>, <a className="underline" href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a> แปลงเป็นขาวดำ เป็นภาพบรรยากาศ ไม่ใช่พื้นที่โครงการ</p>
      </Card>
    </div>
  );
}
