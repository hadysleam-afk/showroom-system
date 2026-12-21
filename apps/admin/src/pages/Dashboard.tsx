import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Car, TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownRight, MessageSquare, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { egp, num, dateAr } from '../lib/format';

type Overview = {
  range: { from: string; to: string };
  inventory: { total: number; available: number; reserved: number; sold: number; unavailable: number };
  financial: {
    purchaseCosts: number; revenue: number; cashReceived: number; cashPaid: number; vehicleExpenses: number;
    generalExpenses: number; netCash: number; realizedProfit: number; receivables: number; payables: number;
    salesCount: number; purchasesCount: number;
  };
  activity: {
    recentPurchases: { id: string; number: string; date: string; price: number; vehicle: string; ref: string }[];
    recentSales: { id: string; number: string; date: string; price: number; vehicle: string; ref: string; customer: string }[];
    recentVehicles: { id: string; ref: string; title: string; status: string; image: string | null }[];
    recentInquiries: { id: string; name: string; phone: string; message: string; createdAt: string; status: string; vehicle: string | null }[];
  };
};

type Analytics = {
  monthly: { month: string; salesValue: number; salesCount: number; purchasesValue: number; purchasesCount: number; profit: number }[];
  inventoryDistribution: { byBodyType: { key: string; count: number }[]; byBrand: { key: string; count: number }[]; byStatus: { key: string; count: number }[] };
};

const PIE_COLORS = ['#1769E0', '#16A36A', '#E6A23C', '#092328', '#8B5CF6', '#DC3545', '#0EA5E9', '#64748B'];

