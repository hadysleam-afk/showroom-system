import { useEffect, useState } from 'react';
import { Download, Printer, FileSpreadsheet } from 'lucide-react';
import { api } from '../lib/api';
import { egp, num } from '../lib/format';

type Report = {
  summary: { salesCount: number; revenue: number; purchaseCosts: number; vehicleExpenses: number; generalExpenses: number; realizedProfit: number; cashIn: number; cashOut: number; netCash: number };
  sales: { number: string; date: string; vehicle: string; customer: string; price: number; profit: number }[];
  transactions: { ref: string; date: string; type: string; direction: string; amount: number; method: string; description: string | null }[];
};

export default function Reports() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [inventory, setInventory] = useState<any | null>(null);

  useEffect(() => {
    const p = new URLSearchParams();
    if (from) p.set('from', from);
    if (to) p.set('to', to);
    api.get<Report>(`/admin/reports/financial?${p}`).then(setReport).catch(() => setReport(null));
    api.get<any>('/admin/reports/inventory').then(setInventory).catch(() => setInventory(null));
  }, [from, to]);

  const exportFile = (type: string) => {
    const p = new URLSearchParams({ type });
    if (from) p.set('from', from);
    if (to) p.set('to', to);
    window.location.href = `/api/admin/reports/export?${p}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">التقارير</h1><p className="mt-1 text-sm text-navy/50">أرقام من قاعدة البيانات مباشرة، وتصدير Excel وطباعة PDF.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input w-auto" />
          <span className="text-navy/30">—</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input w-auto" />
          <button onClick={() => exportFile('financial')} className="btn-ghost"><FileSpreadsheet className="h-4 w-4" /> Excel مالي</button>
          <button onClick={() => exportFile('inventory')} className="btn-ghost"><Download className="h-4 w-4" /> Excel مخزون</button>
          <button onClick={() => window.print()} className="btn-dark"><Printer className="h-4 w-4" /> طباعة / PDF</button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="إجمالي المبيعات" value={egp(report?.summary.revenue)} />
        <Kpi label="الربح المحقق" value={egp(report?.summary.realizedProfit)} tone="success" />
        <Kpi label="تكلفة المشتريات" value={egp(report?.summary.purchaseCosts)} />
        <Kpi label="صافي النقدية" value={egp(report?.summary.netCash)} />
        <Kpi label="مصاريف السيارات" value={egp(report?.summary.vehicleExpenses)} />
        <Kpi label="مصاريف عامة" value={egp(report?.summary.generalExpenses)} />
        <Kpi label="عدد العقود" value={num(report?.summary.salesCount)} />
        <Kpi label="سيارات في المخزون" value={num(inventory?.summary.count)} />
      </div>

      <div className="card overflow-hidden">
        <h2 className="border-b border-line p-4 font-bold">تقرير المبيعات</h2>
        <div className="overflow-x-auto">
          <table>
            <thead className="bg-surface"><tr><th>العقد</th><th>السيارة</th><th>العميل</th><th>السعر</th><th>الربح</th></tr></thead>
            <tbody>
              {report?.sales.slice(0, 40).map((s) => (
                <tr key={s.number}><td className="font-mono text-xs">{s.number}</td><td>{s.vehicle}</td><td>{s.customer}</td><td className="font-semibold">{egp(s.price)}</td><td className={s.profit > 0 ? 'font-bold text-success' : 'font-bold text-danger'}>{egp(s.profit)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone?: 'success' }) {
  return <div className="card p-4"><p className="text-xs font-bold text-navy/50">{label}</p><p className={`mt-1 text-xl font-extrabold ${tone === 'success' ? 'text-success' : ''}`}>{value}</p></div>;
}
