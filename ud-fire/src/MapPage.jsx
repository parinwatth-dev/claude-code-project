import { useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Crosshair, Minus, Plus, Upload } from 'lucide-react';
import terrain from './terrain.jpg?inline';
import { CELL, CENTER, REAL, RING, SIZE, advice, cellAt, cellInfo, inside, level, plusDays, readCsv, riskGrid, toXY } from './data.js';
import { useStore } from './store.jsx';
import { Card, Count, Dialog, Ghost, Primary, Tabs, Toggle } from './ui.jsx';

const EDGE = `M${RING.map(([a, b]) => toXY(a, b).map((n) => n.toFixed(1)).join(' ')).join('L')}Z`;
const be = (y) => String(Number(y) + 543);

export default function MapPage({ go }) {
  const s = useStore();
  const { spots, reports } = s;
  const [show, setShow] = useState({ spots: true, grid: true, reports: true });
  const [year, setYear] = useState('ทุกปี');
  const [pick, setPick] = useState(null);
  const [loading, setLoading] = useState(false);
  const source = spots || REAL;
  const years = useMemo(() => [...new Set(source.map((x) => x.date.slice(0, 4)))].sort().slice(-5), [source]);
  const active = years.map(be).includes(year) ? year : 'ทุกปี';
  const shown = useMemo(() => (active === 'ทุกปี' ? source : source.filter((x) => be(x.date.slice(0, 4)) === active)), [source, active]);
  const grid = useMemo(() => riskGrid(shown), [shown]);
  const cell = pick === null ? null : grid.find((c) => c.id === pick) || cellInfo(pick);
  const pins = reports.filter((r) => r.lat && r.lon && inside(+r.lat, +r.lon));

  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center gap-3">
        {years.length > 1 && <div className="max-w-full overflow-x-auto"><Tabs label="ปี" items={['ทุกปี', ...years.map(be)]} value={active} onChange={setYear} /></div>}
        <Ghost onClick={() => setLoading(true)}><Upload size={16} />นำเข้าจุดความร้อน (CSV)</Ghost>
        {spots && <Ghost onClick={() => { s.setSpots(null); setPick(null); }}>ล้างข้อมูลที่นำเข้า</Ghost>}
      </div>
      <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Card i={0} className="!p-2.5">
          <Terrain show={show} shown={shown} grid={grid} pins={pins} pick={pick} setPick={setPick} />
        </Card>
        <div className="grid gap-3.5">
          <Card i={1} title="ชั้นข้อมูล">
            {[['grid', 'ตารางความเสี่ยง 375 ม.', grid.filter((c) => c.score >= 40).length, 'กริดเสี่ยงสูงขึ้นไป'], ['spots', 'จุดความร้อน', shown.length, 'จุด'], ['reports', 'รายงานภาคสนาม', pins.length, 'จุดที่มีพิกัด']].map(([k, name, n, unit]) => (
              <div key={k} className="flex items-center justify-between gap-3">
                <p className="text-sm"><b className="font-semibold">{name}</b><span className="block text-[13px] text-white/80"><Count value={n} /> {unit}</span></p>
                <Toggle label={name} on={show[k]} onChange={(v) => setShow({ ...show, [k]: v })} />
              </div>
            ))}
          </Card>
          {cell ? (
            <Card i={2} title={`ความเสี่ยง${level(cell.score)}`} action={<button type="button" onClick={() => setPick(null)} className="min-h-10 rounded-full px-3 text-sm text-white/85 hover:bg-white/10">ดูลำดับ</button>}>
              <p className="text-[38px] leading-none font-bold"><Count value={cell.score} /><span className="text-base font-medium text-white/80"> / 100</span></p>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                {[['จุดความร้อนในกริด', `${cell.count} จุด`], ['ปีที่พบ', cell.years.map(be).join(', ') || 'ไม่พบ'], ['ความสูง', `${cell.ele.toLocaleString('en-US')} ม.`], ['ความลาดชัน', `${cell.slope}°`]].map(([a, b]) => <div key={a}><dt className="text-[13px] text-white/80">{a}</dt><dd className="font-semibold">{b}</dd></div>)}
              </dl>
              <h3 className="mt-4 text-sm font-semibold">ข้อเสนอเบื้องต้น</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-white/90">{advice(cell).map((x) => <li key={x}>{x}</li>)}</ul>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Primary disabled={s.locked} onClick={() => { s.add('tasks', { text: `ตรวจพื้นที่เสี่ยง ${cell.lat.toFixed(4)}, ${cell.lon.toFixed(4)}`, due: plusDays(7), done: false }); go('tasks'); }}>เพิ่มเป็นงาน</Primary>
                <Ghost onClick={() => { s.merge('draft', { lat: cell.lat.toFixed(5), lon: cell.lon.toFixed(5) }); go('field'); }}>รายงานจุดนี้</Ghost>
              </div>
            </Card>
          ) : (
            <Card i={2} title="กริดที่ควรตรวจก่อน">
              {grid.length ? <ol>{grid.slice(0, 5).map((c, i) => (
                <li key={c.id}><button type="button" onClick={() => setPick(c.id)} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left text-sm hover:bg-white/10">
                  <span className="w-4 text-white/80">{i + 1}</span><span className="min-w-0 flex-1 tabular-nums">{c.lat.toFixed(4)}, {c.lon.toFixed(4)}<span className="block text-[13px] text-white/80">{c.count} จุด ชัน {c.slope}°</span></span><b className="text-lg">{c.score}</b>
                </button></li>
              ))}</ol> : <p className="text-sm text-white/85">ยังไม่มีจุดความร้อน นำเข้าไฟล์ CSV เพื่อเริ่มวิเคราะห์</p>}
            </Card>
          )}
        </div>
      </div>
      <p className="mt-3.5 text-[13px] leading-relaxed text-white/75">จุดความร้อนจริงจากดาวเทียม VIIRS S-NPP (NASA FIRMS) ในเขต ต.สะเอียบ เดือน ม.ค.–พ.ค. ปี 2564–2568 เส้นประคือเขตตำบล ปี 2569 ยังไม่มีในคลังข้อมูลรายปี คะแนนคำนวณจากไฟซ้ำหลายปี จำนวนจุด จุดข้างเคียง และความลาดชัน ใช้คัดกรองเบื้องต้น ไม่ใช่ผลจากโมเดล ML ของ UD-FIRE และต้องตรวจภาคสนามก่อนตัดสินใจ ความสูงจาก AWS Terrain Tiles ตำแหน่งตำบลจาก © OpenStreetMap contributors เขตตำบลจาก OpenGISData-Thailand (CC BY 4.0)</p>
      <AnimatePresence>{loading && <Import onClose={() => setLoading(false)} onDone={() => setPick(null)} />}</AnimatePresence>
    </>
  );
}