export default function Dashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [range, setRange] = useState({ from: '', to: '' });

  useEffect(() => {
    const params = new URLSearchParams();
    if (range.from) params.set('from', range.from);
    if (range.to) params.set('to', range.to);
    const qs = params.toString();
    api.get<Overview>(`/admin/dashboard/overview${qs ? `?${qs}` : ''}`).then(setData).catch(() => setData(null));
    api.get<Analytics>(`/admin/dashboard/analytics${qs ? `?${qs}` : ''}`).then(setAnalytics).catch(() => setAnalytics(null));
  }, [range]);

  const f = data?.financial;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">لوحة التحكم</h1>
          <p className="mt-1 text-sm text-navy/50">نظرة سريعة على المخزون والفلوس والحركة.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} className="input w-auto" />
          <span className="text-navy/30">—</span>
          <input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} className="input w-auto" />
          <Link to="/vehicles/new" className="btn-primary"><Plus className="h-4 w-4" /> سيارة جديدة</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi title="إجمالي المخزون" value={num(data?.inventory.total)} sub={`${num(data?.inventory.available)} متاحة · ${num(data?.inventory.sold)} مباعة`} icon={<Car className="h-5 w-5" />} tone="brand" />
        <Kpi title="مبيعات الفترة" value={egp(f?.revenue)} sub={`${num(f?.salesCount)} عقد بيع`} icon={<TrendingUp className="h-5 w-5" />} tone="success" />
        <Kpi title="الربح المحقق" value={egp(f?.realizedProfit)} sub="بعد تكلفة الشراء والمصاريف" icon={<Wallet className="h-5 w-5" />} tone="navy" />
        <Kpi title="صافي النقدية" value={egp(f?.netCash)} sub={`داخل ${egp(f?.cashReceived)} · خارج ${egp(f?.cashPaid)}`} icon={Number(f?.netCash ?? 0) >= 0 ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />} tone={Number(f?.netCash ?? 0) >= 0 ? 'success' : 'danger'} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat label="تكلفة المشتريات" value={egp(f?.purchaseCosts)} />
        <MiniStat label="مصاريف السيارات" value={egp(f?.vehicleExpenses)} />
        <MiniStat label="مستحق ليك (عملاء)" value={egp(f?.receivables)} tone="success" />
        <MiniStat label="مستحق عليك (بائعين)" value={egp(f?.payables)} tone="danger" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">المبيعات والمشتريات شهريًا</h2>
            <span className="text-xs text-navy/40">آخر ١٢ شهر</span>
          </div>
          <div className="mt-4 h-72" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.monthly ?? []}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1769E0" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#1769E0" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="buyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A36A" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#16A36A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E9EC" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B7B80' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7B80' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${Math.round(Number(v) / 1000000)}م`} />
                <Tooltip formatter={(v: number) => egp(v)} contentStyle={{ borderRadius: 12, border: '1px solid #E2E9EC', fontFamily: 'Cairo' }} />
                <Area type="monotone" dataKey="salesValue" name="مبيعات" stroke="#1769E0" strokeWidth={2.5} fill="url(#salesGrad)" />
                <Area type="monotone" dataKey="purchasesValue" name="مشتريات" stroke="#16A36A" strokeWidth={2} fill="url(#buyGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-bold">توزيع المخزون</h2>
          <div className="mt-2 h-72" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={(analytics?.inventoryDistribution.byStatus ?? []).map((s) => ({ name: s.key, value: s.count }))} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {(analytics?.inventoryDistribution.byStatus ?? []).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Legend formatter={(v) => (v === 'AVAILABLE' ? 'متاحة' : v === 'SOLD' ? 'مباعة' : v === 'RESERVED' ? 'محجوزة' : 'غير متاحة')} />
                <Tooltip formatter={(v: number) => `${num(v)} سيارة`} contentStyle={{ borderRadius: 12, border: '1px solid #E2E9EC', fontFamily: 'Cairo' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="آخر المبيعات" action={<Link to="/sales" className="text-xs font-bold text-brand">الكل</Link>}>
          {data?.activity.recentSales.map((s) => (
            <Row key={s.id} title={`${s.vehicle}`} sub={`${s.customer} · ${dateAr(s.date)}`} value={egp(s.price)} />
          ))}
          {!data?.activity.recentSales.length && <Empty />}
        </Panel>
        <Panel title="آخر المشتريات" action={<Link to="/purchases" className="text-xs font-bold text-brand">الكل</Link>}>
          {data?.activity.recentPurchases.map((p) => (
            <Row key={p.id} title={p.vehicle} sub={`${p.ref} · ${dateAr(p.date)}`} value={egp(p.price)} />
          ))}
          {!data?.activity.recentPurchases.length && <Empty />}
        </Panel>
        <Panel title="آخر الاستفسارات" action={<Link to="/inquiries" className="text-xs font-bold text-brand">الكل</Link>}>
          {data?.activity.recentInquiries.map((i) => (
            <div key={i.id} className="flex items-start gap-3 border-t border-line py-3 first:border-0">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-light text-brand"><MessageSquare className="h-4 w-4" /></span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{i.name} · {i.phone}</p>
                <p className="truncate text-xs text-navy/50">{i.message}</p>
              </div>
            </div>
          ))}
          {!data?.activity.recentInquiries.length && <Empty />}
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-bold">أكثر الماركات في المخزون</h2>
          <div className="mt-4 h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(analytics?.inventoryDistribution.byBrand ?? []).map((b) => ({ name: b.key, count: b.count }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E9EC" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7B80' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7B80' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E9EC', fontFamily: 'Cairo' }} />
                <Bar dataKey="count" name="سيارات" fill="#1769E0" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-bold">أحدث السيارات المضافة</h2>
          <div className="mt-3 divide-y divide-line">
            {data?.activity.recentVehicles.map((v) => (
              <Link key={v.id} to={`/vehicles/${v.id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                {v.image ? <img src={v.image} alt="" className="h-11 w-16 rounded-lg object-cover" /> : <div className="h-11 w-16 rounded-lg bg-surface" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{v.title}</p>
                  <p className="text-xs text-navy/45">{v.ref}</p>
                </div>
                <span className="badge bg-surface text-navy/60">{v.status}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Kpi({ title, value, sub, icon, tone }: { title: string; value: string; sub: string; icon: React.ReactNode; tone: 'brand' | 'success' | 'navy' | 'danger' }) {
  const tones = { brand: 'bg-brand-light text-brand', success: 'bg-success/10 text-success', navy: 'bg-navy/5 text-navy', danger: 'bg-danger/10 text-danger' };
  return (
    <div className="kpi">
      <div className="flex items-start justify-between">
        <p className="text-xs font-bold text-navy/50">{title}</p>
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}>{icon}</span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-navy/45">{sub}</p>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: 'success' | 'danger' }) {
  return (
    <div className="card flex items-center justify-between p-4">
      <span className="text-xs font-bold text-navy/50">{label}</span>
      <span className={`text-sm font-extrabold ${tone === 'success' ? 'text-success' : tone === 'danger' ? 'text-danger' : 'text-navy'}`}>{value}</span>
    </div>
  );
}

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="font-bold">{title}</h2>
        {action}
      </div>
      <div>{children}</div>
    </div>
  );
}

function Row({ title, sub, value }: { title: string; sub: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line py-3 first:border-0">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{title}</p>
        <p className="truncate text-xs text-navy/45">{sub}</p>
      </div>
      <span className="shrink-0 text-sm font-bold text-navy">{value}</span>
    </div>
  );
}

function Empty() {
  return <p className="py-6 text-center text-xs text-navy/35">لا توجد بيانات</p>;
}
