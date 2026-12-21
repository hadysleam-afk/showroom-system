import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Upload, X, Save } from 'lucide-react';
import { api } from '../lib/api';

const BODY = { SEDAN: 'سيدان', SUV: 'SUV', HATCHBACK: 'هاتشباك', PICKUP: 'بيك أب', COUPE: 'كوبيه', VAN: 'فان', MICROBUS: 'ميكروباص', WAGON: 'ستيشن', CONVERTIBLE: 'كابريوليه' };
const TRANS = { MANUAL: 'مانيوال', AUTOMATIC: 'أوتوماتيك', CVT: 'CVT', DUAL_CLUTCH: 'دبل كلتش' };
const FUEL = { PETROL: 'بنزين', DIESEL: 'ديزل', HYBRID: 'هايبرد', ELECTRIC: 'كهرباء', LPG: 'غاز', NATURAL_GAS: 'غاز طبيعي' };
const COND = { EXCELLENT: 'ممتازة', VERY_GOOD: 'جيدة جدًا', GOOD: 'جيدة', FAIR: 'مقبولة', NEEDS_WORK: 'تحتاج شغل' };
const PAINT = { ORIGINAL: 'دهان المصنع', PARTIAL_REPAINT: 'أجزاء معادة الدهان', FULL_REPAINT: 'دهان كامل' };

const empty = {
  brand: '', brandEn: '', model: '', modelEn: '', trim: '', year: 2024, countryOfOrigin: '', exteriorColor: '', exteriorColorEn: '', colorCode: '',
  bodyType: 'SEDAN', mileage: 0, transmission: 'AUTOMATIC', fuelType: 'PETROL', previousOwners: 1, engineNotes: '', gearboxNotes: '',
  condition: 'VERY_GOOD', paintCondition: 'ORIGINAL', repaintedParts: '', replacedParts: '', accidentHistory: '', maintenanceNotes: '', inspectionNotes: '',
  purchasePrice: 0, purchaseDate: '', sellingPrice: '', status: 'AVAILABLE', acquisitionSource: '', internalNotes: '', isFeatured: false, isPublic: true,
};