function Terrain({ show, shown, grid, pins, pick, setPick }) {
  const [v, setV] = useState({ z: 1, x: 0, y: 0 });
  const box = useRef(null), drag = useRef(null);
  const clamp = ({ z, x, y }) => { const w = box.current.clientWidth, m = w * (z - 1); return { z, x: Math.min(0, Math.max(-m, x)), y: Math.min(0, Math.max(-m, y)) }; };
  const zoom = (f) => setV((o) => { const z = Math.min(4, Math.max(1, o.z * f)), w = box.current.clientWidth / 2, k = z / o.z; return clamp({ z, x: w - (w - o.x) * k, y: w - (w - o.y) * k }); });
  const down = (e) => { drag.current = { px: e.clientX, py: e.clientY, x: v.x, y: v.y, moved: false }; };
  const move = (e) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.px, dy = e.clientY - d.py;
    if (Math.hypot(dx, dy) > 5) { if (!d.moved) box.current.setPointerCapture?.(e.pointerId); d.moved = true; }
    if (d.moved && v.z > 1) setV(clamp({ z: v.z, x: d.x + dx, y: d.y + dy }));
  };
  const up = (e) => {
    const d = drag.current; drag.current = null;
    if (!d || d.moved) return;
    const r = box.current.getBoundingClientRect(), k = SIZE / (r.width * v.z);
    setPick(cellAt(Math.min(SIZE - 1, Math.max(0, (e.clientX - r.left - v.x) * k)), Math.min(SIZE - 1, Math.max(0, (e.clientY - r.top - v.y) * k))));
  };
  const sel = pick === null ? null : cellInfo(pick), u = 1 / v.z;
  return (
    <div className="relative">
      <div ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} style={{ touchAction: v.z > 1 ? 'none' : 'pan-y' }}
        className={`relative aspect-square overflow-hidden rounded-[16px] bg-black ${v.z > 1 ? 'cursor-grab' : 'cursor-crosshair'}`}>
        <div style={{ transform: `translate(${v.x}px,${v.y}px) scale(${v.z})`, transformOrigin: '0 0' }} className="absolute inset-0">
          <img src={terrain} alt="" draggable={false} className="h-full w-full select-none" />
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="แผนที่ภูมิประเทศตำบลสะเอียบพร้อมจุดความร้อนและตารางความเสี่ยง" className="absolute inset-0 h-full w-full">
            {show.grid && grid.filter((c) => c.score >= 25).map((c) => <rect key={c.id} x={c.x + 1} y={c.y + 1} width={CELL - 2} height={CELL - 2} rx="3" fill="var(--accent)" opacity={c.score >= 60 ? 0.92 : c.score >= 40 ? 0.62 : 0.32} />)}
            {show.spots && shown.map((p, i) => { const [x, y] = toXY(p.lat, p.lon); return <circle key={i} cx={x} cy={y} r={(shown.length > 800 ? 4 : 6) * u} fill="#fff" stroke="#161618" strokeWidth={1.5 * u} />; })}
            {show.reports && pins.map((r) => { const [x, y] = toXY(+r.lat, +r.lon); return <path key={r.id} d={`M${x} ${y}l${-14 * u} ${-24 * u}a${15 * u} ${15 * u} 0 1 1 ${28 * u} 0z`} fill="#161618" stroke="#fff" strokeWidth={4 * u} />; })}
            <path d={EDGE} fill="none" stroke="#fff" strokeWidth={3 * u} strokeDasharray={`${12 * u} ${8 * u}`} />
            {sel && <rect x={sel.x - 3} y={sel.y - 3} width={CELL + 6} height={CELL + 6} rx="5" fill="none" stroke="#fff" strokeWidth={5 * u} />}
            <g transform={`translate(${CENTER}) scale(${u})`}><circle r="11" fill="none" stroke="#fff" strokeWidth="4" /><circle r="3" fill="#fff" /><text x="22" y="11" fontSize="34" fontWeight="700" fill="#fff" stroke="#161618" strokeWidth="8" paintOrder="stroke">สะเอียบ</text></g>
          </svg>
        </div>
      </div>
      <div className="absolute top-3 right-3 grid gap-2">
        {[['ขยาย', Plus, () => zoom(1.6)], ['ย่อ', Minus, () => zoom(1 / 1.6)], ['ดูทั้งพื้นที่', Crosshair, () => setV({ z: 1, x: 0, y: 0 })]].map(([n, I, f]) => <button key={n} type="button" aria-label={n} onClick={f} className="grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-smoke/90 hover:bg-neutral-700"><I size={18} /></button>)}
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-smoke/90 px-3 py-1.5 text-[13px]">
        {[['ปานกลาง', 0.32], ['สูง', 0.62], ['สูงมาก', 0.95]].map(([n, o]) => <span key={n} className="flex items-center gap-1.5"><i style={{ opacity: o }} className="h-3 w-3 rounded-[3px] bg-accent" />{n}</span>)}
      </div>
    </div>
  );
}

