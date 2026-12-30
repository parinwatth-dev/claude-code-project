import terrain from './terrain.json';
import saiap from './saiap.json';

export const ACCENTS = { เปลวไฟ: '#f0853f', น้ำห้วย: '#4fc4cf', ใบอ่อน: '#b7cf4f', ดอกรัง: '#e8c558' };

// ตัวเลขจากเอกสารโครงการ: รายงานผลผลิต วช. 2568 (N71E680177) และแบบชี้แจง สวก. ธ.ค. 2569
export const PILOTS = [
  { id: 'all', name: 'รวม', y68: 394, y69: 297 },
  { id: 'ky', name: 'ขุนยวม', y68: 248, y69: 167, place: 'จ.แม่ฮ่องสอน' },
  { id: 'nm', name: 'น้ำมวบ', y68: 146, y69: 130, place: 'จ.น่าน' },
];
export const FORESTS = [
  { id: 'palao', name: 'บ้านป่าเลา' },
  { id: 'huaipong', name: 'บ้านห้วยโป่ง' },
  { id: 'thawa', name: 'บ้านท่าวะ' },
  { id: 'palaonuea', name: 'บ้านป่าเลาเหนือ' },
];
export const placeOf = (r) => (r.forest === 'other' ? r.place : FORESTS.find((f) => f.id === r.forest)?.name) || '';
export const PER_FOREST = [
  { id: 'pits', name: 'หลุมดักความชื้น + Biochar', unit: 'หลุม', goal: 500, step: 25 },
  { id: 'patrol', name: 'ลาดตระเวนร่วมในฤดูไฟ', unit: 'ครั้ง', goal: 12, step: 1 },
  { id: 'rules', name: 'กติกาชุมชนไม่เผา', unit: 'ฉบับ', goal: 1, step: 1 },
];
export const TAMBON = [
  { id: 'dams', name: 'ฝายชะลอน้ำ', unit: 'ตัว', goal: 10, step: 1 },
  { id: 'break', name: 'แนวกันไฟลดเชื้อเพลิงโดยไม่เผา', unit: 'กม.', goal: 10, step: 0.5 },
  { id: 'wet', name: 'แนวกันไฟเปียก / ไม้ยืนต้น', unit: 'กม.', goal: 4, step: 0.5 },
  { id: 'noburn', name: 'ครัวเรือนจัดการเศษวัสดุโดยไม่เผา', unit: 'ครัวเรือน', goal: 50, step: 1 },
  { id: 'alt', name: 'ครัวเรือนใช้ระบบการผลิตทางเลือก', unit: 'ครัวเรือน', goal: 30, step: 1 },
  { id: 'people', name: 'นวัตกรชุมชน', unit: 'คน', goal: 25, step: 1 },
];
export const REPORT_TYPES = ['พบควันหรือไฟ', 'พบรอยเผาไหม้', 'เชื้อเพลิงสะสม', 'วัดความชื้นดิน', 'ลาดตระเวน'];
export const STATUSES = ['ใหม่', 'กำลังดำเนินการ', 'ปิดแล้ว'];
export const SUGGESTED = ['สำรวจเชื้อเพลิงสะสมในป่าชุมชน 4 แห่ง', 'กำหนดแนวกันไฟร่วมกับ สจป.ที่ 3 สาขาแพร่', 'วัดความชื้นดินค่าฐานก่อนทำหลุม', 'นัดเวทีชุมชนเรื่องกติกาไม่เผา', 'จัดชุดลาดตระเวนร่วม 4 ชุด'];

export const share = (done, goal) => Math.min((done || 0) / goal, 1);
export const forestShare = (p = {}) => PER_FOREST.reduce((s, m) => s + share(p[m.id], m.goal), 0) / PER_FOREST.length;

// วันที่แบบท้องถิ่น
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const plusDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
export const thai = (s, opt = { day: 'numeric', month: 'short', year: '2-digit' }) => parse(s).toLocaleDateString('th-TH', opt);
/** ฤดูไฟตามเอกสารโครงการ: กุมภาพันธ์ถึงเมษายน */
export function season(now = new Date()) {
  const m = now.getMonth(), y = now.getFullYear(), today = new Date(y, m, now.getDate());
  const days = (d) => Math.round((d - today) / 864e5);
  if (m >= 1 && m <= 3) return { on: true, days: days(new Date(y, 3, 30)) };
  return { on: false, days: days(new Date(m > 3 ? y + 1 : y, 1, 1)) };
}

// ---- แผนที่ ----
export const SIZE = 1536;
const { bounds: B, n: N, ele, slope } = terrain;
const mercator = (lat) => Math.asinh(Math.tan((lat * Math.PI) / 180));
const top = mercator(B.n), span = top - mercator(B.s);
export const toXY = (lat, lon) => [((lon - B.w) / (B.e - B.w)) * SIZE, ((top - mercator(lat)) / span) * SIZE];
export const toLatLon = (x, y) => [(Math.atan(Math.sinh(top - (y / SIZE) * span)) * 180) / Math.PI, B.w + (x / SIZE) * (B.e - B.w)];
export const inside = (lat, lon) => lat < B.n && lat > B.s && lon > B.w && lon < B.e;
export const CELL = SIZE / N;
export const CENTER = toXY(18.7403, 100.2372); // จุดเทศบาลตำบลสะเอียบ จาก OpenStreetMap
export const cellAt = (x, y) => Math.floor(y / CELL) * N + Math.floor(x / CELL);

