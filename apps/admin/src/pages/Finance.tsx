import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../lib/api';
import { egp, dateAr } from '../lib/format';

type Tx = { id: string; ref: string; type: string; direction: 'IN' | 'OUT'; amount: number; date: string; method: string; party: string | null; description: string | null; vehicle: { ref: string } | null };
const TYPE: Record<string, string> = { PURCHASE: 'شراء', SALE: 'بيع', VEHICLE_EXPENSE: 'مصروف سيارة', GENERAL_EXPENSE: 'مصروف عام', CUSTOMER_PAYMENT: 'دفعة عميل', SELLER_PAYMENT: 'سداد بائع' };

export default function Finance() {
  const [tab, setTab] = useState<'transactions' | 'expenses' | 'outstanding'>('transactions');
  const [txs, setTxs] = useState<Tx[] | null>(null);
  const [totals, setTotals] = useState({ in: 0, out: 0 });
  const [expenses, setExpenses] = useState<{ vehicleExpenses: any[]; generalExpenses: any[]; totals: { vehicle: number; general: number } } | null>(null);
  const [outstanding, setOutstanding] = useState<any | null>(null);
  const [form, setForm] = useState({ category: 'OTHER', amount: '', date: new Date().toISOString().slice(0, 10), description: '' });

  const load = () => {
    api.get<{ items: Tx[]; totals: { in: number; out: number } }>('/admin/transactions?pageSize=60').then((r) => { setTxs(r.items); setTotals(r.totals); }).catch(() => setTxs([]));
    api.get<any>('/admin/expenses').then(setExpenses).catch(() => setExpenses(null));
    api.get<any>('/admin/outstanding').then(setOutstanding).catch(() => setOutstanding(null));
  };
  useEffect(load, []);

  const addGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await api.post('/admin/expenses/general', { ...form, amount: Number(form.amount) }); setForm({ ...form, amount: '', description: '' }); load(); }
    catch (err) { alert((err as Error).message); }
  };

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">الخزينة</h1><p className="mt-1 text-sm text-navy/50">كل حركة مالية، والمصاريف، والمستحقات.</p></div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="card p-4"><p className="text-xs font-bold text-navy/50">النقدية الداخلة</p><p className="mt-1 text-xl font-extrabold text-success">{egp(totals.in)}</p></div>
        <div className="card p-4"><p className="text-xs font-bold text-navy/50">النقدية الخارجة</p><p className="mt-1 text-xl font-extrabold text-danger">{egp(totals.out)}</p></div>
        <div className="card p-4"><p className="text-xs font-bold text-navy/50">مصاريف السيارات</p><p className="mt-1 text-xl font-extrabold">{egp(expenses?.totals.vehicle ?? 0)}</p></div>
        <div className="card p-4"><p className="text-xs font-bold text-navy/50">مصاريف عامة</p><p className="mt-1 text-xl font-extrabold">{egp(expenses?.totals.general ?? 0)}</p></div>
      </div>

      <div className="flex gap-2">
        {([['transactions', 'الحركة المالية'], ['expenses', 'المصاريف'], ['outstanding', 'المستحقات']] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === key ? 'bg-navy text-white' : 'border border-line bg-white text-navy/60'}`}>{label}</button>
        ))}
      </div>

      {tab === 'transactions' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table>
              <thead className="bg-surface"><tr><th>المرجع</th><th>التاريخ</th><th>النوع</th><th>الطرف</th><th>الوصف</th><th>المبلغ</th></tr></thead>
              <tbody>
                {txs?.map((t) => (
                  <tr key={t.id} className="hover:bg-surface/60">
                    <td className="font-mono text-xs">{t.ref}</td>
                    <td className="text-navy/60">{dateAr(t.date)}</td>
                    <td><span className="badge bg-surface text-navy/60">{TYPE[t.type] ?? t.type}</span></td>
                    <td>{t.party ?? '—'}</td>
                    <td className="max-w-[280px] truncate text-navy/55">{t.description ?? '—'}</td>
                    <td className={t.direction === 'IN' ? 'font-bold text-success' : 'font-bold text-danger'}>{t.direction === 'IN' ? '+' : '−'} {egp(t.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'expenses' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="font-bold">إضافة مصروف عام</h2>
            <form onSubmit={addGeneral} className="mt-3 grid gap-2 sm:grid-cols-2">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input">
                <option value="OTHER">أخرى</option><option value="TRANSPORT">نقل</option><option value="MAINTENANCE">صيانة</option><option value="DOCUMENTATION">أوراق</option>
              </select>
              <input required type="number" placeholder="المبلغ" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="input" />
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="input" />
              <input required placeholder="الوصف" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" />
              <button type="submit" className="btn-primary sm:col-span-2"><Plus className="h-4 w-4" /> إضافة</button>
            </form>
          </div>
          <div className="card p-5">
            <h2 className="font-bold">آخر المصاريف</h2>
            <div className="mt-3 divide-y divide-line text-sm">
              {expenses?.generalExpenses.slice(0, 8).map((e: any) => (
                <div key={e.id} className="flex items-center justify-between py-2.5"><span>{e.description}</span><span className="font-bold">{egp(Number(e.amount))}</span></div>
              ))}
              {expenses?.vehicleExpenses.slice(0, 8).map((e: any) => (
                <div key={e.id} className="flex items-center justify-between py-2.5"><span className="text-navy/60">{e.vehicle.brand} {e.vehicle.model} — {e.description ?? e.category}</span><span className="font-bold">{egp(Number(e.amount))}</span></div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'outstanding' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="card p-5">
            <div className="flex items-center justify-between"><h2 className="font-bold">مستحق ليك (عملاء)</h2><span className="font-extrabold text-success">{egp(outstanding?.totals.receivables ?? 0)}</span></div>
            <div className="mt-3 divide-y divide-line text-sm">
              {outstanding?.customers.map((c: any) => (
                <div key={c.saleId} className="flex items-center justify-between py-2.5"><div><p className="font-semibold">{c.customer.name}</p><p className="text-xs text-navy/45">{c.number} · {c.vehicle.ref}</p></div><span className="font-bold text-danger">{egp(c.remaining)}</span></div>
              ))}
              {!outstanding?.customers.length && <p className="py-6 text-center text-xs text-navy/35">لا يوجد مستحقات</p>}
            </div>
          </div>
          <div className="card p-5">
            <div className="flex items-center justify-between"><h2 className="font-bold">مستحق عليك (بائعين)</h2><span className="font-extrabold text-danger">{egp(outstanding?.totals.payables ?? 0)}</span></div>
            <div className="mt-3 divide-y divide-line text-sm">
              {outstanding?.sellers.map((s: any) => (
                <div key={s.purchaseId} className="flex items-center justify-between py-2.5"><div><p className="font-semibold">{s.seller.name}</p><p className="text-xs text-navy/45">{s.number} · {s.vehicle.ref}</p></div><span className="font-bold">{egp(s.remaining)}</span></div>
              ))}
              {!outstanding?.sellers.length && <p className="py-6 text-center text-xs text-navy/35">لا يوجد مستحقات</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
