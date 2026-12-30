import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ClipboardList, Droplets, LayoutGrid, ListChecks, Map as MapIcon, SlidersHorizontal, Plus, TrendingUp } from 'lucide-react';
import forest from './forest.jpg?inline';
import { useStore } from './store.jsx';
import Overview from './Overview.jsx';
import Forecast from './Forecast.jsx';
import MapPage from './MapPage.jsx';
import { Field, Measures, Preferences, Tasks } from './Pages.jsx';
import { Primary } from './ui.jsx';

const NAV = {
  forecast: ['คาดการณ์รายตำบล', TrendingUp, Forecast], overview: ['ภาพรวมโครงการ', LayoutGrid, Overview], map: ['แผนที่ ต.สะเอียบ', MapIcon, MapPage], measures: ['มาตรการเปียก-ป้อง-ป่า', Droplets, Measures],
  field: ['รายงานภาคสนาม', ClipboardList, Field], tasks: ['งาน', ListChecks, Tasks], preferences: ['ตั้งค่า', SlidersHorizontal, Preferences],
};
const fromHash = () => (NAV[location.hash.slice(1)] ? location.hash.slice(1) : 'forecast');
const MODE = { shared: 'ข้อมูลร่วมของทีม', connecting: 'กำลังเชื่อมต่อ', local: 'บันทึกในเบราว์เซอร์นี้' };

export default function App() {
  const { settings, notice, mode } = useStore();
  const [page, setPage] = useState(fromHash);
  const scroller = useRef(null);
  useEffect(() => { const f = () => setPage(fromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { scroller.current.scrollTop = 0; }, [page]);
  const go = (id) => { setPage(id); location.hash = id; };
  const [title, , Page] = NAV[page];
  return (
    <div className="relative h-full overflow-hidden">
      <img src={forest} alt="" className={`absolute inset-0 h-full w-full object-cover grayscale transition-[filter] duration-500 ${settings.dim ? 'brightness-[.4]' : 'brightness-[.85]'}`} />
      <div className="relative mx-auto flex h-full max-w-[1560px] flex-col-reverse gap-3 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-5 lg:p-7">
        <nav aria-label="เมนูหลัก" className="glass z-20 mx-auto flex shrink-0 gap-0 rounded-full p-1.5 backdrop-blur-2xl sm:mx-0 sm:flex-col sm:gap-1.5 sm:p-2">
          {Object.entries(NAV).map(([id, [name, Icon]]) => (
            <button key={id} type="button" aria-label={name} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}
              className={`group relative grid h-11 w-11 place-items-center sm:h-12 sm:w-12 rounded-full transition-colors ${page === id ? 'text-neutral-950' : 'text-white/85 hover:bg-white/12 hover:text-white'}`}>
              {page === id && <motion.span layoutId="nav" transition={{ type: 'spring', stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-full bg-accent" />}
              <Icon size={21} className="relative" />
              <span className="pointer-events-none absolute left-full ml-4 hidden rounded-xl bg-white px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-neutral-900 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">{name}</span>
            </button>
          ))}
        </nav>
        <main className="glass flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-[28px] backdrop-blur-2xl sm:h-full">
          <header className="relative z-10 flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-4 pb-3.5 sm:px-6 sm:pt-5">
            <div className="mr-auto min-w-0"><h1 className="text-[28px] leading-tight font-bold text-accent">UD-FIRE</h1><p className="text-[15px] font-semibold text-white/90">{title}</p></div>
            <span className="hidden text-[13px] text-white/80 md:block">{MODE[mode]}</span>
            <claude-people></claude-people><claude-comment></claude-comment><claude-share></claude-share>
            {page !== 'field' && <Primary onClick={() => go('field')} aria-label="รายงานภาคสนาม"><Plus size={18} /><span className="hidden sm:inline">รายงาน</span></Primary>}
          </header>
          <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-6 sm:pb-6"><div key={page}><Page go={go} /></div></div>
        </main>
      </div>
      <p role="status" className={`fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-neutral-900 shadow-xl transition-opacity sm:bottom-8 ${notice ? '' : 'pointer-events-none opacity-0'}`}>{notice}</p>
    </div>
  );
}
