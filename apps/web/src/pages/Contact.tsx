import { useState } from 'react';
import { Phone, MessageCircle, MapPin, Clock, CheckCircle2, Send } from 'lucide-react';
import { api } from '../lib/api';
import { useSettings } from '../App';
import { telLink, waLink } from '../lib/format';

export default function Contact() {
  const settings = useSettings();
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  return (
    <div className="container-x py-14">
      <div className="max-w-2xl">
        <p className="eyebrow text-accent">تواصل معنا</p>
        <h1 className="mt-2 font-display text-4xl">إحنا هنا للإجابة على أي سؤال</h1>
        <p className="mt-3 text-sm leading-7 text-muted">كلمنا على التليفون أو واتساب، أو ابعتلنا رسالة وهنرد عليك في أقرب وقت.</p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_420px]">
        <div className="card p-7">
          <h2 className="font-display text-2xl">ابعت رسالة</h2>
          {sent ? (
            <div className="mt-6 flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 p-5 text-sm font-semibold text-success">
              <CheckCircle2 className="h-5 w-5" /> وصلتنا رسالتك — هنتواصل معاك قريب.
            </div>
          ) : (
            <form
              className="mt-6 grid gap-4 sm:grid-cols-2"
              onSubmit={async (e) => {
                e.preventDefault();
                setError('');
                try {
                  await api.inquiry(form);
                  setSent(true);
                } catch (err) { setError((err as Error).message); }
              }}
            >
              <div><label className="label">الاسم</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
              <div><label className="label">رقم الموبايل</label><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" placeholder="01xxxxxxxxx" /></div>
              <div className="sm:col-span-2"><label className="label">رسالتك</label><textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input" /></div>
              {error && <p className="sm:col-span-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error}</p>}
              <button type="submit" className="btn-accent sm:col-span-2"><Send className="h-4 w-4" /> إرسال</button>
            </form>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-6">
            <h3 className="text-sm font-bold">بيانات التواصل</h3>
            <ul className="mt-4 space-y-4 text-sm">
              {settings?.phone && (
                <li className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-accent/25 text-accent"><Phone className="h-4 w-4" /></span><a href={telLink(settings.phone)} className="font-semibold">{settings.phone}</a></li>
              )}
              {settings?.whatsapp && (
                <li className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#25D366]/10 text-[#25D366]"><MessageCircle className="h-4 w-4" /></span><a href={waLink(settings.whatsapp, 'مرحبًا، عايز أستفسر')} target="_blank" rel="noreferrer" className="font-semibold">واتساب</a></li>
              )}
              {settings?.address && (
                <li className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-accent/25 text-accent"><MapPin className="h-4 w-4" /></span><span className="leading-7 text-muted">{settings.address}</span></li>
              )}
              {settings?.workingHours && (
                <li className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-accent/25 text-accent"><Clock className="h-4 w-4" /></span><span className="leading-7 text-muted">{settings.workingHours}</span></li>
              )}
            </ul>
          </div>
          {settings?.mapsUrl && (
            <a href={settings.mapsUrl} target="_blank" rel="noreferrer" className="btn-dark w-full"><MapPin className="h-4 w-4" /> افتح الموقع على الخريطة</a>
          )}
        </div>
      </div>
    </div>
  );
}
