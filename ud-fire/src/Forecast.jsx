import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Crosshair, Minus, Plus, Search, X } from 'lucide-react';
import { plusDays } from './data.js';
import { useStore } from './store.jsx';
import { Card, Count, Ghost, Primary, Tabs, useReady } from './ui.jsx';

const num = (n) => Math.round(n).toLocaleString('en-US');
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const NEXT = '2570', KX = Math.cos((13 * Math.PI) / 180);
const W = 8.4 * KX, H = 14.95; // กรอบประเทศ หน่วยองศา
const CUTS = { density: [5, 15, 30, 60], count: [5, 20, 60, 200] };
// แต่ละจุดอยู่ได้ประเภทเดียว: ป่าอนุรักษ์มาก่อน ตามด้วยป่าสงวน แล้วจึงดูสิ่งปกคลุมดินนอกเขตป่า
// cats ชี้ไปที่คอลัมน์ใน national.json (land.a, land.c, land.p)
const TYPES = [
  { name: 'ป่าอนุรักษ์', cats: [0] },
  { name: 'ป่าสงวนแห่งชาติ', cats: [1, 2] },
  { name: 'ป่าสงวน ส่วนที่มีต้นไม้', short: 'ส่วนที่มีต้นไม้', cats: [1], sub: true },
  { name: 'ป่าสงวน ส่วนเกษตรและอื่นๆ', short: 'ส่วนเกษตรและอื่นๆ', cats: [2], sub: true },
  { name: 'พื้นที่เกษตรนอกเขตป่า', cats: [3] },
  { name: 'พื้นที่เมืองนอกเขตป่า', cats: [4] },
  { name: 'สวนไม้ น้ำ และอื่นๆ นอกเขตป่า', cats: [5] },
];
const LAND = TYPES.map((t) => t.name);
const add = (l, f) => TYPES[l].cats.reduce((s, c) => s + f(c), 0);
/** จำนวนจุดของตำบล i ปี y (2555–2568 หรือ 2570) ในประเภทพื้นที่ l (-1 = ทั้งตำบล) */
const amount = (d, i, y, l) => {
  if (y === NEXT) return l < 0 ? d.p[i] : add(l, (c) => d.land.p[i][c]);
  const j = y - 2555, v = d.land.c[i];
  return l < 0 ? d.v[i][j] : add(l, (c) => (c < 5 ? v[c * 14 + j] : d.v[i][j] - v[j] - v[14 + j] - v[28 + j] - v[42 + j] - v[56 + j]));
};
const areaOf = (d, i, l) => (l < 0 ? d.area[i] : add(l, (c) => d.land.a[i][c]));
// พื้นที่เล็กเกินไปทำให้ค่าต่อพื้นที่พุ่งเกินจริง จึงใช้ขั้นต่ำ 5 ตร.กม. หรือ 10% ของตำบล
const perArea = (d, i, v, l) => (v / Math.max(areaOf(d, i, l), l < 0 ? 1 : Math.max(5, d.area[i] * 0.1))) * 100;
const LEVELS = ['ต่ำ', 'ปานกลาง', 'ค่อนข้างสูง', 'สูง', 'สูงมาก'];
const FILL = [0.1, 0.28, 0.48, 0.72, 1];

let cache;
/** โหลดข้อมูลรายตำบลทั่วประเทศครั้งเดียว แล้วเตรียมรูปเขตตำบลไว้วาด */
const load = () => (cache ||= fetch('national.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
  const draw = (rings) => {
    const path = new Path2D(), box = [99, 99, -99, -99];
    for (const r of rings) {
      let x = 0, y = 0;
      for (let i = 0; i < r.length; i += 2) {
        x += r[i]; y += r[i + 1];
        const px = (x / 1000 - 0.3) * KX, py = 15.5 - y / 1000;
        i ? path.lineTo(px, py) : path.moveTo(px, py);
        box[0] = Math.min(box[0], px); box[1] = Math.min(box[1], py); box[2] = Math.max(box[2], px); box[3] = Math.max(box[3], py);
      }
      path.closePath();
    }
    return { path, box };
  };
  d.shape = d.geo.map(draw);
  d.zone = { pa: draw(d.pa).path, nrf: draw(d.nrf).path };
  d.community = draw(Object.values(d.cf).flat().flatMap((x) => x.g)).path;
  delete d.geo; delete d.pa; delete d.nrf;
  d.province = d.a.map((a) => d.amp[a][0]);
  d.key = d.name.map((n, i) => `${n} ${d.amp[d.a[i]][1]} ${d.pro[d.province[i]]}`);
  return d;
}).catch((e) => { cache = null; throw e; }));

const where = (d, i) => `อ.${d.amp[d.a[i]][1]} จ.${d.pro[d.province[i]]}`;

