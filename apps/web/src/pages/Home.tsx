import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShieldCheck, FileCheck2, Wallet, ArrowLeft, Phone, MessageCircle, Car, Users, BadgeCheck, Star } from 'lucide-react';
import { api, type Card, type Settings } from '../lib/api';
import { VehicleCard, VehicleCardSkeleton } from '../components/VehicleCard';
import { num, telLink, waLink } from '../lib/format';

type HomeData = {
  settings: Settings;
  stats: { available: number; brands: number; sold: number; total: number };
  featured: Card[];
  recent: Card[];
  brands: { name: string; count: number }[];
};

const HERO_FALLBACK = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1600&q=80&auto=format&fit=crop';

export default function Home() {
  const [data, setData] = useState<HomeData | null>(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [q, setQ] = useState({ term: '', brand: '', year: '', priceMax: '' });

  useEffect(() => {
    let alive = true;
    const load = async (attempt = 0): Promise<void> => {
      try {
        const home = await api.home();
        if (alive) setData(home);
      } catch (e) {
        if (!alive) return;
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
          if (alive) await load(attempt + 1);
          return;
        }
        setError((e as Error).message);
      }
    };
    void load();
    return () => { alive = false; };
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.term) params.set('q', q.term);
    if (q.brand) params.set('brand', q.brand);
    if (q.year) params.set('yearFrom', q.year);
    if (q.priceMax) params.set('priceMax', q.priceMax);
    navigate(`/cars?${params.toString()}`);
  };

  const heroImage = data?.featured[0]?.image || data?.recent[0]?.image || HERO_FALLBACK;

  return (
    <div>
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroImage} alt="" className="h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-l from-base via-base/85 to-base/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-base via-transparent to-base/70" />
        </div>
        <div className="container-x relative grid min-h-[620px] items-center gap-10 py-16 lg:grid-cols-[1.1fr_1fr]">
          <div className="max-w-2xl">
            <p className="eyebrow flex items-center gap-2"><Star className="h-3 w-3" /> معرض سيارات مختارة</p>
            <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.08] md:text-6xl lg:text-[68px]">
              قُد سيارتك
              <br />
              <span className="text-accent">بثقة كاملة</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-8 text-muted">
              كل سيارة في المعرض مفحوصة فنيًا، وحالتها موثقة بالتفصيل — الدهان، الأجزاء المتغيرة، الموتور والفتيس.
              تعرف بالظبط إيه اللي بتشتريه قبل ما تدفع.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/cars" className="btn-accent">تصفح المعرض <ArrowLeft className="h-4 w-4" /></Link>
              {data?.settings?.whatsapp && (
                <a href={waLink(data.settings.whatsapp, 'مرحبًا، عايز أستفسر عن السيارات المتاحة')} target="_blank" rel="noreferrer" className="btn-outline">
                  <MessageCircle className="h-4 w-4" /> تواصل واتساب
                </a>
              )}
            </div>
            <div className="mt-12 flex flex-wrap items-center gap-x-10 gap-y-5">
              <Stat value={data ? `+${num(data.stats.available)}` : '—'} label="سيارة متاحة" />
              <Stat value={data ? num(data.stats.brands) : '—'} label="ماركة" />
              <Stat value={data ? `+${num(data.stats.sold)}` : '—'} label="عميل اشترى" />
            </div>
          </div>
          <div className="hidden lg:block" />
        </div>

        {/* search bar */}
        <div className="container-x relative -mt-6 pb-4">
          <form onSubmit={submit} className="card grid gap-3 p-4 shadow-lux md:grid-cols-[1.3fr_1fr_.7fr_.9fr_auto]">
            <div>
              <label className="label">ابحث</label>
              <input value={q.term} onChange={(e) => setQ({ ...q, term: e.target.value })} placeholder="ماركة أو موديل" className="input" />
            </div>
            <div>
              <label className="label">الماركة</label>
              <select value={q.brand} onChange={(e) => setQ({ ...q, brand: e.target.value })} className="input">
                <option value="">كل الماركات</option>
                {data?.brands.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">سنة الصنع</label>
              <select value={q.year} onChange={(e) => setQ({ ...q, year: e.target.value })} className="input">
                <option value="">الكل</option>
                {Array.from({ length: 14 }, (_, i) => 2026 - i).map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="label">أقصى سعر</label>
              <input type="number" value={q.priceMax} onChange={(e) => setQ({ ...q, priceMax: e.target.value })} placeholder="٢٬٠٠٠٬٠٠٠" className="input" />
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn-accent h-[46px] w-full md:w-auto"><Search className="h-4 w-4" /> ابحث</button>
            </div>
          </form>
        </div>
      </section>

      {/* ---------------------------------------------------------------- trust */}
      <section className="border-y border-line/10 bg-surface/40">
        <div className="container-x grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: <ShieldCheck className="h-4 w-4" />, title: 'فحص فني شامل', text: 'موتور وفتيس وشاسيه' },
            { icon: <FileCheck2 className="h-4 w-4" />, title: 'حالة موثقة', text: 'كل جزء متغير مكتوب' },
            { icon: <Wallet className="h-4 w-4" />, title: 'سعر واضح', text: 'بدون مفاجآت' },
            { icon: <Phone className="h-4 w-4" />, title: 'متابعة بعد البيع', text: 'نقل الملكية والأوراق' },
          ].map((f) => (
            <div key={f.title} className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-accent/25 text-accent">{f.icon}</span>
              <div>
                <p className="text-[13px] font-bold">{f.title}</p>
                <p className="text-[11px] text-muted">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- featured */}
      <section className="container-x py-16">
        <SectionHead eyebrow="اختيارات المعرض" title="سيارات مميزة" desc="أفضل ما وصلنا هذا الشهر — مفحوصة وجاهزة للتسليم." action={<Link to="/featured" className="hidden items-center gap-2 text-xs font-bold text-muted hover:text-accent sm:flex">كل المميزة <ArrowLeft className="h-3.5 w-3.5" /></Link>} />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {!data && !error && Array.from({ length: 4 }).map((_, i) => <VehicleCardSkeleton key={i} />)}
          {data?.featured.slice(0, 8).map((car) => <VehicleCard key={car.id} car={car} />)}
          {data && data.featured.length === 0 && (
            <p className="col-span-full rounded-xl2 border border-dashed border-line/15 p-10 text-center text-sm text-muted">
              مفيش سيارات مميزة حاليًا — <Link to="/cars" className="font-semibold text-accent">شوف كل السيارات</Link>
            </p>
          )}
        </div>
      </section>

      {/* ---------------------------------------------------------------- brands */}
      {!!data?.brands.length && (
        <section className="border-y border-line/10 py-10">
          <div className="container-x">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="me-2 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">تصفح بالماركة</span>
              {data.brands.map((b) => (
                <Link key={b.name} to={`/cars?brand=${encodeURIComponent(b.name)}`} className="rounded-full border border-line/12 px-4 py-2 text-xs font-semibold text-ink/70 transition hover:border-accent hover:text-accent">
                  {b.name} <span className="ms-1 text-muted">{b.count}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------------------------------------------------------------- recent */}
      <section className="container-x py-16">
        <SectionHead eyebrow="وصل حديثًا" title="أحدث السيارات" action={<Link to="/cars" className="hidden items-center gap-2 text-xs font-bold text-muted hover:text-accent sm:flex">كل السيارات <ArrowLeft className="h-3.5 w-3.5" /></Link>} />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {!data && !error && Array.from({ length: 4 }).map((_, i) => <VehicleCardSkeleton key={i} />)}
          {data?.recent.slice(0, 8).map((car) => <VehicleCard key={car.id} car={car} />)}
        </div>
      </section>

      {/* ---------------------------------------------------------------- why us */}
      <section className="border-t border-line/10 bg-surface/30 py-20">
        <div className="container-x grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="eyebrow">ليه معرضنا؟</p>
            <h2 className="mt-3 font-display text-4xl leading-snug">بنبيع عربية، مش بنبيع كلام</h2>
            <p className="mt-5 max-w-lg leading-8 text-muted">
              في سوق المستعمل، أكبر مخاطرة إنك تكتشف حاجة بعد ما تدفع. عشان كده كل عربية عندنا ليها تقرير حالة مكتوب،
              واللي مش متأكدين منه بنقوله بصراحة.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {data?.settings?.phone && <a href={telLink(data.settings.phone)} className="btn-accent"><Phone className="h-4 w-4" /> اتصل بينا</a>}
              <Link to="/about" className="btn-outline">اعرف أكتر</Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { t: 'فحص قبل العرض', d: 'فحص ميكانيكا وكهرباء لكل عربية قبل النشر.' },
              { t: 'شفافية كاملة', d: 'تاريخ الدهان والحوادث مكتوب على صفحة السيارة.' },
              { t: 'أسعار السوق', d: 'السعر مبني على السوق الفعلي، مش رقم عشوائي.' },
              { t: 'إجراءات سهلة', d: 'مساعدة في نقل الملكية والتأمين والتسليم.' },
            ].map((item, i) => (
              <div key={item.t} className="card p-5">
                <span className="font-display text-2xl text-accent/40">0{i + 1}</span>
                <p className="mt-2 font-bold">{item.t}</p>
                <p className="mt-1 text-sm leading-7 text-muted">{item.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {error && <div className="container-x py-10"><p className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{error}</p></div>}
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-display text-3xl text-ink">{value}</p>
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-widest text-muted">{label}</p>
    </div>
  );
}

export function SectionHead({ eyebrow, title, desc, action }: { eyebrow?: string; title: string; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="mt-2 font-display text-3xl md:text-4xl">{title}</h2>
        {desc && <p className="mt-2 text-sm text-muted">{desc}</p>}
      </div>
      {action}
    </div>
  );
}