export default function VehicleForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<Record<string, unknown>>(empty);
  const [images, setImages] = useState<{ url: string; alt?: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api.get<{ vehicle: Record<string, unknown> & { images: { url: string; alt: string | null }[] } }>(`/admin/vehicles/${id}`).then((r) => {
      const v = r.vehicle;
      setForm({ ...empty, ...v, sellingPrice: v.sellingPrice ?? '', purchaseDate: v.purchaseDate ? String(v.purchaseDate).slice(0, 10) : '' });
      setImages(v.images.map((i) => ({ url: i.url, alt: i.alt ?? undefined })));
    }).catch((e) => setError((e as Error).message));
  }, [id]);

  const set = (key: string, value: unknown) => setForm((f) => ({ ...f, [key]: value }));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const res = await api.upload(files);
      setImages((prev) => [...prev, ...res.files.map((f) => ({ url: f.url, alt: '' }))].slice(0, 12));
    } catch (e) { alert((e as Error).message); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError('');
    const payload = {
      ...form,
      year: Number(form.year), mileage: Number(form.mileage), previousOwners: Number(form.previousOwners),
      purchasePrice: Number(form.purchasePrice), sellingPrice: form.sellingPrice === '' ? null : Number(form.sellingPrice),
      purchaseDate: form.purchaseDate ? new Date(String(form.purchaseDate)).toISOString() : undefined,
      trim: form.trim || null, colorCode: form.colorCode || null,
    };
    try {
      if (id) {
        await api.patch(`/admin/vehicles/${id}`, payload);
        navigate(`/vehicles/${id}`);
      } else {
        const res = await api.post<{ vehicle: { id: string } }>('/admin/vehicles', { ...payload, images });
        navigate(`/vehicles/${res.vehicle.id}`);
      }
    } catch (err) { setError((err as Error).message); } finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{id ? 'تعديل سيارة' : 'إضافة سيارة جديدة'}</h1>
          <p className="mt-1 text-sm text-navy/50">البيانات الأساسية والفنية وحالة العربية والسعر.</p>
        </div>
        <button type="submit" disabled={saving} className="btn-primary"><Save className="h-4 w-4" /> {saving ? 'جاري الحفظ…' : 'حفظ'}</button>
      </div>

      {error && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{error}</p>}

      <Section title="البيانات الأساسية">
        <Field label="الماركة (عربي)"><input required value={String(form.brand)} onChange={(e) => set('brand', e.target.value)} className="input" /></Field>
        <Field label="الماركة (إنجليزي)"><input required value={String(form.brandEn)} onChange={(e) => set('brandEn', e.target.value)} className="input" /></Field>
        <Field label="الموديل (عربي)"><input required value={String(form.model)} onChange={(e) => set('model', e.target.value)} className="input" /></Field>
        <Field label="الموديل (إنجليزي)"><input required value={String(form.modelEn)} onChange={(e) => set('modelEn', e.target.value)} className="input" /></Field>
        <Field label="الفئة"><input value={String(form.trim ?? '')} onChange={(e) => set('trim', e.target.value)} className="input" /></Field>
        <Field label="سنة الصنع"><input required type="number" value={Number(form.year)} onChange={(e) => set('year', e.target.value)} className="input" /></Field>
        <Field label="بلد المنشأ"><input value={String(form.countryOfOrigin ?? '')} onChange={(e) => set('countryOfOrigin', e.target.value)} className="input" /></Field>
        <Field label="اللون"><input required value={String(form.exteriorColor)} onChange={(e) => set('exteriorColor', e.target.value)} className="input" /></Field>
        <Field label="كود اللون"><input value={String(form.colorCode ?? '')} onChange={(e) => set('colorCode', e.target.value)} className="input" placeholder="#FFFFFF" /></Field>
        <Field label="نوع العربية">
          <select value={String(form.bodyType)} onChange={(e) => set('bodyType', e.target.value)} className="input">
            {Object.entries(BODY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
      </Section>

      <Section title="البيانات الفنية">
        <Field label="العداد (كم)"><input type="number" value={Number(form.mileage)} onChange={(e) => set('mileage', e.target.value)} className="input" /></Field>
        <Field label="الفتيس">
          <select value={String(form.transmission)} onChange={(e) => set('transmission', e.target.value)} className="input">
            {Object.entries(TRANS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="الوقود">
          <select value={String(form.fuelType)} onChange={(e) => set('fuelType', e.target.value)} className="input">
            {Object.entries(FUEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="عدد المالكين السابقين"><input type="number" value={Number(form.previousOwners)} onChange={(e) => set('previousOwners', e.target.value)} className="input" /></Field>
        <Field label="ملاحظات الموتور" wide><textarea rows={2} value={String(form.engineNotes ?? '')} onChange={(e) => set('engineNotes', e.target.value)} className="input" /></Field>
        <Field label="ملاحظات الفتيس" wide><textarea rows={2} value={String(form.gearboxNotes ?? '')} onChange={(e) => set('gearboxNotes', e.target.value)} className="input" /></Field>
      </Section>

      <Section title="حالة السيارة">
        <Field label="الحالة العامة">
          <select value={String(form.condition)} onChange={(e) => set('condition', e.target.value)} className="input">
            {Object.entries(COND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="حالة الدهان">
          <select value={String(form.paintCondition)} onChange={(e) => set('paintCondition', e.target.value)} className="input">
            {Object.entries(PAINT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="أجزاء معادة الدهان"><input value={String(form.repaintedParts ?? '')} onChange={(e) => set('repaintedParts', e.target.value)} className="input" /></Field>
        <Field label="أجزاء متغيرة"><input value={String(form.replacedParts ?? '')} onChange={(e) => set('replacedParts', e.target.value)} className="input" /></Field>
        <Field label="تاريخ الحوادث"><input value={String(form.accidentHistory ?? '')} onChange={(e) => set('accidentHistory', e.target.value)} className="input" /></Field>
        <Field label="الصيانة"><input value={String(form.maintenanceNotes ?? '')} onChange={(e) => set('maintenanceNotes', e.target.value)} className="input" /></Field>
        <Field label="ملاحظات الفحص" wide><textarea rows={2} value={String(form.inspectionNotes ?? '')} onChange={(e) => set('inspectionNotes', e.target.value)} className="input" /></Field>
      </Section>

      <Section title="البيانات المالية">
        <Field label="سعر الشراء (ج.م)"><input required type="number" value={Number(form.purchasePrice)} onChange={(e) => set('purchasePrice', e.target.value)} className="input" /></Field>
        <Field label="تاريخ الشراء"><input type="date" value={String(form.purchaseDate ?? '')} onChange={(e) => set('purchaseDate', e.target.value)} className="input" /></Field>
        <Field label="سعر البيع (ج.م)"><input type="number" value={String(form.sellingPrice ?? '')} onChange={(e) => set('sellingPrice', e.target.value)} className="input" /></Field>
        <Field label="مصدر الشراء"><input value={String(form.acquisitionSource ?? '')} onChange={(e) => set('acquisitionSource', e.target.value)} className="input" /></Field>
        <Field label="الحالة">
          <select value={String(form.status)} onChange={(e) => set('status', e.target.value)} className="input">
            <option value="AVAILABLE">متاحة</option><option value="RESERVED">محجوزة</option><option value="SOLD">مباعة</option><option value="UNAVAILABLE">غير متاحة</option>
          </select>
        </Field>
        <Field label="ملاحظات داخلية" wide><textarea rows={2} value={String(form.internalNotes ?? '')} onChange={(e) => set('internalNotes', e.target.value)} className="input" /></Field>
        <Field label="مميزة"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(form.isFeatured)} onChange={(e) => set('isFeatured', e.target.checked)} /> تظهر في المميزة</label></Field>
        <Field label="ظاهرة للعملاء"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(form.isPublic)} onChange={(e) => set('isPublic', e.target.checked)} /> منشورة على الموقع</label></Field>
      </Section>

      <Section title="الصور (حتى ١٢ صورة)">
        <div className="sm:col-span-2 lg:col-span-3">
          <div className="flex flex-wrap gap-3">
            {images.map((img, i) => (
              <div key={i} className="relative h-24 w-32 overflow-hidden rounded-xl border border-line">
                <img src={img.url} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => setImages(images.filter((_, idx) => idx !== i))} className="absolute end-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-navy/70 text-white"><X className="h-3 w-3" /></button>
                {i === 0 && <span className="absolute bottom-1 start-1 rounded bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white">رئيسية</span>}
              </div>
            ))}
            {images.length < 12 && (
              <label className="grid h-24 w-32 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-navy/40 hover:border-brand hover:text-brand">
                <Upload className="h-5 w-5" />
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => void upload(e.target.files)} />
              </label>
            )}
          </div>
          <p className="mt-2 text-xs text-navy/40">JPG / PNG / WebP · أقصى حجم ٦ ميجا للصورة.</p>
        </div>
      </Section>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <h2 className="mb-4 text-sm font-extrabold text-navy">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </div>
  );
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2 lg:col-span-3' : ''}>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
