import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Phone, X, MapPin } from 'lucide-react';
import { Logo } from './Logo';
import type { Settings } from '../lib/api';
import { telLink } from '../lib/format';

const links = [
  { to: '/', label: 'الرئيسية' },
  { to: '/cars', label: 'السيارات' },
  { to: '/featured', label: 'المميزة' },
  { to: '/about', label: 'من نحن' },
  { to: '/contact', label: 'تواصل معنا' },
];

export function Header({ settings }: { settings: Settings | null }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`sticky top-0 z-50 transition ${scrolled ? 'border-b border-line/10 bg-base/90 backdrop-blur-xl' : 'bg-transparent'}`}>
      <div className="container-x flex h-[76px] items-center justify-between gap-6">
        <Link to="/" aria-label="الرئيسية"><Logo /></Link>
        <nav className="hidden items-center gap-8 lg:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) => `relative text-[13px] font-semibold tracking-wide transition ${isActive ? 'text-accent' : 'text-ink/70 hover:text-ink'}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {settings?.phone && (
            <a href={telLink(settings.phone)} className="hidden items-center gap-2 text-[13px] font-bold text-ink/80 hover:text-accent sm:flex">
              <Phone className="h-3.5 w-3.5" /> {settings.phone}
            </a>
          )}
          <Link to="/cars" className="btn-accent hidden px-5 py-2.5 text-[13px] sm:inline-flex">تصفح المعرض</Link>
          <button onClick={() => setOpen((v) => !v)} className="grid h-10 w-10 place-items-center rounded-full border border-line/15 lg:hidden" aria-label="القائمة">
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line/10 bg-base lg:hidden">
          <nav className="container-x flex flex-col py-3">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} className="py-3 text-sm font-semibold text-ink/80">{l.label}</NavLink>
            ))}
            {settings?.address && <p className="flex items-center gap-2 py-2 text-xs text-muted"><MapPin className="h-3.5 w-3.5" /> {settings.address}</p>}
          </nav>
        </div>
      )}
    </header>
  );
}
