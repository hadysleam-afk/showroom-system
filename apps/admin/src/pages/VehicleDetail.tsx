import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Pencil, Star, Plus, Trash2, ArrowRight, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import { egp, num, dateAr, dateTimeAr, STATUS } from '../lib/format';

type Detail = {
  vehicle: {
    id: string; ref: string; slug: string; brand: string; model: string; year: number; trim: string | null; status: string;
    mileage: number; purchasePrice: string; sellingPrice: string | null; isFeatured: boolean; isPublic: boolean; createdAt: string;
    exteriorColor: string; bodyType: string; transmission: string; fuelType: string; previousOwners: number; condition: string;
    paintCondition: string; internalNotes: string | null;
    images: { id: string; url: string; isMain: boolean }[];
    expenses: { id: string; category: string; amount: string; date: string; description: string | null }[];
    statusHistory: { id: string; fromStatus: string | null; toStatus: string; reason: string | null; createdAt: string; changedBy: string | null }[];
    purchase: { number: string; sellerName: string; date: string; price: string; remainingAmount: string } | null;
    sale: { number: string; price: string; date: string; remainingAmount: string; customer: { name: string; phone: string } } | null;
  };
  numbers: { expenses: number; totalCost: number; saleAmount: number | null; realizedProfit: number | null; expectedProfit: number | null };
};

