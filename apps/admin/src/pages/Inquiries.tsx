import { useEffect, useState } from 'react';
import { Phone, MessageSquare } from 'lucide-react';
import { api } from '../lib/api';
import { dateTimeAr } from '../lib/format';

type Inquiry = { id: string; name: string; phone: string; email: string | null; message: string; status: string; createdAt: string; vehicle: { ref: string; brand: string; model: string; year: number } | null };

export default function Inquiries() {
  const [rows, setRows] = useState<Inquiry[] | null>(null);
  const [filter, setFilter] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>({});

  const load = () => {
    const p = new URLSearchParams({ pageSize: '50' });
    if (filter) p.set('status', filter);
    api.get<{ items: Inquiry[]; counts: Record<string, number> }>(`/admin/inquiries?${p}`).then((r) => { setRows(r.items); setCounts(r.counts); }).catch(() => setRows([]));
  };
  useEffect(load, [filter]);

  const setStatus = async (id: string, status: string) => { await api.patch(`/admin/inquiries/${id}`, { status }); load(); };

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">الاستفسارات</h1><p className="mt-1 text-sm text-navy/50">طلبات العملاء من الموقع.</p></div>
      <div className="flex gap-2">
        {[['', 'الكل'], ['NEW', 'جديد'], ['CONTACTED', 'تم التواصل'], ['CLOSED', 'مغلق']].map(([key, label]) => (
          <button key={key} onClick={() => setFilter(key)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${filter === key ? 'bg-navy text-white' : 'border border-line bg-white text-navy/60'}`}>
            {label} {counts[key || 'ALL'] ? `(${counts[key || 'ALL']})` : ''}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows?.map((i) => (
          <div key={i.id} className="card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-bold">{i.name}</p>
                <a href={`tel:${i.phone}`} className="mt-1 flex items-center gap-1.5 text-sm text-navy/55"><Phone className="h-3.5 w-3.5" /> {i.phone}</a>
              </div>
              <span className={`badge ${i.status === 'NEW' ? 'bg-brand/10 text-brand' : i.status === 'CONTACTED' ? 'bg-warning/10 text-warning' : 'bg-navy/10 text-navy/50'}`}>
                {i.status === 'NEW' ? 'جديد' : i.status === 'CONTACTED' ? 'تم التواصل' : 'مغلق'}
              </span>
            </div>
            <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-navy/70"><MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-navy/30" /> {i.message}</p>
            {i.vehicle && <p className="mt-2 text-xs text-navy/45">{i.vehicle.brand} {i.vehicle.model} {i.vehicle.year} · {i.vehicle.ref}</p>}
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-navy/35">{dateTimeAr(i.createdAt)}</span>
              <select value={i.status} onChange={(e) => setStatus(i.id, e.target.value)} className="rounded-lg border border-line px-2 py-1 text-xs font-semibold">
                <option value="NEW">جديد</option><option value="CONTACTED">تم التواصل</option><option value="CLOSED">مغلق</option>
              </select>
            </div>
          </div>
        ))}
        {rows?.length === 0 && <p className="col-span-full py-12 text-center text-sm text-navy/40">لا توجد استفسارات</p>}
      </div>
    </div>
  );
}
