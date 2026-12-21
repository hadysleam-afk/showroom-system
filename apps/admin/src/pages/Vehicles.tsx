import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Star, Trash2, Pencil } from 'lucide-react';
import { api } from '../lib/api';
import { egp, num, STATUS, dateAr } from '../lib/format';

type Row = {
  id: string; ref: string; slug: string; brand: string; model: string; trim: string | null; year: number;
  status: string; statusLabel: string; mileage: number; purchasePrice: number; sellingPrice: number | null;
  totalCost: number; expectedProfit: number | null; isFeatured: boolean; isPublic: boolean; image: string | null; createdAt: string;
};

export default function Vehicles() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [filters, setFilters] = useState({ q: '', status: '', sort: 'newest' });
  const [page, setPage] = useState(1);

  const load = () => {
    const p = new URLSearchParams({ page: String(page), pageSize: '20', sort: filters.sort });
    if (filters.q) p.set('q', filters.q);
    if (filters.status) p.set('status', filters.status);
    setRows(null);
    api.get<{ items: Row[]; total: number; page: number; pages: number; counts: Record<string, number> }>(`/admin/vehicles?${p}`)
      .then((r) => { setRows(r.items); setMeta({ total: r.total, page: r.page, pages: r.pages }); setCounts(r.counts); })
      .catch(() => setRows([]));
  };
  useEffect(load, [page, filters]);

  const toggleFeature = async (row: Row) => { await api.post(`/admin/vehicles/${row.id}/feature`, { isFeatured: !row.isFeatured }); load(); };
  const remove = async (row: Row) => {
    if (!confirm(`حذف السيارة ${row.ref}؟`)) return;
    try { await api.del(`/admin/vehicles/${row.id}`); load(); } catch (e) { alert((e as Error).message); }
  };

  const tabs = [
    { key: '', label: 'الكل', count: Object.values(counts).reduce((a, b) => a + b, 0) },
    { key: 'AVAILABLE', label: 'متاحة', count: counts.AVAILABLE ?? 0 },
    { key: 'RESERVED', label: 'محجوزة', count: counts.RESERVED ?? 0 },
    { key: 'SOLD', label: 'مباعة', count: counts.SOLD ?? 0 },
    { key: 'UNAVAILABLE', label: 'غير متاحة', count: counts.UNAVAILABLE ?? 0 },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">السيارات</h1>
          <p className="mt-1 text-sm text-navy/50">{num(meta.total)} سيارة في النظام</p>
        </div>
        <Link to="/vehicles/new" className="btn-primary"><Plus className="h-4 w-4" /> إضافة سيارة</Link>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          {tabs.map((t) => (
            <button key={t.key} onClick={() => { setPage(1); setFilters({ ...filters, status: t.key }); }} className={`rounded-xl px-3.5 py-2 text-sm font-semibold ${filters.status === t.key ? 'bg-navy text-white' : 'text-navy/60 hover:bg-surface'}`}>
              {t.label} <span className={`ms-1 text-xs ${filters.status === t.key ? 'text-white/60' : 'text-navy/35'}`}>{num(t.count)}</span>
            </button>
          ))}
          <div className="ms-auto flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/30" />
              <input value={filters.q} onChange={(e) => { setPage(1); setFilters({ ...filters, q: e.target.value }); }} placeholder="رقم السيارة / ماركة / موديل" className="input pe-9" />
            </div>
            <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })} className="input w-auto">
              <option value="newest">الأحدث</option><option value="oldest">الأقدم</option><option value="price_desc">الأعلى سعرًا</option><option value="price_asc">الأقل سعرًا</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table>
            <thead className="bg-surface">
              <tr><th>السيارة</th><th>الحالة</th><th>العداد</th><th>سعر الشراء</th><th>سعر البيع</th><th>الربح المتوقع</th><th>أضيفت</th><th></th></tr>
            </thead>
            <tbody>
              {!rows && Array.from({ length: 8 }).map((_, i) => <tr key={i}><td colSpan={8}><div className="skeleton h-10 w-full" /></td></tr>)}
              {rows?.map((row) => (
                <tr key={row.id} className="hover:bg-surface/60">
                  <td>
                    <Link to={`/vehicles/${row.id}`} className="flex items-center gap-3">
                      {row.image ? <img src={row.image} alt="" className="h-10 w-14 rounded-lg object-cover" /> : <div className="h-10 w-14 rounded-lg bg-surface" />}
                      <div>
                        <p className="font-bold text-navy">{row.brand} {row.model} <span className="text-navy/40">{row.year}</span></p>
                        <p className="text-xs text-navy/45">{row.ref} {row.trim ? `· ${row.trim}` : ''}</p>
                      </div>
                    </Link>
                  </td>
                  <td><span className={`badge ${STATUS[row.status]?.className}`}>{STATUS[row.status]?.label}</span></td>
                  <td>{num(row.mileage)} كم</td>
                  <td>{egp(row.purchasePrice)}</td>
                  <td>{egp(row.sellingPrice)}</td>
                  <td className={row.expectedProfit && row.expectedProfit > 0 ? 'font-bold text-success' : 'text-navy/50'}>{row.expectedProfit === null ? '—' : egp(row.expectedProfit)}</td>
                  <td className="text-navy/50">{dateAr(row.createdAt)}</td>
                  <td>
                    <div className="flex items-center gap-1">
                      <button onClick={() => toggleFeature(row)} title="مميزة" className={`grid h-8 w-8 place-items-center rounded-lg hover:bg-surface ${row.isFeatured ? 'text-warning' : 'text-navy/25'}`}><Star className={`h-4 w-4 ${row.isFeatured ? 'fill-warning' : ''}`} /></button>
                      <Link to={`/vehicles/${row.id}/edit`} className="grid h-8 w-8 place-items-center rounded-lg text-navy/40 hover:bg-surface"><Pencil className="h-4 w-4" /></Link>
                      <button onClick={() => remove(row)} className="grid h-8 w-8 place-items-center rounded-lg text-danger/70 hover:bg-danger/5"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows?.length === 0 && <tr><td colSpan={8} className="py-12 text-center text-sm text-navy/40">مفيش سيارات مطابقة</td></tr>}
            </tbody>
          </table>
        </div>

        {meta.pages > 1 && (
          <div className="flex items-center justify-between border-t border-line p-3 text-sm">
            <span className="text-navy/45">صفحة {meta.page} من {meta.pages}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-ghost px-3 py-1.5 disabled:opacity-40">السابق</button>
              <button disabled={page >= meta.pages} onClick={() => setPage(page + 1)} className="btn-ghost px-3 py-1.5 disabled:opacity-40">التالي</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
