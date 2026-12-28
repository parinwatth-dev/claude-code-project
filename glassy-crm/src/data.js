// Sample data, frozen at 28 Dec 2026 so every figure stays consistent.
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const NOW = 11;
export const STAGES = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];
export const PERIODS = {
  Month: { months: [11], prev: [10], vs: 'vs Nov', label: 'December' },
  Quarter: { months: [9, 10, 11], prev: [6, 7, 8], vs: 'vs Q3', label: 'Q4' },
  Year: { months: MONTHS.map((_, i) => i), prev: null, vs: 'Jan to Dec', label: '2026' },
};
export const ACCENTS = { Ember: '#ff7348', Lagoon: '#4fc4cf', Orchid: '#e58ad0', Citron: '#d3dc4a' };

export const TEAM = [
  { id: 'mara', name: 'Mara Lindqvist', role: 'Enterprise' },
  { id: 'theo', name: 'Theo Okafor', role: 'Mid-market' },
  { id: 'ines', name: 'Ines Carvalho', role: 'Mid-market' },
  { id: 'kit', name: 'Kit Nakamura', role: 'Startups' },
  { id: 'dov', name: 'Dov Hartman', role: 'Partners' },
];

const COMPANIES = ['Northwick Foods', 'Halden Freight', 'Pinegate Clinics', 'Orrin Studio', 'Vantrel Energy', 'Copperline Homes', 'Sable & Finch', 'Lumen Press', 'Brightwater Labs', 'Tessel Works', 'Quillmark', 'Everly Transit'];

// Deterministic closed-deal history: month, owner, value, outcome.
let seed = 41;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pace = [5, 5, 7, 6, 7, 8, 6, 7, 9, 9, 10, 8];
const size = [1.5, 1.1, 1, .7, .9];
export const HISTORY = pace.flatMap((n, m) => Array.from({ length: Math.round(n * 1.7) }, (_, i) => {
  const o = Math.floor(rnd() * 5);
  return {
    month: m, owner: TEAM[o].id, won: i < n,
    company: COMPANIES[Math.floor(rnd() * COMPANIES.length)],
    value: Math.round((16 + rnd() * 42) * size[o]) * 1000,
  };
}));

const d = (id, name, company, owner, value, stage) => ({ id, name, company, owner, value, stage });
const c = (id, name, title, company, kind, last) => ({ id, name, title, company, kind, last, email: name.toLowerCase().replace(' ', '.') + '@example.com', star: id < 3, note: '' });
const t = (id, text, due, owner, done = false) => ({ id, text, due, owner, done });

export const initial = {
  deals: [
    d(1, 'Cold-chain rollout', 'Northwick Foods', 'mara', 84000, 'Negotiation'),
    d(2, 'Dispatch seats', 'Halden Freight', 'theo', 46000, 'Proposal'),
    d(3, 'Patient intake pilot', 'Pinegate Clinics', 'ines', 38000, 'Qualified'),
    d(4, 'Studio plan', 'Orrin Studio', 'kit', 12000, 'Lead'),
    d(5, 'Field service suite', 'Vantrel Energy', 'mara', 120000, 'Proposal'),
    d(6, 'Reseller agreement', 'Copperline Homes', 'dov', 52000, 'Negotiation'),
    d(7, 'Retail expansion', 'Sable & Finch', 'ines', 31000, 'Lead'),
    d(8, 'Editorial workflow', 'Lumen Press', 'theo', 27000, 'Qualified'),
    d(9, 'Research archive', 'Brightwater Labs', 'kit', 22000, 'Proposal'),
    d(10, 'Shop-floor tracking', 'Tessel Works', 'theo', 58000, 'Lead'),
    d(11, 'API add-on', 'Quillmark', 'kit', 18000, 'Qualified'),
    d(12, 'Depot scheduling', 'Everly Transit', 'mara', 96000, 'Qualified'),
  ],
  contacts: [
    c(1, 'Petra Voss', 'Head of operations', 'Northwick Foods', 'Customer', '28 Dec'),
    c(2, 'Samir Adeyemi', 'Fleet director', 'Halden Freight', 'Customer', '27 Dec'),
    c(3, 'Lucia Ferrante', 'Clinic manager', 'Pinegate Clinics', 'Lead', '23 Dec'),
    c(4, 'Owen Bramwell', 'Founder', 'Orrin Studio', 'Lead', '22 Dec'),
    c(5, 'Hana Sørby', 'VP field service', 'Vantrel Energy', 'Customer', '21 Dec'),
    c(6, 'Marcus Teale', 'Partnerships lead', 'Copperline Homes', 'Customer', '18 Dec'),
    c(7, 'Yuki Arden', 'Retail buyer', 'Sable & Finch', 'Lead', '17 Dec'),
    c(8, 'Colette Dray', 'Managing editor', 'Lumen Press', 'Customer', '15 Dec'),
    c(9, 'Ravi Menon', 'Lab director', 'Brightwater Labs', 'Lead', '11 Dec'),
    c(10, 'Greta Holm', 'Plant manager', 'Tessel Works', 'Lead', '9 Dec'),
  ],
  tasks: [
    t(1, 'Send final terms to Northwick Foods', 28, 'mara'),
    t(2, 'Call Marcus Teale about reseller margin', 28, 'dov'),
    t(3, 'Prepare Vantrel Energy demo', 29, 'mara'),
    t(4, 'Share case study with Lumen Press', 30, 'theo'),
    t(5, 'Confirm pilot dates with Pinegate', 31, 'ines'),
    t(6, 'Log Halden Freight call notes', 27, 'theo', true),
  ],
  counted: { mara: true, theo: true, ines: true, kit: true, dov: true },
  settings: { accent: 'Ember', target: 1250000, motion: true, compact: true, dim: false },
  draft: { name: '', company: '', value: '', owner: 'mara', stage: 'Lead' },
};

const sum = (a) => a.reduce((s, x) => s + x.value, 0);

/** Closed deals: history plus anything moved to Won or Lost on the board (booked in December). */
export function closedDeals({ deals, counted }) {
  const live = deals.filter((x) => x.stage === 'Won' || x.stage === 'Lost').map((x) => ({ ...x, month: NOW, won: x.stage === 'Won' }));
  return [...HISTORY, ...live].filter((x) => counted[x.owner]);
}

export function stats(closed, months) {
  const all = closed.filter((x) => months.includes(x.month));
  const won = all.filter((x) => x.won);
  return { revenue: sum(won), count: won.length, rate: all.length ? (won.length / all.length) * 100 : 0, average: won.length ? sum(won) / won.length : 0, won };
}
export const openDeals = ({ deals, counted }) => deals.filter((x) => counted[x.owner] && x.stage !== 'Won' && x.stage !== 'Lost');
export { sum };