export default function Forecast({ go }) {
  const [d, setD] = useState(null);
  const [fail, setFail] = useState(false);
  const start = () => { setFail(false); load().then(setD, () => setFail(true)); };
  useEffect(start, []);
  if (fail) return <Card title="โหลดข้อมูลรายตำบลไม่ได้"><p className="mb-4 text-sm leading-relaxed text-white/90">ไฟล์ national.json ต้องอยู่ข้าง index.html และเปิดผ่านเว็บเซิร์ฟเวอร์</p><Ghost onClick={start} className="self-start">ลองใหม่</Ghost></Card>;
  if (!d) return <div role="status" aria-label="กำลังโหลดข้อมูล 7,367 ตำบล" className="grid gap-3.5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"><div className="shimmer h-[560px] rounded-[22px]" /><div className="shimmer h-72 rounded-[22px] lg:h-[560px]" /></div>;
  return <National d={d} go={go} />;
}

function National({ d, go }) {
  const [year, setYear] = useState(NEXT);
  const [unit, setUnit] = useState('density');
  const [land, setLand] = useState(-1);
  const [zones, setZones] = useState('');
  const [pro, setPro] = useState(-1);
  const [pick, setPick] = useState(null);
  const [q, setQ] = useState('');
  const values = useMemo(() => {
    const raw = d.p.map((_, i) => amount(d, i, year, land));
    return unit === 'count' ? raw : raw.map((v, i) => perArea(d, i, v, land));
  }, [d, year, unit, land]);
  const sum = useMemo(() => d.p.reduce((s, _, i) => s + (pro < 0 || d.province[i] === pro ? amount(d, i, year, land) : 0), 0), [d, year, land, pro]);
  const order = useMemo(() => values.map((_, i) => i).sort((a, b) => values[b] - values[a]), [values]);
  const list = useMemo(() => {
    const words = q.trim().replace(/(ต\.|อ\.|จ\.|ตำบล|อำเภอ|จังหวัด)/g, ' ').split(/\s+/).filter(Boolean);
    return order.filter((i) => (pro < 0 || d.province[i] === pro) && words.every((w) => d.key[i].includes(w)));
  }, [order, q, pro]);
  const total = useMemo(() => d.p.reduce((s, x) => s + x, 0), [d]);
  const { rounds, nat, natp } = d.val, best = rounds.at(-1), ratio = nat.map((n, i) => n / natp[i]);
  const fmt = (v) => (unit === 'density' ? v.toFixed(1) : num(v));
  const names = useMemo(() => d.pro.map((n, i) => [n, i]).sort((a, b) => a[0].localeCompare(b[0], 'th')), [d]);

  return (
    <div className="grid gap-3.5">
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[['คาดการณ์ทั้งประเทศ ฤดู 2570', total, num, 'จุด', `ถ้าพลาดเท่าปีก่อนๆ จะอยู่ราว ${num((total * Math.min(...ratio)) / 1000)},000–${num((total * Math.max(...ratio)) / 1000)},000`],
          ['ตำบลที่คาดเกิน 60 จุด/100 ตร.กม.', d.p.filter((v, i) => (v / Math.max(d.area[i], 1)) * 100 >= 60).length, num, 'ตำบล', `จาก ${num(d.p.length)} ตำบล`],
          ['คลาดเคลื่อนเฉลี่ยเมื่อทดสอบย้อนหลัง', mean(best.mae), (n) => n.toFixed(1), 'จุด/ตำบล', `ค่าจริงเฉลี่ย ${(mean(nat) / d.p.length).toFixed(1)} จุด/ตำบล`],
          ['ทายกลุ่มเสี่ยงสุด 10% ถูก', best.top10 * 100, num, '%', 'เฉลี่ยจากการทดสอบ 9 ปี'],
        ].map(([label, value, f, u, note], i) => (
          <Card key={label} i={i}><p className="text-sm text-white/80">{label}</p><p className="mt-1 text-[clamp(24px,2.4vw,34px)] leading-tight font-bold"><Count value={value} format={f} /> <span className="text-base font-medium text-white/80">{u}</span></p><p className="mt-1 text-[13px] text-white/80">{note}</p></Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select aria-label="ปีที่แสดง" value={year} onChange={(e) => setYear(e.target.value)} className="field !w-auto font-semibold">
          <option value={NEXT}>คาดการณ์ 2570</option>
          {Array.from({ length: 14 }, (_, i) => 2568 - i).map((y) => <option key={y} value={y}>ค่าจริง {y}</option>)}
        </select>
        <select aria-label="จังหวัด" value={pro} onChange={(e) => { setPro(+e.target.value); setPick(null); }} className="field !w-auto max-w-[190px]">
          <option value={-1}>ทุกจังหวัด</option>{names.map(([n, i]) => <option key={i} value={i}>{n}</option>)}
        </select>
        <select id="land" aria-label="ประเภทพื้นที่" value={land} onChange={(e) => setLand(+e.target.value)} className="field !w-auto max-w-full font-semibold">
          <option value={-1}>ทุกประเภทพื้นที่</option>
          {LAND.map((n, i) => <option key={n} value={i}>{n}</option>)}
          <optgroup label="ยังไม่มีแนวเขตทั่วประเทศ"><option disabled>ป่าชุมชน (มีเฉพาะบางตำบลใน จ.น่าน)</option></optgroup>
        </select>
        <Tabs label="หน่วย" items={['ต่อ 100 ตร.กม.', 'จำนวนจุด']} value={unit === 'density' ? 'ต่อ 100 ตร.กม.' : 'จำนวนจุด'} onChange={(x) => setUnit(x === 'จำนวนจุด' ? 'count' : 'density')} />
        <select id="zones" aria-label="เส้นเขตบนแผนที่" value={zones} onChange={(e) => setZones(e.target.value)} className="field !w-auto">
          <option value="">ไม่แสดงเส้นเขตป่า</option><option value="pa">เส้นเขตป่าอนุรักษ์</option><option value="nrf">เส้นเขตป่าสงวน</option>
        </select>
      </div>

      <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card i={4} className="!p-2.5"><Country d={d} values={values} cuts={CUTS[unit]} pro={pro} pick={pick} setPick={setPick} label={`${year === NEXT ? 'คาดการณ์ 2570' : `ค่าจริง ${year}`} ${land < 0 ? '' : LAND[land]} รวม ${num(sum)} จุด`} fmt={fmt} unit={unit} zones={zones} /></Card>
        <div className="order-first grid min-w-0 gap-3.5 lg:order-none">
          {pick !== null && <Detail key={pick} d={d} i={pick} go={go} land={land} setLand={setLand} rank={order.indexOf(pick) + 1} onClose={() => setPick(null)} rankNote={`${year === NEXT ? 'คาดการณ์ 2570' : `ปี ${year}`} ${unit === 'density' ? 'ต่อพื้นที่' : 'ตามจำนวน'}${land < 0 ? '' : ` ใน${LAND[land]}`}`} />}
          <Card i={5} title={q || pro >= 0 ? `พบ ${num(list.length)} ตำบล` : `ตำบลสูงสุดของประเทศ${land < 0 ? '' : ` ใน${LAND[land]}`}`}>
            <label className="relative block"><Search size={18} className="pointer-events-none absolute top-3.5 left-3.5 text-white/80" /><input id="tambon-search" type="search" aria-label="ค้นหาตำบล อำเภอ หรือจังหวัด" placeholder="พิมพ์ชื่อตำบลของคุณ" value={q} onChange={(e) => setQ(e.target.value)} className="field !pl-11" /></label>
            <ol className="mt-2 max-h-60 lg:max-h-[420px] overflow-y-auto">
              {list.slice(0, 50).map((i) => (
                <li key={i}><button type="button" aria-pressed={pick === i} onClick={() => setPick(i)} className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left text-sm ${pick === i ? 'bg-white/14' : 'hover:bg-white/10'}`}>
                  <span className="min-w-0 flex-1"><b className="font-semibold">ต.{d.name[i]}</b><span className="block text-[13px] text-white/80">{where(d, i)}</span></span><b className="text-base tabular-nums">{fmt(values[i])}</b>
                </button></li>
              ))}
            </ol>
            {!list.length && <p className="mt-2 text-sm text-white/85">ไม่พบชื่อนี้ ลองพิมพ์เฉพาะบางส่วนของชื่อ</p>}
            {list.length > 50 && <p className="mt-2 text-[13px] text-white/80">แสดง 50 อันดับแรก ค้นหาหรือเลือกจังหวัดเพื่อดูตำบลอื่น</p>}
          </Card>
        </div>
      </div>
      <Card i={6} title="ประเภทพื้นที่แบ่งอย่างไร">
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-white/90">
          <li><b>ป่าอนุรักษ์</b> ตามแนวเขต 361 แห่ง (อุทยาน เขตรักษาพันธุ์สัตว์ป่า และอื่นๆ) มาตราส่วน 1:50,000</li>
          <li><b>ป่าสงวนแห่งชาติ</b> ตามแนวเขต 1,221 ป่าของกรมป่าไม้ (ชุดข้อมูลปี 2562) เฉพาะส่วนที่ไม่ซ้อนกับป่าอนุรักษ์ และยังไม่ได้หักที่ดิน ส.ป.ก. จึงแยกส่วนที่มีต้นไม้กับส่วนเกษตรและอื่นๆ ให้ดู ใช้รับรองแนวเขตตามกฎหมายไม่ได้</li>
          <li><b>เกษตร เมือง และอื่นๆ</b> นับเฉพาะนอกเขตป่าทั้งสอง จำแนกจากภาพดาวเทียมปี 2564 สวนยางและไม้ผลอยู่ในกลุ่มสวนไม้</li>
          <li><b>ป่าชุมชน</b> มีแนวเขตเฉพาะ ต.น้ำมวบ และ ต.ทุ่งศรีทอง จ.น่าน แสดงในรายละเอียดตำบล</li>
          <li>ค่าต่อ 100 ตร.กม. ของแต่ละประเภท ใช้พื้นที่ขั้นต่ำ 5 ตร.กม. หรือ 10% ของตำบล เพื่อไม่ให้พื้นที่เล็กมากมีค่าสูงเกินจริง</li>
          <li>ทดสอบย้อนหลัง 9 ปี คลาดเคลื่อนเฉลี่ยต่อตำบล: {['ป่าอนุรักษ์', 'ป่าสงวนส่วนที่มีต้นไม้', 'ป่าสงวนส่วนเกษตรและอื่นๆ', 'เกษตรนอกเขตป่า'].map((n, l) => `${n} ${d.land.mae[l].toFixed(1)} จุด (จริงเฉลี่ย ${d.land.mean[l].toFixed(1)})`).join(', ')}</li>
        </ul>
      </Card>
      <Proof val={d.val} />
      <p className="text-[13px] leading-relaxed text-white/75">จำนวนจุดความร้อนนับเดือน ม.ค.–พ.ค. ตามเขตปกครองทั้งตำบล จึงไม่ตรงกับตัวเลขพื้นที่นำร่องในรายงานโครงการ แบบจำลองนี้สร้างแยกจากโมเดลใน udfire.com ที่มา: NASA FIRMS (VIIRS S-NPP และ MODIS), ฝนจาก NASA POWER, ดัชนี Niño 3.4 จาก NOAA PSL, เขตตำบลจาก <a className="underline" href="https://github.com/chingchai/OpenGISData-Thailand">OpenGISData-Thailand</a> (<a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>) ป่าอนุรักษ์จาก <a className="underline" href="https://data.opendevelopmentmekong.net/dataset/thailand-protected-areas">Open Development Mekong</a> ป่าสงวนจาก <a className="underline" href="https://data.forest.go.th/dataset/reserve_forest">กรมป่าไม้</a> สิ่งปกคลุมดินจาก © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0) ปรับเส้นเขตให้ง่ายลงเพื่อแสดงผล</p>
    </div>
  );
}

function Country({ d, values, cuts, pro, pick, setPick, label, fmt, unit, zones }) {
  const { settings } = useStore();
  const box = useRef(null), canvas = useRef(null), drag = useRef(null);
  const [size, setSize] = useState([0, 0]);
  const [v, setV] = useState({ x: W / 2, y: H / 2, z: 1 }); // จุดกลางและกำลังขยาย
  const [tip, setTip] = useState(null);
  const fit = size[0] ? Math.min(size[0] / W, size[1] / H) * 0.97 : 1;
  const k = fit * v.z;
  useEffect(() => { const o = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height])); o.observe(box.current); return () => o.disconnect(); }, []);
  const focus = (ids, max) => {
    const b = ids.reduce((a, i) => { const s = d.shape[i].box; return [Math.min(a[0], s[0]), Math.min(a[1], s[1]), Math.max(a[2], s[2]), Math.max(a[3], s[3])]; }, [99, 99, -99, -99]);
    setV({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, z: Math.max(1, Math.min(max, Math.min(size[0] / (b[2] - b[0]), size[1] / (b[3] - b[1])) / fit * 0.85)) });
  };
  useEffect(() => { if (!size[0]) return; pro < 0 ? setV({ x: W / 2, y: H / 2, z: 1 }) : focus(d.province.flatMap((p, i) => (p === pro ? [i] : [])), 14); }, [pro, size[0] > 0]);
  useEffect(() => { if (pick === null || !size[0]) return; const s = d.shape[pick].box, x = (s[0] + s[2]) / 2, y = (s[1] + s[3]) / 2; setV((o) => ({ x, y, z: Math.max(o.z, 7) })); }, [pick]);

  useEffect(() => {
    const c = canvas.current, r = Math.min(devicePixelRatio || 1, 2);
    if (!size[0]) return;
    const id = requestAnimationFrame(() => {
      c.width = size[0] * r; c.height = size[1] * r;
      const g = c.getContext('2d'), accent = getComputedStyle(document.documentElement).getPropertyValue('--accent');
      g.setTransform(k * r, 0, 0, k * r, (size[0] / 2 - v.x * k) * r, (size[1] / 2 - v.y * k) * r);
      const l = v.x - size[0] / 2 / k, t = v.y - size[1] / 2 / k, rr = v.x + size[0] / 2 / k, bb = v.y + size[1] / 2 / k;
      d.shape.forEach(({ path, box: b }, i) => {
        if (b[2] < l || b[0] > rr || b[3] < t || b[1] > bb) return;
        const out = pro >= 0 && d.province[i] !== pro;
        g.globalAlpha = 1; g.fillStyle = '#38383c'; g.fill(path, 'evenodd');
        if (!out) { g.globalAlpha = FILL[cuts.filter((x) => values[i] >= x).length]; g.fillStyle = accent; g.fill(path, 'evenodd'); }
        if (v.z > 3) { g.globalAlpha = 0.55; g.strokeStyle = '#161618'; g.lineWidth = 0.8 / k; g.stroke(path); }
      });
      if (zones) { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 1.2 / k; g.stroke(d.zone[zones]); }
      if (v.z > 3) { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 1.5 / k; g.setLineDash([4 / k, 3 / k]); g.stroke(d.community); g.setLineDash([]); }
      if (pick !== null) { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 3 / k; g.stroke(d.shape[pick].path); }
    });
    return () => cancelAnimationFrame(id);
  }, [size, v, values, pro, pick, settings.accent, zones]);

  const at = (e) => {
    const r = canvas.current.getBoundingClientRect(), g = canvas.current.getContext('2d');
    const x = v.x + (e.clientX - r.left - size[0] / 2) / k, y = v.y + (e.clientY - r.top - size[1] / 2) / k;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    const i = d.shape.findIndex(({ path, box: b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && g.isPointInPath(path, x, y, 'evenodd'));
    g.restore();
    return i < 0 || (pro >= 0 && d.province[i] !== pro) ? null : i;
  };
  const clamp = (o) => ({ z: Math.min(40, Math.max(1, o.z)), x: Math.min(W, Math.max(0, o.x)), y: Math.min(H, Math.max(0, o.y)) });
  const zoom = (f) => setV((o) => (o.z * f <= 1 ? { x: W / 2, y: H / 2, z: 1 } : clamp({ ...o, z: o.z * f })));
  const move = (e) => {
    const g = drag.current;
    if (!g) { if (e.pointerType === 'mouse') { const i = at(e), r = box.current.getBoundingClientRect(); setTip(i === null ? null : { i, x: e.clientX - r.left, y: e.clientY - r.top }); } return; }
    const dx = e.clientX - g.px, dy = e.clientY - g.py;
    if (Math.hypot(dx, dy) > 5 && !g.moved) { g.moved = true; setTip(null); box.current.setPointerCapture?.(e.pointerId); }
    if (g.moved && v.z > 1) setV(clamp({ z: v.z, x: g.x - dx / k, y: g.y - dy / k }));
  };
  return (
    <div className="relative">
      <div ref={box} style={{ touchAction: v.z > 1 ? 'none' : 'pan-y' }} className={`relative h-[min(74vh,720px)] min-h-[440px] overflow-hidden rounded-[16px] bg-[#1b1b1d] ${v.z > 1 ? 'cursor-grab' : 'cursor-pointer'}`}
        onPointerDown={(e) => { drag.current = { px: e.clientX, py: e.clientY, x: v.x, y: v.y }; }} onPointerMove={move} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => setTip(null)}
        onPointerUp={(e) => { const g = drag.current; drag.current = null; if (g && !g.moved) { const i = at(e); if (i !== null) setPick(i); } }}>
        <canvas ref={canvas} role="img" aria-label={`แผนที่ประเทศไทยรายตำบล ${label} ใช้ช่องค้นหาและรายชื่อเพื่อดูค่าของแต่ละตำบล`} className="absolute inset-0 h-full w-full" />
        {tip && <p style={{ left: Math.min(tip.x + 14, size[0] - 210), top: Math.min(tip.y + 14, size[1] - 70) }} className="pointer-events-none absolute w-[200px] rounded-xl bg-white px-3 py-2 text-[13px] leading-snug text-neutral-900"><b>ต.{d.name[tip.i]}</b><br />{where(d, tip.i)}<br /><b>{fmt(values[tip.i])}</b> {unit === 'density' ? 'จุด/100 ตร.กม.' : 'จุด'}</p>}
      </div>
      <p className="pointer-events-none absolute top-3 left-3 max-w-[calc(100%-84px)] rounded-xl bg-white px-3 py-1.5 text-[13px] font-semibold text-neutral-900">{label}</p>
      <div className="absolute top-3 right-3 grid gap-2">
        {[['ขยาย', Plus, () => zoom(1.8)], ['ย่อ', Minus, () => zoom(1 / 1.8)], ['ดูทั้งประเทศ', Crosshair, () => setV({ x: W / 2, y: H / 2, z: 1 })]].map(([n, I, f]) => <button key={n} type="button" aria-label={n} onClick={f} className="grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-smoke/90 hover:bg-neutral-700"><I size={18} /></button>)}
      </div>
      <div className="pointer-events-none absolute right-3 bottom-3 rounded-xl bg-smoke/90 px-3 py-2 text-[13px]">
        <p className="mb-1 text-white/80">{unit === 'density' ? 'จุด/100 ตร.กม.' : 'จุด/ตำบล'}</p>
        {FILL.map((o, i) => <p key={o} className="flex items-center gap-2"><i className="relative h-3 w-4 overflow-hidden rounded-[3px] bg-[#38383c]"><i style={{ opacity: o }} className="absolute inset-0 bg-accent" /></i>{i === 0 ? `ต่ำกว่า ${cuts[0]}` : i === 4 ? `${cuts[3]} ขึ้นไป` : `${cuts[i - 1]}–${cuts[i]}`}</p>).reverse()}
      </div>
    </div>
  );
}

function Detail({ d, i, go, land, setLand, rank, rankNote, onClose }) {
  const s = useStore();
  const [set, setSet] = useState('VIIRS');
  const box = useRef(null);
  useEffect(() => { if (innerWidth < 1024) box.current.scrollIntoView({ block: 'start', behavior: s.animated ? 'smooth' : 'auto' }); }, []);
  const lv = CUTS.density.filter((x) => perArea(d, i, d.p[i], -1) >= x).length;
  const v = set === 'VIIRS' || land >= 0;
  const bars = v ? [...d.v[i].map((_, j) => ({ y: 2555 + j, n: amount(d, i, 2555 + j, land), test: land < 0 && j >= 5 ? d.b[i][j - 5] : null })), { y: 2569, n: null }, { y: 2570, n: amount(d, i, NEXT, land), next: true }] : d.m[i].map((n, j) => ({ y: 2544 + j, n }));
  return (
    <Card title={`ต.${d.name[i]}`} action={<button type="button" aria-label="ปิดรายละเอียด" onClick={onClose} className="-my-1.5 -mr-2 grid h-11 w-11 place-items-center rounded-full hover:bg-white/10"><X size={18} /></button>}>
      <p ref={box} className="-mt-3 scroll-mt-20 text-sm text-white/80">{where(d, i)} พื้นที่ราว {num(d.area[i])} ตร.กม.</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <p className="text-[38px] leading-none font-bold"><Count value={amount(d, i, NEXT, land)} format={num} /><span className="text-base font-medium text-white/80"> จุด ฤดู 2570</span></p>
        <p className="text-sm text-white/85">{land < 0 ? <>ช่วงที่เป็นไปได้ <b className="text-white">{num(d.lo[i])}–{num(d.hi[i])}</b></> : <>ใน<b className="text-white">{LAND[land]}</b></>}</p>
      </div>
      {land < 0 && <p className="mt-3 rounded-xl border border-white/20 px-3.5 py-2.5 text-sm leading-relaxed">ความเสี่ยงไฟฤดูหน้า <b className={lv > 2 ? 'text-accent' : ''}>{LEVELS[lv]}</b> คาดว่าดาวเทียมจะพบไฟราว {num(d.p[i])} จุดในช่วง ม.ค.–พ.ค. 2570 ปี 2568 พบจริง {num(d.v[i][13])} จุด</p>}
      <p className="mt-2 text-[13px] text-white/80">อันดับ {num(rank)} จาก {num(d.p.length)} ({rankNote})</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{v ? 'จำนวนจุดต่อฤดูไฟ' : 'ย้อนหลัง 25 ปี'}</h3>{land < 0 && <Tabs label="ดาวเทียม" items={['VIIRS', 'MODIS']} value={set} onChange={setSet} />}</div>
      <History key={set + land} bars={bars} />
      <p className="mt-2 text-[13px] leading-relaxed text-white/80">{land >= 0 ? 'แท่งสีเน้นคือคาดการณ์ แบ่งจากค่าทั้งตำบลตามสัดส่วนที่พบใน 5 ฤดูล่าสุด ปี 2569 ยังไม่มีในคลังข้อมูลรายปีของ NASA' : v ? 'ขีดขาวคือค่าที่แบบจำลองทำนายไว้ โดยใช้ข้อมูลถึง 2 ปีก่อนหน้าเท่านั้น แท่งสีเน้นคือคาดการณ์ ปี 2569 ยังไม่มีในคลังข้อมูลรายปีของ NASA' : 'MODIS ตรวจจับได้หยาบกว่า VIIRS จึงเทียบจำนวนกันตรงๆ ไม่ได้ และปี 2544–2545 มีดาวเทียมดวงเดียว'}</p>
      <Lands d={d} i={i} land={land} setLand={setLand} />
      <div className="mt-4"><Primary disabled={s.locked} onClick={() => { s.add('tasks', { text: `เตรียมรับมือไฟ ต.${d.name[i]} ${where(d, i)} (คาด ${num(d.p[i])} จุด ฤดู 2570)`, due: plusDays(14), done: false }); go('tasks'); }}>เพิ่มเป็นงาน</Primary></div>
    </Card>
  );
}

function Lands({ d, i, land, setLand }) {
  const total = d.land.a[i].reduce((s, x) => s + x, 0) || 1, forests = d.cf[i];
  return (
    <>
      <h3 className="mt-5 text-sm font-semibold">แบ่งตามประเภทพื้นที่</h3>
      <div className="mt-1 grid grid-cols-[minmax(0,1fr)_62px_52px_52px] gap-2 px-2 text-right text-[13px] text-white/80"><span className="text-left">กดเพื่อดูเฉพาะประเภท</span><span>ตร.กม.</span><span>2568</span><span>2570</span></div>
      {TYPES.map((t, l) => (
        <button key={t.name} type="button" aria-label={t.name} aria-pressed={land === l} onClick={() => setLand(land === l ? -1 : l)} className={`grid min-h-11 grid-cols-[minmax(0,1fr)_62px_52px_52px] items-center gap-2 rounded-xl px-2 text-right text-sm tabular-nums ${t.sub ? 'text-white/85' : ''} ${land === l ? 'bg-white/14' : 'hover:bg-white/10'}`}>
          <span className={`min-w-0 text-left ${t.sub ? 'pl-4' : ''}`}>{t.short || t.name}<span className="mt-1 block h-1.5 rounded-full bg-white/14"><span style={{ width: `${(areaOf(d, i, l) / total) * 100}%` }} className={`block h-full rounded-full ${t.sub ? 'bg-white/45' : 'bg-white/70'}`} /></span></span>
          <span>{num(areaOf(d, i, l))}</span><span>{num(amount(d, i, 2568, l))}</span><b>{num(amount(d, i, NEXT, l))}</b>
        </button>
      ))}
      {d.nrfIn[i].length > 0 && <p className="mt-2 px-2 text-[13px] leading-relaxed text-white/85"><b className="text-white">เขตป่าสงวนที่อยู่ในตำบล</b> {d.nrfIn[i].map((n) => d.nrfNames[n]).join(', ')}</p>}
      {forests && <>
        <h3 className="mt-4 text-sm font-semibold">ป่าชุมชนในตำบล</h3>
        <div className="mt-1 grid grid-cols-[minmax(0,1fr)_62px_84px] gap-2 px-2 text-right text-[13px] text-white/80"><span /><span>ไร่</span><span>จุด 2564–68</span></div>
        {forests.map((f) => <div key={f.n} className="grid min-h-9 grid-cols-[minmax(0,1fr)_62px_84px] items-center gap-2 px-2 text-right text-sm tabular-nums"><span className="text-left">{f.n}</span><span>{num(f.rai)}</span><b>{num(f.c.reduce((s, x) => s + x, 0))}</b></div>)}
        <p className="mt-1 px-2 text-[13px] leading-relaxed text-white/80">นับในแนวเขตและรอบนอก 375 ม. ซึ่งเป็นความละเอียดของดาวเทียม แนวเขตจากชั้นข้อมูลของโครงการ แสดงเป็นเส้นประบนแผนที่ พื้นที่นี้ซ้อนอยู่ในประเภทข้างบน</p>
      </>}
    </>
  );
}

function History({ bars }) {
  const { animated } = useStore();
  const ready = useReady();
  const [on, setOn] = useState(null);
  const max = Math.max(1, ...bars.map((b) => Math.max(b.n || 0, b.test || 0)));
  const cur = bars[on ?? bars.length - 1];
  return (
    <div onMouseLeave={() => setOn(null)}>
      <p className="mt-2 text-[13px]"><b>{cur.y}</b> {cur.n === null ? 'ไม่มีข้อมูล' : `${cur.next ? 'คาดการณ์' : 'จริง'} ${num(cur.n)} จุด`}{cur.test != null && ` ทำนายไว้ ${num(cur.test)}`}</p>
      <div className="mt-2 flex h-32 items-stretch gap-[2px] border-b border-white/25">
        {bars.map((b, j) => (
          <button key={b.y} type="button" onMouseEnter={() => setOn(j)} onFocus={() => setOn(j)} onClick={() => setOn(j)} aria-label={`ปี ${b.y} ${b.n === null ? 'ไม่มีข้อมูล' : `${num(b.n)} จุด`}${b.test != null ? ` ทำนายไว้ ${num(b.test)}` : ''}`} className="relative flex min-w-0 flex-1 items-end">
            {b.n === null ? <span className="h-full w-full rounded-t-[3px] border border-b-0 border-dashed border-white/30" /> : <motion.span initial={{ height: 0 }} animate={{ height: ready ? `${(b.n / max) * 100}%` : 0 }} transition={{ duration: animated ? 0.5 : 0, ease: 'easeOut' }} className={`w-full rounded-t-[3px] ${b.next ? 'bg-accent' : on === j ? 'bg-white/60' : 'bg-white/35'}`} />}
            {b.test != null && <i style={{ bottom: `calc(${(b.test / max) * 100}% - 1px)` }} className="absolute inset-x-0 h-[2px] bg-white" />}
          </button>
        ))}
      </div>
      <div className="flex justify-between pt-1 text-[13px] text-white/80"><span>{bars[0].y}</span><span>{bars.at(-1).y}</span></div>
    </div>
  );
}

const WHY = [
  'จุดตั้งต้น',
  'ปีเดียวแกว่งมาก เฉลี่ยหลายปีช่วยได้มากที่สุด',
  'ปีไฟหนักผิดปกติดึงค่าน้อยลง',
  'เรียนจากตำบลข้างเคียง ขนาดพื้นที่ และ MODIS',
  'ดีขึ้นมากในปี 2560–2565 ที่ใช้ปรับ แต่แย่ลงในปี 2566–2568 ที่กันไว้สอบ จึงไม่ใช้',
  'ใช้เอลนีโญและฝนเท่าที่เคยช่วยได้จริงในปีก่อนหน้า เป็นสูตรที่ใช้ทำนายปี 2570 เฉลี่ย 9 ปีดีที่สุด แต่เฉพาะปี 2566–2568 ยังแพ้รอบที่ 4 เล็กน้อย (8.9 ต่อ 8.3)',
];
function Proof({ val }) {
  const { rounds, nat, natp } = val, max = mean(rounds[0].mae), top = Math.max(...nat, ...natp);
  const { animated } = useStore();
  const first = mean(rounds[0].mae), last = mean(rounds.at(-1).mae);
  return (
    <div className="grid gap-3.5 lg:grid-cols-2">
      <Card i={6} title="ปรับแบบจำลองทีละรอบ">
        <p className="mb-4 text-sm leading-relaxed text-white/90">ทำนายปี 2560–2568 ทีละปีโดยไม่ให้เห็นข้อมูลของปีนั้นและปีก่อนหน้า 1 ปี แล้วเทียบกับค่าจริง ความคลาดเคลื่อนเฉลี่ยลดจาก {first.toFixed(1)} เหลือ {last.toFixed(1)} จุดต่อตำบล</p>
        <ol className="grid gap-3.5">{rounds.map((r, i) => {
          const m = mean(r.mae), final = i === rounds.length - 1;
          return <li key={r.name} className="text-sm"><div className="mb-1 flex justify-between gap-3"><span className={final ? 'font-bold' : 'font-medium'}>{i + 1}. {r.name}</span><b className="tabular-nums">{m.toFixed(2)}</b></div>
            <div className="h-2 rounded-full bg-white/14"><motion.div initial={{ width: 0 }} animate={{ width: `${(m / max) * 100}%` }} transition={{ duration: animated ? 0.6 : 0, ease: 'easeOut' }} className={`h-full rounded-full ${final ? 'bg-accent' : 'bg-white/60'}`} /></div>
            <p className="mt-1 text-[13px] leading-relaxed text-white/80">{WHY[i]}</p></li>;
        })}</ol>
      </Card>
      <Card i={7} title="ยอดทั้งประเทศ จริงเทียบกับที่ทำนาย">
        <div className="mb-3 flex gap-4 text-[13px]"><span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-[3px] bg-white/45" />จริง</span><span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-[3px] bg-accent" />ทำนาย</span></div>
        <div className="grid gap-2.5">{nat.map((n, i) => (
          <div key={i} className="grid grid-cols-[38px_minmax(0,1fr)_108px] items-center gap-2 text-[13px]"><b>{2560 + i}</b>
            <div className="grid gap-[2px]"><span style={{ width: `${(n / top) * 100}%` }} className="h-2 rounded-r-[4px] bg-white/45" /><span style={{ width: `${(natp[i] / top) * 100}%` }} className="h-2 rounded-r-[4px] bg-accent" /></div>
            <span className="text-right tabular-nums text-white/85">{num(n / 1000)} / {num(natp[i] / 1000)} พัน</span></div>
        ))}</div>
        <h3 className="mt-5 text-sm font-semibold">อ่านผลอย่างไร</h3>
        <ul className="mt-1 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-white/90">
          <li>เชื่อได้มากกว่าว่าตำบลไหนเสี่ยงกว่ากัน เชื่อได้น้อยกว่าว่าปีนั้นไฟจะมากหรือน้อย เช่น ปี 2565 ฝนมาก ไฟจริงมีเพียงหนึ่งในสามของที่ทำนาย</li>
          <li>ถ้ารู้ยอดรวมรายภาคล่วงหน้า ความคลาดเคลื่อนจะเหลือ {val.oracle.toFixed(1)} จุด ส่วนต่างนี้คือเรื่องของฝนและอากาศที่ยังไม่รู้</li>
          <li>เอลนีโญปลายปี 2569 แรงกว่าทุกปีที่ใช้สอนแบบจำลอง แต่ฝน พ.ย.–ธ.ค. หลายภาคก็มากกว่าปกติ ปี 2570 จึงไม่แน่นอนกว่าปีทั่วไป</li>
          <li>ช่วงที่เป็นไปได้ครอบค่าจริงราว {num(val.cover * 100)}% เมื่อทดสอบเว้นทีละปี</li>
        </ul>
      </Card>
    </div>
  );
}