export default function VehicleDetail() {
  const { id = '' } = useParams();
  const [data, setData] = useState<Detail | null>(null);
  const [expense, setExpense] = useState({ category: 'MAINTENANCE', amount: '', date: new Date().toISOString().slice(0, 10), description: '' });
  const [statusForm, setStatusForm] = useState({ status: '', reason: '' });

  const load = () => api.get<Detail>(`/admin/vehicles/${id}`).then(setData).catch(() => setData(null));
  useEffect(() => { void load(); }, [id]);

  if (!data) return <div className="skeleton h-64 w-full" />;
  const v = data.vehicle;

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/expenses/vehicle', { vehicleId: v.id, ...expense, amount: Number(expense.amount) });
      setExpense({ ...expense, amount: '', description: '' });
      load();
    } catch (err) { alert((err as Error).message); }
  };

  const changeStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await api.post(`/admin/vehicles/${v.id}/status`, statusForm); setStatusForm({ status: '', reason: '' }); load(); }
    catch (err) { alert((err as Error).message); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/vehicles" className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-white"><ArrowRight className="h-4 w-4" /></Link>
          <div>
            <h1 className="text-2xl font-extrabold">{v.brand} {v.model} {v.year}</h1>
            <p className="text-sm text-navy/50">{v.ref} · أضيفت {dateAr(v.createdAt)}</p>
          </div>
          <span className={`badge ${STATUS[v.status]?.className}`}>{STATUS[v.status]?.label}</span>
        </div>
        <div className="flex gap-2">
          <button onClick={async () => { await api.post(`/admin/vehicles/${v.id}/feature`, { isFeatured: !v.isFeatured }); load(); }} className="btn-ghost">
            <Star className={`h-4 w-4 ${v.isFeatured ? 'fill-warning text-warning' : ''}`} /> {v.isFeatured ? 'مميزة' : 'تمييز'}
          </button>
          <Link to={`/vehicles/${v.id}/edit`} className="btn-primary"><Pencil className="h-4 w-4" /> تعديل</Link>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <div className="card p-1">
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
              {v.images.slice(0, 6).map((img) => <img key={img.id} src={img.url} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />)}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-bold">بيانات السيارة</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[['العداد', `${num(v.mileage)} كم`], ['الفتيس', v.transmission], ['الوقود', v.fuelType], ['اللون', v.exteriorColor], ['نوع العربية', v.bodyType], ['المالكين', String(v.previousOwners)], ['الحالة', v.condition], ['الدهان', v.paintCondition], ['ظاهرة للعملاء', v.isPublic ? 'نعم' : 'لا']].map(([k, val]) => (
                <div key={k} className="rounded-xl bg-surface p-3">
                  <dt className="text-[11px] font-bold text-navy/45">{k}</dt>
                  <dd className="mt-1 text-sm font-semibold">{val}</dd>
                </div>
              ))}
            </dl>
            {v.internalNotes && <p className="mt-4 rounded-xl bg-warning/10 p-3 text-sm text-warning">ملاحظات داخلية: {v.internalNotes}</p>}
            <a href={`/cars/${v.slug}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand"><ExternalLink className="h-3.5 w-3.5" /> عرض صفحة السيارة على الموقع</a>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">مصاريف السيارة</h2>
              <span className="text-sm font-bold text-navy/60">{egp(data.numbers.expenses)}</span>
            </div>
            <form onSubmit={addExpense} className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <select value={expense.category} onChange={(e) => setExpense({ ...expense, category: e.target.value })} className="input">
                <option value="MAINTENANCE">صيانة</option><option value="TRANSPORT">نقل</option><option value="PREPARATION">تجهيز</option>
                <option value="INSPECTION">فحص</option><option value="DOCUMENTATION">أوراق</option><option value="OTHER">أخرى</option>
              </select>
              <input required type="number" placeholder="المبلغ" value={expense.amount} onChange={(e) => setExpense({ ...expense, amount: e.target.value })} className="input" />
              <input type="date" value={expense.date} onChange={(e) => setExpense({ ...expense, date: e.target.value })} className="input" />
              <button type="submit" className="btn-dark"><Plus className="h-4 w-4" /> إضافة</button>
            </form>
            <div className="mt-4 divide-y divide-line">
              {v.expenses.map((e) => (
                <div key={e.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div><p className="font-semibold">{e.description || e.category}</p><p className="text-xs text-navy/45">{dateAr(e.date)}</p></div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold">{egp(Number(e.amount))}</span>
                    <button onClick={async () => { await api.del(`/admin/expenses/vehicle/${e.id}`); load(); }} className="text-danger/60 hover:text-danger"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
              {!v.expenses.length && <p className="py-4 text-center text-xs text-navy/35">مفيش مصاريف مسجلة</p>}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-bold">تاريخ الحالة</h2>
            <div className="mt-3 space-y-3">
              {v.statusHistory.map((h) => (
                <div key={h.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
                  <div>
                    <p className="font-semibold">{STATUS[h.toStatus]?.label ?? h.toStatus} {h.fromStatus ? <span className="text-xs text-navy/40">(من {STATUS[h.fromStatus]?.label ?? h.fromStatus})</span> : null}</p>
                    <p className="text-xs text-navy/45">{h.reason} · {dateTimeAr(h.createdAt)} · {h.changedBy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="font-bold">الأرقام</h2>
            <div className="mt-4 space-y-3 text-sm">
              <Line label="سعر الشراء" value={egp(Number(v.purchasePrice))} />
              <Line label="مصاريف" value={egp(data.numbers.expenses)} />
              <Line label="إجمالي التكلفة" value={egp(data.numbers.totalCost)} strong />
              <Line label="سعر البيع" value={v.sellingPrice ? egp(Number(v.sellingPrice)) : '—'} />
              {data.numbers.saleAmount !== null
                ? <Line label="الربح المحقق" value={egp(data.numbers.realizedProfit)} tone="success" strong />
                : <Line label="الربح المتوقع" value={data.numbers.expectedProfit === null ? '—' : egp(data.numbers.expectedProfit)} tone="brand" strong />}
            </div>
          </div>

          {v.purchase && (
            <div className="card p-5">
              <h2 className="font-bold">الشراء</h2>
              <p className="mt-2 text-sm text-navy/60">عقد {v.purchase.number} · {dateAr(v.purchase.date)}</p>
              <p className="text-sm">البائع: {v.purchase.sellerName}</p>
              <p className="text-sm">السعر: {egp(Number(v.purchase.price))} · متبقي {egp(Number(v.purchase.remainingAmount))}</p>
            </div>
          )}

          {v.sale && (
            <div className="card p-5">
              <h2 className="font-bold">البيع</h2>
              <p className="mt-2 text-sm text-navy/60">عقد {v.sale.number} · {dateAr(v.sale.date)}</p>
              <p className="text-sm">العميل: {v.sale.customer.name} · {v.sale.customer.phone}</p>
              <p className="text-sm">السعر: {egp(Number(v.sale.price))} · متبقي {egp(Number(v.sale.remainingAmount))}</p>
            </div>
          )}

          <div className="card p-5">
            <h2 className="font-bold">تغيير الحالة</h2>
            <form onSubmit={changeStatus} className="mt-3 space-y-3">
              <select required value={statusForm.status} onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })} className="input">
                <option value="">اختر الحالة</option>
                <option value="AVAILABLE">متاحة</option><option value="RESERVED">محجوزة</option><option value="SOLD">مباعة</option><option value="UNAVAILABLE">غير متاحة</option>
              </select>
              <input required value={statusForm.reason} onChange={(e) => setStatusForm({ ...statusForm, reason: e.target.value })} placeholder="سبب التغيير (مطلوب)" className="input" />
              <button type="submit" className="btn-dark w-full">تحديث الحالة</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

function Line({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'success' | 'brand' }) {
  return (
    <div className="flex items-center justify-between border-b border-line pb-2 last:border-0">
      <span className="text-navy/50">{label}</span>
      <span className={`${strong ? 'text-base font-extrabold' : 'font-semibold'} ${tone === 'success' ? 'text-success' : tone === 'brand' ? 'text-brand' : 'text-navy'}`}>{value}</span>
    </div>
  );
}
