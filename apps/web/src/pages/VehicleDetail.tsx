import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Phone, MessageCircle, ChevronLeft, ChevronRight, X, Check, ArrowLeft, Share2, ShieldCheck, Gauge, Fuel, Cog, Calendar, Palette, Car } from 'lucide-react';
import { api, type Detail, type Card, type Settings } from '../lib/api';
import { egp, km, telLink, waLink } from '../lib/format';
import { VehicleCard } from '../components/VehicleCard';

export default function VehicleDetail() {
  const { slug = '' } = useParams();
  const [data, setData] = useState<{ vehicle: Detail; similar: Card[]; settings: Settings } | null>(null);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setData(null);
    api.vehicle(slug).then((r) => { setData(r); setActive(0); }).catch((e) => setError(e.message));
  }, [slug]);

  if (error) return (
    <div className="container-x py-32 text-center">
      <p className="font-display text-3xl">{error}</p>
      <Link to="/cars" className="btn-outline mt-6">كل السيارات</Link>
    </div>
  );
  if (!data) return <div className="container-x py-10"><div className="skeleton aspect-[16/9] w-full" /></div>;

  const { vehicle: v, similar, settings } = data;
  const title = `${v.brand} ${v.model}`;
  const waText = `مرحباً، أنا مهتم بسيارة ${v.brand} ${v.model} ${v.year}، رقم السيارة: ${v.ref}. أريد معرفة المزيد من التفاصيل.`;
  const specs = [
    { icon: Calendar, label: 'سنة الصنع', value: String(v.year) },
    { icon: Fuel, label: 'الوقود', value: v.fuelType },
    { icon: Cog, label: 'ناقل الحركة', value: v.transmission },
    { icon: Gauge, label: 'العداد', value: km(v.mileage) },
    { icon: Car, label: 'نوع الهيكل', value: v.bodyType },
    { icon: Palette, label: 'اللون', value: v.color },
  ];
  const equipment: [string, string | null][] = [
    ['الحالة العامة', v.conditionDetails.overall],
    ['الدهان', v.conditionDetails.paint],
    ['أجزاء معادة الدهان', v.conditionDetails.repaintedParts],
    ['أجزاء متغيرة', v.conditionDetails.replacedParts],
    ['تاريخ الحوادث', v.conditionDetails.accidentHistory],
    ['الصيانة', v.conditionDetails.maintenance],
    ['ملاحظات الفحص', v.conditionDetails.inspection],
    ['عدد المالكين', String(v.previousOwners)],
    ['بلد المنشأ', v.countryOfOrigin],
    ['ملاحظات الموتور', v.engineNotes],
    ['ملاحظات الفتيس', v.gearboxNotes],
    ['كود اللون', v.colorCode],
  ];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.inquiry({ ...form, vehicleRef: v.ref, message: form.message || `مهتم بسيارة ${v.brand} ${v.model} ${v.year} (${v.ref})` });
      setSent(true);
    } catch (err) { alert((err as Error).message); } finally { setSending(false); }
  };

  return (
    <div className="pb-10">
      <section className="border-b border-line/10">
        <div className="container-x pt-6">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-muted">
            <Link to="/" className="hover:text-ink">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" />
            <Link to="/cars" className="hover:text-ink">المعرض</Link>
            <ChevronLeft className="h-3 w-3" />
            <span className="text-accent">{v.ref}</span>
          </div>
        </div>
        <div className="container-x mt-5 grid gap-2 md:grid-cols-[1fr_260px] lg:grid-cols-[1fr_320px]">
          <div className="relative overflow-hidden rounded-xl2 bg-surface">
            <img src={v.images[active]?.url || v.image || ''} alt={`${title} ${v.year}`} className="aspect-[16/10] w-full cursor-zoom-in object-cover" onClick={() => setLightbox(true)} />
            <div className="absolute inset-x-4 bottom-4 flex items-center justify-between">
              <div className="flex gap-2">
                <button onClick={() => setActive((a) => (a - 1 + v.images.length) % v.images.length)} className="grid h-10 w-10 place-items-center rounded-full bg-base/70 text-ink backdrop-blur transition hover:bg-accent hover:text-base"><ChevronRight className="h-4 w-4" /></button>
                <button onClick={() => setActive((a) => (a + 1) % v.images.length)} className="grid h-10 w-10 place-items-center rounded-full bg-base/70 text-ink backdrop-blur transition hover:bg-accent hover:text-base"><ChevronLeft className="h-4 w-4" /></button>
              </div>
              <span className="rounded-full bg-base/70 px-3 py-1.5 text-[11px] font-bold tracking-widest text-ink backdrop-blur">{active + 1} / {v.images.length}</span>
            </div>
            {v.isFeatured && <span className="badge absolute end-4 top-4 bg-accent text-base">مميزة</span>}
          </div>
          <div className="hidden gap-2 md:grid">
            {v.images.slice(1, 3).map((img, i) => (
              <button key={img.id} onClick={() => setActive(i + 1)} className="overflow-hidden rounded-xl2 bg-surface">
                <img src={img.url} alt="" className="h-full w-full object-cover transition duration-500 hover:scale-105" />
              </button>
            ))}
          </div>
        </div>
        {v.images.length > 3 && (
          <div className="container-x mt-2 flex gap-2 overflow-x-auto no-scrollbar">
            {v.images.map((img, i) => (
              <button key={img.id} onClick={() => setActive(i)} className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border transition ${i === active ? 'border-accent' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                <img src={img.url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="container-x mt-10 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line/10 pb-8">
            <div>
              <p className="eyebrow">{v.brand} · {v.bodyType}</p>
              <h1 className="mt-3 font-display text-4xl leading-tight md:text-5xl">{title} <span className="text-muted">{v.year}</span></h1>
              {v.trim && <p className="mt-2 text-sm text-muted">{v.trim} · رقم السيارة {v.ref}</p>}
            </div>
            <div className="text-left">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">سعر المعرض</p>
              <p className="mt-1 font-display text-4xl text-accent">{egp(v.price)}</p>
              <p className="mt-1 text-[11px] text-muted">{v.available ? 'متاحة الآن' : 'غير متاحة حاليًا'}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-y-6 border-b border-line/10 py-7 sm:grid-cols-3 lg:grid-cols-6">
            {specs.map((s) => (
              <div key={s.label} className="border-e border-line/10 pe-4 last:border-0">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-muted"><s.icon className="h-3 w-3 text-accent/70" />{s.label}</p>
                <p className="mt-2 text-sm font-bold">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="py-9">
            <h2 className="font-display text-2xl">حالة السيارة والتجهيزات</h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">كل بند هنا مسجل من فحص المعرض. لو حاجة غير معروفة، مكتوب «لم يُذكر» — مش بنخمن.</p>
            <div className="mt-7 grid gap-x-10 gap-y-0 sm:grid-cols-2 lg:grid-cols-3">
              {equipment.map(([label, value]) => (
                <div key={label} className="flex items-start gap-2 border-b border-line/10 py-3">
                  <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${value ? 'text-accent' : 'text-muted/30'}`} />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</p>
                    <p className="mt-0.5 text-sm">{value || 'لم يُذكر'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-accent/10 text-accent"><ShieldCheck className="h-5 w-5" /></span>
              <div>
                <p className="font-bold">معاينة داخل المعرض</p>
                <p className="text-xs text-muted">المعرض لا يستقبل حجز أو دفع أونلاين. المعاينة والشراء داخل المعرض فقط.</p>
              </div>
            </div>
            <Link to="/contact" className="btn-outline">العنوان والمواعيد</Link>
          </div>
        </div>

        <aside>
          <div className="sticky top-24 space-y-4">
            <div className="card p-6">
              <h2 className="font-display text-2xl">مهتم بالسيارة؟</h2>
              <p className="mt-1 text-xs text-muted">اترك بياناتك وهنتواصل معاك، أو كلمنا واتساب مباشرة.</p>
              {sent ? (
                <div className="mt-6 rounded-xl border border-success/30 bg-success/10 p-4 text-sm font-semibold text-success">وصلنا طلبك — هنتواصل معاك قريب.</div>
              ) : (
                <form onSubmit={submit} className="mt-5 space-y-3">
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="الاسم" className="input" />
                  <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="رقم الموبايل" className="input" />
                  <textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="أي تفاصيل تحب تعرفها؟" className="input" />
                  <button type="submit" disabled={sending} className="btn-accent w-full">{sending ? 'جاري الإرسال…' : 'أرسل استفسار'}</button>
                </form>
              )}
              <div className="mt-3 space-y-2">
                {settings?.whatsapp && <a href={waLink(settings.whatsapp, waText)} target="_blank" rel="noreferrer" className="btn-whatsapp w-full"><MessageCircle className="h-4 w-4" /> واتساب مباشر</a>}
                {settings?.phone && <a href={telLink(settings.phone)} className="btn-outline w-full"><Phone className="h-4 w-4" /> اتصل بالمعرض</a>}
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-line/10 pt-4 text-[11px] text-muted">
                <span>رقم السيارة</span><span className="font-bold tracking-widest text-ink">{v.ref}</span>
              </div>
            </div>
            <button onClick={() => { void navigator.clipboard?.writeText(window.location.href); }} className="flex w-full items-center justify-center gap-2 rounded-xl border border-line/10 py-3 text-xs font-bold text-muted hover:text-ink">
              <Share2 className="h-3.5 w-3.5" /> انسخ رابط السيارة
            </button>
          </div>
        </aside>
      </section>

      {similar.length > 0 && (
        <section className="container-x mt-16 border-t border-line/10 pt-12">
          <div className="flex items-end justify-between">
            <div>
              <p className="eyebrow">من نفس الفئة</p>
              <h2 className="mt-2 font-display text-3xl">سيارات مشابهة</h2>
            </div>
            <Link to="/cars" className="hidden items-center gap-2 text-xs font-bold text-muted hover:text-accent sm:flex">كل السيارات <ArrowLeft className="h-3.5 w-3.5" /></Link>
          </div>
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((car) => <VehicleCard key={car.id} car={car} />)}
          </div>
        </section>
      )}

      {lightbox && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-base/95 p-4" onClick={() => setLightbox(false)}>
          <button className="absolute end-5 top-5 grid h-11 w-11 place-items-center rounded-full border border-line/20 text-ink"><X className="h-5 w-5" /></button>
          <img src={v.images[active]?.url || ''} alt={title} className="max-h-[88vh] max-w-full rounded-xl object-contain" />
        </div>
      )}
    </div>
  );
}
