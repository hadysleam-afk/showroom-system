import { useEffect, useState } from 'react';
import { Search, Phone } from 'lucide-react';
import { api } from '../lib/api';
import { egp, num, dateAr } from '../lib/format';

type Customer = { id: string; name: string; phone: string; email: string | null; address: string | null; createdAt: string; purchasesCount: number; totalSpent: number; outstanding: number; vehicles: { id: string; title: string; ref: string; date: string }[] };

export default function Customers() {
  const [rows, setRows] = useState<Customer[] | null>(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    const p = new URLSearchParams({ pageSize: '50' });
    if (q) p.set('q', q);
    api.get<{ items: Customer[] }>(`/admin/customers?${p}`).then((r) => setRows(r.items)).catch(() => setRows([]));
  }, [q]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">العملاء</h1><p className="mt-1 text-sm text-navy/50">{num(rows?.length ?? 0)} عميل</p></div>
        <div className="relative">
          <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/30" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم أو تليفون" className="input pe-9" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows?.map((c) => (
          <div key={c.id} className="card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-bold">{c.name}</p>
                <a href={`tel:${c.phone}`} className="mt-1 flex items-center gap-1.5 text-sm text-navy/55"><Phone className="h-3.5 w-3.5" /> {c.phone}</a>
              </div>
              <span className="badge bg-surface text-navy/60">{c.purchasesCount} سيارة</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-surface p-3"><p className="text-[11px] font-bold text-navy/45">إجمالي الشراء</p><p className="mt-1 font-extrabold">{egp(c.totalSpent)}</p></div>
              <div className="rounded-xl bg-surface p-3"><p className="text-[11px] font-bold text-navy/45">متبقي</p><p className={`mt-1 font-extrabold ${c.outstanding > 0 ? 'text-danger' : 'text-navy/40'}`}>{egp(c.outstanding)}</p></div>
            </div>
            {c.vehicles.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-navy/55">
                {c.vehicles.slice(0, 3).map((v) => <li key={v.id}>• {v.title} <span className="text-navy/35">({v.ref} · {dateAr(v.date)})</span></li>)}
              </ul>
            )}
          </div>
        ))}
        {rows?.length === 0 && <p className="col-span-full py-12 text-center text-sm text-navy/40">لا يوجد عملاء</p>}
      </div>
    </div>
  );
}
