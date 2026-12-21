import { useEffect, useState } from 'react';
import { Save, KeyRound } from 'lucide-react';
import { api, auth } from '../lib/api';

export default function Settings() {
  const [form, setForm] = useState<Record<string, string | boolean>>({});
  const [saved, setSaved] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');

  useEffect(() => {
    api.get<{ settings: Record<string, string | boolean> }>('/admin/settings').then((r) => setForm(r.settings)).catch(() => {});
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await api.patch('/admin/settings', form); setSaved(true); setTimeout(() => setSaved(false), 2500); }
    catch (err) { alert((err as Error).message); }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await auth.changePassword(pw.currentPassword, pw.newPassword); setPw({ currentPassword: '', newPassword: '' }); setPwMsg('تم تغيير كلمة السر'); }
    catch (err) { setPwMsg((err as Error).message); }
  };

  const field = (key: string, label: string, wide?: boolean) => (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label className="label">{label}</label>
      <input value={String(form[key] ?? '')} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="input" />
    </div>
  );

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">الإعدادات</h1><p className="mt-1 text-sm text-navy/50">بيانات المعرض بتظهر على الموقع فورًا بعد الحفظ.</p></div>

      <form onSubmit={save} className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">بيانات المعرض</h2>
          <button type="submit" className="btn-primary"><Save className="h-4 w-4" /> {saved ? 'تم الحفظ' : 'حفظ'}</button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {field('name', 'اسم المعرض')}
          {field('tagline', 'الشعار المختصر')}
          {field('phone', 'التليفون')}
          {field('whatsapp', 'واتساب (بكود الدولة مثال 2010…)')}
          {field('address', 'العنوان', true)}
          {field('workingHours', 'مواعيد العمل', true)}
          {field('mapsUrl', 'لينك الخريطة', true)}
          {field('facebook', 'فيسبوك')}
          {field('instagram', 'إنستجرام')}
          <div className="sm:col-span-2">
            <label className="label">نبذة «من نحن»</label>
            <textarea rows={4} value={String(form.about ?? '')} onChange={(e) => setForm({ ...form, about: e.target.value })} className="input" />
          </div>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={Boolean(form.demoMode)} onChange={(e) => setForm({ ...form, demoMode: e.target.checked })} />
            وضع الديمو (يظهر شريط «بيانات تجريبية» في الفوتر)
          </label>
        </div>
      </form>

      <form onSubmit={changePassword} className="card p-5">
        <h2 className="flex items-center gap-2 font-bold"><KeyRound className="h-4 w-4" /> تغيير كلمة السر</h2>
        {pwMsg && <p className="mt-2 text-sm font-semibold text-brand">{pwMsg}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><label className="label">كلمة السر الحالية</label><input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} className="input" /></div>
          <div><label className="label">كلمة السر الجديدة (١٠+ حروف وأرقام)</label><input type="password" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} className="input" /></div>
        </div>
        <button type="submit" className="btn-dark mt-4">تحديث كلمة السر</button>
      </form>
    </div>
  );
}
