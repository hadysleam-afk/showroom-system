import { useEffect, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { egp, num, dateAr } from '../lib/format';

type Sale = { id: string; number: string; date: string; price: number; amountReceived: number; remainingAmount: number; profit: number; customer: { id: string; name: string; phone: string }; vehicle: { id: string; ref: string; title: string; image: string | null } };
type VehicleOption = { id: string; ref: string; brand: string; model: string; year: number; sellingPrice: number | null };

export default function Sales() {
  const [rows, setRows] = useState<Sale[] | null>(null);
  const [totals, setTotals] = useState({ price: 0, received: 0, remaining: 0 });
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [available, setAvailable] = useState<VehicleOption[]>([]);
  const [form, setForm] = useState({ vehicleId: '', name: '', phone: '', email: '', address: '', date: new Date().toISOString().slice(0, 10), price: '', paymentMethod: 'CASH', amountReceived: '', notes: '' });
  const [error, setError] = useState('');

  const load = () => {
    const p = new URLSearchParams({ pageSize: '50' });
    if (q) p.set('q', q);
    api.get<{ items: Sale[]; totals: { price: number; received: number; remaining: number } }>(`/admin/sales?${p}`)
      .then((r) => { setRows(r.items); setTotals(r.totals); }).catch(() => setRows([]));
  };
  useEffect(load, [q]);
  useEffect(() => {
    api.get<{ items: VehicleOption[] }>('/admin/vehicles?status=AVAILABLE&pageSize=100').then((r) => setAvailable(r.items)).catch(() => setAvailable([]));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/sales', {
        vehicleId: form.vehicleId,
        customer: { name: form.name, phone: form.phone, email: form.email, address: form.address },
        date: new Date(form.date).toISOString(),
        price: Number(form.price), paymentMethod: form.paymentMethod,
        amountReceived: Number(form.amountReceived || 0), notes: form.notes,
      });
      setShowForm(false);
      load();
    } catch (err) { setError((err as Error).message); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">المبيعات</h1><p className="mt-1 text-sm text-navy/50">{num(rows?.length ?? 0)} عقد بيع</p></div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">{showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {showForm ? 'إغلاق' : 'بيع سيارة'}</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4"><p className="text-xs font-bold text-navy/50">إجمالي المبيعات</p><p className="mt-1 text-xl font-extrabold">{egp(totals.price)}</p></div>
        <div className="card p-4"><p className="text-xs font-bold text-navy/50">المستلم</p><p className="mt-1 text-xl font-extrabold text-success">{egp(totals.received)}</p></div>
        <div className="card p-4"><p className="text-xs font-bold text-navy/50">متبقي على العملاء</p><p className="mt-1 text-xl font-extrabold text-danger">{egp(totals.remaining)}</p></div>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card space-y-4 p-5">
          <h2 className="font-bold">تسجيل بيع</h2>
          {error && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{error}</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            <select required value={form.vehicleId} onChange={(e) => {
              const v = available.find((a) => a.id === e.target.value);
              setForm({ ...form, vehicleId: e.target.value, price: v?.sellingPrice ? String(v.sellingPrice) : form.price });
            }} className="input sm:col-span-2">
              <option value="">اختر سيارة متاحة</option>
              {available.map((v) => <option key={v.id} value={v.id}>{v.brand} {v.model} {v.year} — {v.ref}</option>)}
            </select>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="input" />
            <input required placeholder="اسم العميل" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
            <input required placeholder="تليفون العميل" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" />
            <input placeholder="العنوان (اختياري)" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input" />
            <input required type="number" placeholder="سعر البيع" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input" />
            <input type="number" placeholder="المستلم" value={form.amountReceived} onChange={(e) => setForm({ ...form, amountReceived: e.target.value })} className="input" />
            <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="input">
              <option value="CASH">كاش</option><option value="BANK_TRANSFER">تحويل بنكي</option><option value="INSTALLMENTS">تقسيط</option><option value="CHEQUE">شيك</option>
            </select>
          </div>
          <button type="submit" className="btn-primary">حفظ البيع</button>
        </form>
      )}

      <div className="card overflow-hidden">
        <div className="border-b border-line p-3">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/30" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="رقم العقد / العميل / السيارة" className="input pe-9" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead className="bg-surface"><tr><th>السيارة</th><th>العميل</th><th>التاريخ</th><th>السعر</th><th>المستلم</th><th>المتبقي</th><th>الربح</th></tr></thead>
            <tbody>
              {rows?.map((s) => (
                <tr key={s.id} className="hover:bg-surface/60">
                  <td><div className="flex items-center gap-3">{s.vehicle.image ? <img src={s.vehicle.image} alt="" className="h-10 w-14 rounded-lg object-cover" /> : <div className="h-10 w-14 rounded-lg bg-surface" />}<div><p className="font-bold">{s.vehicle.title}</p><p className="text-xs text-navy/45">{s.vehicle.ref} · {s.number}</p></div></div></td>
                  <td>{s.customer.name}<p className="text-xs text-navy/45">{s.customer.phone}</p></td>
                  <td className="text-navy/60">{dateAr(s.date)}</td>
                  <td className="font-semibold">{egp(s.price)}</td>
                  <td className="text-success">{egp(s.amountReceived)}</td>
                  <td className={s.remainingAmount > 0 ? 'font-bold text-danger' : 'text-navy/40'}>{egp(s.remainingAmount)}</td>
                  <td className={s.profit > 0 ? 'font-bold text-success' : 'font-bold text-danger'}>{egp(s.profit)}</td>
                </tr>
              ))}
              {rows?.length === 0 && <tr><td colSpan={7} className="py-12 text-center text-sm text-navy/40">لا توجد مبيعات</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
