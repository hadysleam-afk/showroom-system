import { useState } from 'react';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { api, auth } from '../lib/api';
import type { Owner } from '../App';

export default function Login({ onLogin }: { onLogin: (owner: Owner) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await auth.login(email, password);
      api.setCsrf(res.csrfToken);
      const me = await auth.me();
      onLogin(me.owner);
    } catch (err) { setError((err as Error).message); } finally { setLoading(false); }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-navy p-12 text-white lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(23,105,224,.35),transparent_60%)]" />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
              <svg viewBox="0 0 64 64" className="h-7 w-7"><path d="M13 40l4.4-13a6 6 0 015.7-4h18a6 6 0 015.7 4L51 40" stroke="#1769E0" strokeWidth="4.5" fill="none" strokeLinecap="round" /><rect x="10" y="38" width="44" height="11" rx="5" fill="#fff" /><circle cx="20" cy="51" r="4.5" fill="#1769E0" /><circle cx="44" cy="51" r="4.5" fill="#1769E0" /></svg>
            </span>
            <div><p className="font-extrabold">معرض هادي سليم</p><p className="text-[11px] tracking-wide text-white/50">HADY SLEAM MOTORS</p></div>
          </div>
          <div>
            <h1 className="max-w-md text-4xl font-extrabold leading-snug">إدارة المعرض كلها في مكان واحد</h1>
            <p className="mt-4 max-w-sm leading-8 text-white/60">المخزون، المشتريات، المبيعات، الخزينة والتقارير — كل حركة مسجلة، وكل عربية ليها تاريخ.</p>
            <div className="mt-8 flex items-center gap-2 text-xs text-white/40"><ShieldCheck className="h-4 w-4 text-success" /> جلسة آمنة · حماية من محاولات الدخول المتكررة</div>
          </div>
          <p className="text-xs text-white/30">تصميم وتطوير: هادي سليم</p>
        </div>
      </div>
      <div className="grid place-items-center bg-surface p-6">
        <form onSubmit={submit} className="w-full max-w-sm">
          <h2 className="text-2xl font-extrabold">تسجيل الدخول</h2>
          <p className="mt-1 text-sm text-navy/50">الدخول للمالك فقط.</p>
          <div className="mt-7 space-y-4">
            <div>
              <label className="label">البريد الإلكتروني</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/30" />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input pe-9" placeholder="owner@showroom.local" />
              </div>
            </div>
            <div>
              <label className="label">كلمة السر</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/30" />
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input pe-9" placeholder="••••••••" />
              </div>
            </div>
            {error && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">{loading ? 'جاري الدخول…' : 'دخول'}</button>
          </div>
          <p className="mt-6 text-center text-xs text-navy/40">نسيت كلمة السر؟ توكن إعادة التعيين بيظهر في سجل السيرفر.</p>
        </form>
      </div>
    </div>
  );
}
