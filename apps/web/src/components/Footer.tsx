import { Link } from 'react-router-dom';
import { Phone, MessageCircle, MapPin, Clock, Instagram, Facebook } from 'lucide-react';
import { Logo } from './Logo';
import type { Settings } from '../lib/api';
import { telLink, waLink } from '../lib/format';

export function Footer({ settings }: { settings: Settings | null }) {
  return (
    <footer className="mt-24 border-t border-line/10 bg-surface/40">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-5 max-w-xs text-sm leading-7 text-muted">{settings?.tagline || 'سيارات مختارة بعناية، حالة موثقة، وأسعار واضحة.'}</p>
          <div className="mt-6 flex gap-2">
            {settings?.social?.facebook && <a href={settings.social.facebook} target="_blank" rel="noreferrer" className="grid h-10 w-10 place-items-center rounded-full border border-line/15 text-muted hover:border-accent hover:text-accent" aria-label="فيسبوك"><Facebook className="h-4 w-4" /></a>}
            {settings?.social?.instagram && <a href={settings.social.instagram} target="_blank" rel="noreferrer" className="grid h-10 w-10 place-items-center rounded-full border border-line/15 text-muted hover:border-accent hover:text-accent" aria-label="إنستجرام"><Instagram className="h-4 w-4" /></a>}
          </div>
        </div>
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">تصفح</h4>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link to="/cars" className="text-ink/70 hover:text-accent">جميع السيارات</Link></li>
            <li><Link to="/featured" className="text-ink/70 hover:text-accent">السيارات المميزة</Link></li>
            <li><Link to="/about" className="text-ink/70 hover:text-accent">من نحن</Link></li>
            <li><Link to="/contact" className="text-ink/70 hover:text-accent">تواصل معنا</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">تواصل</h4>
          <ul className="mt-5 space-y-3 text-sm">
            {settings?.phone && <li className="flex items-center gap-2 text-ink/70"><Phone className="h-3.5 w-3.5 text-accent" /><a href={telLink(settings.phone)} className="hover:text-accent">{settings.phone}</a></li>}
            {settings?.whatsapp && <li className="flex items-center gap-2 text-ink/70"><MessageCircle className="h-3.5 w-3.5 text-[#25D366]" /><a href={waLink(settings.whatsapp, 'مرحبًا، عايز أستفسر عن السيارات المتاحة')} target="_blank" rel="noreferrer" className="hover:text-accent">واتساب</a></li>}
            {settings?.address && <li className="flex items-start gap-2 text-ink/70"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" /><span>{settings.address}</span></li>}
          </ul>
        </div>
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">مواعيد العمل</h4>
          <p className="mt-5 flex items-start gap-2 text-sm text-ink/70"><Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" /><span>{settings?.workingHours || 'السبت – الخميس: ١٠ ص – ٨ م'}</span></p>
          <Link to="/contact" className="btn-outline mt-6 w-full">زيارة المعرض</Link>
        </div>
      </div>
      <div className="border-t border-line/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-[11px] text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} {settings?.name || 'معرض هادي سليم'} — جميع الحقوق محفوظة.</p>
          <p className="flex items-center gap-3">
            {settings?.demoMode && <span className="rounded-full border border-warning/30 px-2.5 py-1 font-bold text-warning">بيانات تجريبية للعرض</span>}
            <span>تصميم وتطوير: هادي سليم</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
