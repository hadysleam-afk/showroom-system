import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { api, type Card } from '../lib/api';
import { VehicleCard, VehicleCardSkeleton } from '../components/VehicleCard';
import { egpShort, num } from '../lib/format';

type Filters = { brands: { name: string; count: number }[]; bodyTypes: { code: string; count: number }[]; year: { min: number; max: number }; price: { min: number; max: number }; mileage: { max: number } };
const BODY_LABEL: Record<string, string> = { SEDAN: 'سيدان', SUV: 'SUV', HATCHBACK: 'هاتشباك', PICKUP: 'بيك أب', COUPE: 'كوبيه', VAN: 'فان', MICROBUS: 'ميكروباص', WAGON: 'ستيشن', CONVERTIBLE: 'كابريوليه' };

export default function Inventory({ featured = false }: { featured?: boolean }) {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState<Filters | null>(null);
  const [items, setItems] = useState<Card[] | null>(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [openFilters, setOpenFilters] = useState(false);

  const query = useMemo(() => {
    const p = new URLSearchParams(params);
    if (featured) p.set('featured', '1');
    if (!p.get('pageSize')) p.set('pageSize', '12');
    return p;
  }, [params, featured]);

  useEffect(() => { api.filters().then(setFilters).catch(() => setFilters(null)); }, []);
  useEffect(() => {
    setItems(null);
    api.vehicles(query).then((r) => { setItems(r.items); setMeta({ total: r.total, page: r.page, pages: r.pages }); }).catch(() => setItems([]));
  }, [query]);

  const set = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value === undefined || value === '') next.delete(key); else next.set(key, value);
    next.delete('page');
    setParams(next);
  };
  const active = (key: string) => params.get(key) || '';
  const activeCount = ['q', 'brand', 'bodyType', 'transmission', 'fuelType', 'yearFrom', 'priceMin', 'priceMax', 'mileageMax', 'ownersMax'].filter((k) => params.get(k)).length;

  return (
    <div>
      <div className="border-b border-line/10/10 bg-surface/40">
        <div className="container-x py-8">
          <p className="text-xs font-bold tracking-widest text-accent">{featured ? 'مختارة بعناية' : 'المعرض كامل'}</p>
          <h1 className="mt-2 font-display text-3xl text-ink">{featured ? 'السيارات المميزة' : 'جميع السيارات'}</h1>
          <p className="mt-2 text-sm text-muted">{items ? `${num(meta.total)} سيارة متاحة` : 'جاري التحميل…'} — كل عربية بحالتها وسعرها.</p>
        </div>
      </div>

      <div className="container-x grid gap-8 py-10 lg:grid-cols-[300px_1fr]">
        <aside className={`${openFilters ? 'block' : 'hidden'} lg:block`}>
          <div className="sticky top-28 space-y-5">
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold"><SlidersHorizontal className="h-4 w-4 text-accent" /> فلترة</h2>
                {activeCount > 0 && (
                  <button onClick={() => setParams(featured ? new URLSearchParams({ featured: '1' }) : new URLSearchParams())} className="text-xs font-semibold text-danger">
                    مسح ({activeCount})
                  </button>
                )}
              </div>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="label">بحث</label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" />
                    <input defaultValue={active('q')} onBlur={(e) => set('q', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && set('q', (e.target as HTMLInputElement).value)} placeholder="ماركة / موديل" className="input pe-9" />
                  </div>
                </div>
                <div>
                  <label className="label">الماركة</label>
                  <select value={active('brand')} onChange={(e) => set('brand', e.target.value)} className="input">
                    <option value="">كل الماركات</option>
                    {filters?.brands.map((b) => <option key={b.name} value={b.name}>{b.name} ({b.count})</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">نوع العربية</label>
                  <select value={active('bodyType')} onChange={(e) => set('bodyType', e.target.value)} className="input">
                    <option value="">كل الأنواع</option>
                    {filters?.bodyTypes.map((b) => <option key={b.code} value={b.code}>{BODY_LABEL[b.code] ?? b.code} ({b.count})</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">من سنة</label><input type="number" value={active('yearFrom')} onChange={(e) => set('yearFrom', e.target.value)} placeholder="2015" className="input" /></div>
                  <div><label className="label">لـ سنة</label><input type="number" value={active('yearTo')} onChange={(e) => set('yearTo', e.target.value)} placeholder="2026" className="input" /></div>
                </div>
                <div>
                  <label className="label">السعر (ج.م)</label>
                  <div className="grid grid-cols-2 gap-3">
                    <input type="number" value={active('priceMin')} onChange={(e) => set('priceMin', e.target.value)} placeholder={filters ? egpShort(filters.price.min) : 'من'} className="input" />
                    <input type="number" value={active('priceMax')} onChange={(e) => set('priceMax', e.target.value)} placeholder={filters ? egpShort(filters.price.max) : 'إلى'} className="input" />
                  </div>
                </div>
                <div>
                  <label className="label">الفتيس</label>
                  <select value={active('transmission')} onChange={(e) => set('transmission', e.target.value)} className="input">
                    <option value="">الكل</option><option value="AUTOMATIC">أوتوماتيك</option><option value="MANUAL">مانيوال</option><option value="CVT">CVT</option><option value="DUAL_CLUTCH">دبل كلتش</option>
                  </select>
                </div>
                <div>
                  <label className="label">الوقود</label>
                  <select value={active('fuelType')} onChange={(e) => set('fuelType', e.target.value)} className="input">
                    <option value="">الكل</option><option value="PETROL">بنزين</option><option value="DIESEL">ديزل</option><option value="HYBRID">هايبرد</option><option value="ELECTRIC">كهرباء</option><option value="NATURAL_GAS">غاز طبيعي</option>
                  </select>
                </div>
                <div><label className="label">أقصى عداد (كم)</label><input type="number" value={active('mileageMax')} onChange={(e) => set('mileageMax', e.target.value)} placeholder="100000" className="input" /></div>
                <div>
                  <label className="label">أقصى عدد مالكين</label>
                  <select value={active('ownersMax')} onChange={(e) => set('ownersMax', e.target.value)} className="input">
                    <option value="">الكل</option><option value="1">مالك واحد</option><option value="2">حتى ٢</option><option value="3">حتى ٣</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <button onClick={() => setOpenFilters((v) => !v)} className="btn-ghost lg:hidden">
              <SlidersHorizontal className="h-4 w-4" /> فلترة {activeCount ? `(${activeCount})` : ''}
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted">ترتيب:</span>
              <select value={active('sort') || 'newest'} onChange={(e) => set('sort', e.target.value)} className="rounded-xl border border-line/10 bg-raised px-3 py-2 text-sm font-semibold text-ink focus:border-accent focus:outline-none">
                <option value="newest">الأحدث</option><option value="price_asc">الأقل سعرًا</option><option value="price_desc">الأعلى سعرًا</option><option value="mileage_asc">الأقل عدادًا</option><option value="year_desc">الأحدث سنة</option>
              </select>
            </div>
          </div>

          {items && items.length === 0 && (
            <div className="card grid place-items-center p-16 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-surface text-ink/30"><Search className="h-6 w-6" /></div>
              <p className="mt-4 font-display text-lg">مفيش نتايج مطابقة</p>
              <p className="mt-1 text-sm text-muted">جرب تقلل الفلاتر أو تبحث بماركة تانية.</p>
              <button onClick={() => setParams(new URLSearchParams())} className="btn-ghost mt-5">مسح الفلاتر</button>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {!items && Array.from({ length: 6 }).map((_, i) => <VehicleCardSkeleton key={i} />)}
            {items?.map((car) => <VehicleCard key={car.id} car={car} />)}
          </div>

          {meta.pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button disabled={meta.page <= 1} onClick={() => set('page', String(meta.page - 1))} className="btn-ghost px-3 py-2 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
              {Array.from({ length: Math.min(7, meta.pages) }, (_, i) => {
                const start = Math.max(1, Math.min(meta.page - 3, meta.pages - 6));
                const page = start + i;
                if (page > meta.pages) return null;
                return (
                  <button key={page} onClick={() => set('page', String(page))} className={`h-10 w-10 rounded-xl text-sm font-bold ${page === meta.page ? 'bg-accent text-base' : 'border border-line/10 bg-surface text-ink hover:border-accent'}`}>{page}</button>
                );
              })}
              <button disabled={meta.page >= meta.pages} onClick={() => set('page', String(meta.page + 1))} className="btn-ghost px-3 py-2 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