function Import({ onClose, onDone }) {
  const { setSpots } = useStore();
  const [text, setText] = useState('');
  const result = useMemo(() => (text.trim() ? readCsv(text) : null), [text]);
  const ok = result?.spots?.length > 0;
  return (
    <Dialog title="นำเข้าจุดความร้อน" onClose={onClose}>
      <p className="mb-4 text-sm leading-relaxed text-white/85">ใช้ไฟล์ CSV จาก NASA FIRMS (VIIRS หรือ MODIS) หรือไฟล์ที่มีคอลัมน์ latitude, longitude, acq_date เก็บไว้ในเบราว์เซอร์นี้เท่านั้น</p>
      <label className="grid gap-1.5 text-sm font-semibold">เลือกไฟล์<input id="csv-file" type="file" accept=".csv,text/csv,text/plain" onChange={async (e) => { const f = e.target.files[0]; if (f) setText(await f.text()); }} className="field !h-auto py-2.5 text-sm font-normal file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-3 file:py-1.5 file:font-semibold file:text-neutral-900" /></label>
      <label className="mt-4 grid gap-1.5 text-sm font-semibold">หรือวางข้อมูล<textarea id="csv-text" rows={4} value={text.slice(0, 4000)} onChange={(e) => setText(e.target.value)} placeholder={'latitude,longitude,acq_date\n18.6771,100.2052,2026-03-12'} className="field py-3 font-normal" /></label>
      <p role="status" className="mt-3 min-h-6 text-sm">{result?.error || (result && `พบในพื้นที่แผนที่ ${result.spots.length} จุด${result.outside ? ` นอกพื้นที่ ${result.outside} จุด` : ''}${result.bad ? ` อ่านไม่ได้ ${result.bad} แถว` : ''}`)}</p>
      <Primary className="mt-3 w-full disabled:opacity-40" disabled={!ok} onClick={() => { setSpots(result.spots); onDone(); onClose(); }}>แสดงบนแผนที่</Primary>
    </Dialog>
  );
}
