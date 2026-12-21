import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Car, ShoppingCart, BadgeDollarSign, Users, Wallet, FileBarChart, MessageSquare, Settings as SettingsIcon, LogOut, Search, Menu, X, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import type { Owner } from '../App';

const nav = [
  { to: '/', label: 'لوحة التحكم', icon: LayoutDashboard, end: true },
  { to: '/vehicles', label: 'السيارات', icon: Car },
  { to: '/purchases', label: 'المشتريات', icon: ShoppingCart },
  { to: '/sales', label: 'المبيعات', icon: BadgeDollarSign },
  { to: '/customers', label: 'العملاء', icon: Users },
  { to: '/finance', label: 'الخزينة', icon: Wallet },
  { to: '/reports', label: 'التقارير', icon: FileBarChart },
  { to: '/inquiries', label: 'الاستفسارات', icon: MessageSquare },
  { to: '/settings', label: 'الإعدادات', icon: SettingsIcon },
];

type SearchResults = {
  vehicles: { id: string; ref: string; title: string; status: string }[];
  customers: { id: string; name: string; phone: string }[];
  sales: { id: string; number: string; customer: string; vehicle: string; price: number }[];
};

export function Layout({ owner, onLogout, children }: { owner: Owner; onLogout: () => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const navigate = useNavigate();

  const search = async (value: string) => {
    setQuery(value);
    if (value.trim().length < 2) return setResults(null);
    try { setResults(await api.get<SearchResults>(`/admin/search?q=${encodeURIComponent(value)}`)); } catch { setResults(null); }
  };

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className={`fixed inset-y-0 right-0 z-40 w-72 transform border-l border-line bg-white pb-24 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}`}>
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy">
              <svg viewBox="0 0 64 64" className="h-6 w-6"><path d="M13 40l4.4-13a6 6 0 015.7-4h18a6 6 0 015.7 4L51 40" stroke="#1769E0" strokeWidth="4.5" fill="none" strokeLinecap="round" /><rect x="10" y="38" width="44" height="11" rx="5" fill="#fff" /><circle cx="20" cy="51" r="4.5" fill="#1769E0" /><circle cx="44" cy="51" r="4.5" fill="#1769E0" /></svg>
            </span>
            <div>
              <p className="text-sm font-extrabold leading-tight">لوحة إدارة المعرض</p>
              <p className="text-[11px] text-navy/45">معرض هادي سليم</p>
            </div>
          </div>
          <button onClick={() => setOpen(false)} className="lg:hidden"><X className="h-5 w-5" /></button>
        </div>
        <nav className="space-y-1 p-3">
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-brand text-white shadow-sm' : 'text-navy/70 hover:bg-surface hover:text-navy'}`}>
              <item.icon className="h-[18px] w-[18px]" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute inset-x-0 bottom-0 border-t border-line bg-white p-3">
          <a href="/" target="_blank" rel="noreferrer" className="mb-2 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-navy/60 hover:bg-surface"><ExternalLink className="h-4 w-4" /> عرض الموقع</a>
          <button onClick={onLogout} className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-danger hover:bg-danger/5"><LogOut className="h-4 w-4" /> خروج</button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6">
          <button onClick={() => setOpen(true)} className="lg:hidden"><Menu className="h-5 w-5" /></button>
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/30" />
            <input value={query} onChange={(e) => void search(e.target.value)} placeholder="ابحث برقم السيارة، العميل، التليفون، أو العقد…" className="input pe-9" />
            {results && (
              <div className="absolute inset-x-0 top-12 z-40 max-h-[70vh] overflow-auto rounded-xl border border-line bg-white p-2 shadow-lift">
                {results.vehicles.map((v) => (
                  <button key={v.id} onClick={() => { setResults(null); setQuery(''); navigate(`/vehicles/${v.id}`); }} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-right text-sm hover:bg-surface">
                    <span className="font-semibold">{v.title}</span><span className="text-xs text-navy/45">{v.ref} · {v.status}</span>
                  </button>
                ))}
                {results.customers.map((c) => (
                  <button key={c.id} onClick={() => { setResults(null); setQuery(''); navigate('/customers'); }} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-right text-sm hover:bg-surface">
                    <span className="font-semibold">{c.name}</span><span className="text-xs text-navy/45">{c.phone}</span>
                  </button>
                ))}
                {results.sales.map((s) => (
                  <button key={s.id} onClick={() => { setResults(null); setQuery(''); navigate('/sales'); }} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-right text-sm hover:bg-surface">
                    <span className="font-semibold">{s.number} — {s.customer}</span><span className="text-xs text-navy/45">{s.vehicle}</span>
                  </button>
                ))}
                {!results.vehicles.length && !results.customers.length && !results.sales.length && <p className="px-3 py-4 text-center text-xs text-navy/40">مفيش نتايج</p>}
              </div>
            )}
          </div>
          <div className="ms-auto flex items-center gap-3">
            <div className="hidden text-left sm:block">
              <p className="text-sm font-bold leading-tight">{owner.name}</p>
              <p className="text-[11px] text-navy/45">مالك المعرض</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-navy text-sm font-bold text-white">{owner.name.slice(0, 1)}</span>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