/** คะแนนเบื้องต้น 0–100 ต่อกริด 375 ม. คิดเฉลี่ยต่อปี: ไฟซ้ำหลายปี 40 + จำนวนจุด 25 + จุดข้างเคียง 20 + ความชัน 15 (ไม่ใช่โมเดล ML) */
export function riskGrid(spots) {
  const cells = new Map(), n = new Set(spots.map((s) => s.date.slice(0, 4))).size || 1;
  for (const s of spots) {
    const [x, y] = toXY(s.lat, s.lon), id = cellAt(x, y);
    const c = cells.get(id) || { count: 0, years: new Set() };
    c.count++; c.years.add(s.date.slice(0, 4)); cells.set(id, c);
  }
  const ids = new Set();
  const around = (id) => {
    const r = Math.floor(id / N), c = id % N, out = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((i || j) && r + i >= 0 && r + i < N && c + j >= 0 && c + j < N) out.push((r + i) * N + c + j);
    return out;
  };
  for (const id of cells.keys()) { ids.add(id); around(id).forEach((x) => ids.add(x)); }
  return [...ids].map((id) => {
    const c = cells.get(id), near = around(id).reduce((s, x) => s + (cells.get(x)?.count || 0), 0);
    const info = cellInfo(id);
    const score = Math.round((c ? (c.years.size / Math.max(n, 3)) * 40 + Math.min(c.count / n, 1) * 25 : 0) + (Math.min(near / n, 4) / 4) * 20 + (Math.min(info.slope, 30) / 30) * 15);
    return { ...info, score, count: c?.count || 0, near, years: c ? [...c.years].sort() : [] };
  }).sort((a, b) => b.score - a.score);
}
export function cellInfo(id) {
  const row = Math.floor(id / N), col = id % N, x = (col + 0.5) * CELL, y = (row + 0.5) * CELL, [lat, lon] = toLatLon(x, y);
  return { id, x: col * CELL, y: row * CELL, lat, lon, ele: ele[row][col], slope: slope[row][col], score: 0, count: 0, near: 0, years: [] };
}
export const level = (s) => (s >= 60 ? 'สูงมาก' : s >= 40 ? 'สูง' : s >= 25 ? 'ปานกลาง' : 'ต่ำ');
export function advice(c) {
  const out = [];
  if (c.years.length > 1) out.push('มีไฟซ้ำหลายปี ให้เป็นจุดลาดตระเวนลำดับแรก');
  else if (c.count || c.near) out.push('ตรวจเชื้อเพลิงสะสมก่อนฤดูไฟ');
  if (c.slope >= 20) out.push('ลาดชันมาก ไฟลามขึ้นเขาเร็ว พิจารณาแนวกันไฟบนสันเขา');
  else if (c.slope >= 8) out.push('พิจารณาฝายชะลอน้ำและแนวกันไฟเปียกตามร่องห้วย');
  else out.push('ความชันน้อย เหมาะพิจารณาหลุมดักความชื้นร่วมกับ Biochar');
  return out;
}

/** จุดความร้อนจริงใน ต.สะเอียบ จาก NASA FIRMS (VIIRS S-NPP) ม.ค.–พ.ค. ปี 2555–2568 */
export const RING = saiap.ring;
export const FORECAST = { value: saiap.f, lo: saiap.lo, hi: saiap.hi, last: saiap.last };
const FROM = 2021; // แผนที่ใช้ 5 ฤดูไฟล่าสุดที่มีข้อมูล
export const REAL = saiap.p.map(([a, o, d]) => ({ lat: 18.5 + a / 1e4, lon: 100 + o / 1e4, date: new Date(Date.UTC(2012, 0, 1 + d)).toISOString().slice(0, 10) })).filter((x) => +x.date.slice(0, 4) >= FROM);

/** อ่าน CSV จาก NASA FIRMS (latitude, longitude, acq_date) หรือไฟล์ที่มีคอลัมน์ lat, lon, date */
export function readCsv(text) {
  const rows = text.trim().split(/\r?\n/).map((r) => r.split(/[,;\t]/).map((x) => x.trim().replace(/^"|"$/g, '')));
  const head = (rows.shift() || []).map((x) => x.toLowerCase().replace(/^\ufeff/, ''));
  const col = (...names) => head.findIndex((h) => names.includes(h));
  const a = col('latitude', 'lat'), o = col('longitude', 'lon', 'lng', 'long'), d = col('acq_date', 'date', 'acqdate', 'th_date');
  if (a < 0 || o < 0 || d < 0) return { error: 'ไม่พบคอลัมน์ latitude, longitude และ acq_date ในบรรทัดแรก' };
  const spots = []; let outside = 0, bad = 0;
  for (const r of rows) {
    const lat = parseFloat(r[a]), lon = parseFloat(r[o]), m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(r[d] || '');
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !m) { bad++; continue; }
    if (!inside(lat, lon)) { outside++; continue; }
    const y = Number(m[1]) > 2400 ? Number(m[1]) - 543 : m[1];
    spots.push({ lat, lon, date: `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` });
  }
  return { spots, outside, bad };
}
