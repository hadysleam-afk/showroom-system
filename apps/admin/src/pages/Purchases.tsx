import { useEffect, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { egp, num, dateAr } from '../lib/format';

type Purchase = { id: string; number: string; date: string; price: number; amountPaid: number; remainingAmount: number; sellerName: string; sellerPhone: string | null; vehicle: { id: string; ref: string; title: string; image: string | null } };

export default function Purchases() {
  const [rows, setRows] = useState<Purchase[] | null>(null);
  const [totals, setTotals] = useState({ price: 0, amountPaid: 0, remaining: 0 });
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    brand: '', brandEn: '', model: '', modelEn: '', year: 2022, bodyType: 'SEDAN', mileage: 60000, transmission: 'AUTOMATIC',
    fuelType: 'PETROL', exteriorColor: '', condition: 'VERY_GOOD', paintCondition: 'ORIGINAL', sellingPrice: '',
    sellerName: '', sellerPhone: '', date: new Date().toISOString().slice(0, 10), price: '', paymentMethod: 'CASH', amountPaid: '', notes: '',
  });
  const [error, setError] = useState('');

  const load = () => {
    const p = new URLSearchParams({ pageSize: '50' });
    if (q) p.set('q', q);
    api.get<{ items: Purchase[]; totals: { price: number; amountPaid: number; remaining: number } }>(`/admin/purchases?${p}`)
      .then((r) => { setRows(r.items); setTotals(r.totals); }).catch(() => setRows([]));
  };
  useEffect(load, [q]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/purchases', {
        vehicle: {
          brand: form.brand, brandEn: form.brandEn, model: form.model, modelEn: form.modelEn, year: Number(form.year),
          bodyType: form.bodyType, mileage: Number(form.mileage), transmission: form.transmission, fuelType: form.fuelType,
          exteriorColor: form.exteriorColor, condition: form.condition, paintCondition: form.paintCondition,
          purchasePrice: Number(form.price), sellingPrice: form.sellingPrice ? Number(form.sellingPrice) : null,
          previousOwners: 1, countryOfOrigin: null, colorCode: null, trim: null,
        },
        sellerName: form.sellerName, sellerPhone: form.sellerPhone, date: new Date(form.date).toISOString(),
        price: Number(form.price), paymentMethod: form.paymentMethod, amountPaid: Number(form.amountPaid || 0), notes: form.notes,
      });
      setShowForm(false);
      load();
    } catch (err) { setError((err as Error).message); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">المشتريات</h1><p className="mt-1 text-sm text-navy/50">{num(rows?.length ?? 0)} عملية شراء</p></div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">{showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {showForm ? 'إغلاق' : 'شراء سيارة'}</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4"><p className="text-xs font-bold text-navy/50">إجمالي المشتريات</p><p className="mt-1 text-xl font-extrabold">{egp(totals.price)}</p></div>
        <div className="card p-4"><p className="text-xs font-bold text-navy/50">المدفوع</p><p className="mt-1 text-xl font-extrabold text-success">{egp(totals.amountPaid)}</p></div>
        <div className="card p-4"><p className="text-xs font-bold text-navy/50">المتبقي للبائعين</p><p className="mt-1 text-xl font-extrabold text-danger">{egp(totals.remaining)}</p></div>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card space-y-4 p-5">
          <h2 className="font-bold">تسجيل شراء سيارة</h2>
          {error && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{error}</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            <input required placeholder="الماركة (عربي)" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="input" />
            <input required placeholder="الماركة (إنجليزي)" value={form.brandEn} onChange={(e) => setForm({ ...form, brandEn: e.target.value })} className="input" />
            <input required placeholder="الموديل (عربي)" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="input" />
            <input required placeholder="الموديل (إنجليزي)" value={form.modelEn} onChange={(e) => setForm({ ...form, modelEn: e.target.value })} className="input" />
            <input required type="number" placeholder="سنة الصنع" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} className="input" />
            <input required type="number" placeholder="العداد (كم)" value={form.mileage} onChange={(e) => setForm({ ...form, mileage: Number(e.target.value) })} className="input" />
            <input required placeholder="اللون" value={form.exteriorColor} onChange={(e) => setForm({ ...form, exteriorColor: e.target.value })} className="input" />
            <select value={form.bodyType} onChange={(e) => setForm({ ...form, bodyType: e.target.value })} className="input">
              <option value="SEDAN">سيدان</option><option value="SUV">SUV</option><option value="HATCHBACK">هاتشباك</option><option value="PICKUP">بيك أب</option><option value="VAN">فان</option>
            </select>
            <select value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })} className="input">
              <option value="AUTOMATIC">أوتوماتيك</option><option value="MANUAL">مانيوال</option><option value="CVT">CVT</option>
            </select>
            <input placeholder="اسم البائع" required value={form.sellerName} onChange={(e) => setForm({ ...form, sellerName: e.target.value })} className="input" />
            <input placeholder="تليفون البائع" value={form.sellerPhone} onChange={(e) => setForm({ ...form, sellerPhone: e.target.value })} className="input" />
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="input" />
            <input required type="number" placeholder="سعر الشراء" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input" />
            <input type="number" placeholder="المدفوع" value={form.amountPaid} onChange={(e) => setForm({ ...form, amountPaid: e.target.value })} className="input" />
            <input type="number" placeholder="سعر البيع المتوقع" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} className="input" />
          </div>
          <button type="submit" className="btn-primary">حفظ الشراء</button>
        </form>
      )}

      <div className="card overflow-hidden">
        <div className="border-b border-line p-3">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/30" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="رقم العقد / البائع / السيارة" className="input pe-9" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead className="bg-surface"><tr><th>السيارة</th><th>البائع</th><th>التاريخ</th><th>السعر</th><th>المدفوع</th><th>المتبقي</th></tr></thead>
            <tbody>
              {rows?.map((p) => (
                <tr key={p.id} className="hover:bg-surface/60">
                  <td><div className="flex items-center gap-3">{p.vehicle.image ? <img src={p.vehicle.image} alt="" className="h-10 w-14 rounded-lg object-cover" /> : <div className="h-10 w-14 rounded-lg bg-surface" />}<div><p className="font-bold">{p.vehicle.title}</p><p className="text-xs text-navy/45">{p.vehicle.ref} · {p.number}</p></div></div></td>
                  <td>{p.sellerName}<p className="text-xs text-navy/45">{p.sellerPhone}</p></td>
                  <td className="text-navy/60">{dateAr(p.date)}</td>
                  <td className="font-semibold">{egp(p.price)}</td>
                  <td className="text-success">{egp(p.amountPaid)}</td>
                  <td className={p.remainingAmount > 0 ? 'font-bold text-danger' : 'text-navy/40'}>{egp(p.remainingAmount)}</td>
                </tr>
              ))}
              {rows?.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-sm text-navy/40">لا توجد مشتريات</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
