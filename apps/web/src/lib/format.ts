export const egp = (value: number | null | undefined) =>
  value === null || value === undefined
    ? 'السعر عند الاستفسار'
    : `${new Intl.NumberFormat('en-US').format(Math.round(value))} ج.م`;

export const egpShort = (value: number | null | undefined) => {
  if (value === null || value === undefined) return '—';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)} مليون`;
  if (value >= 1000) return `${Math.round(value / 1000)} ألف`;
  return `${value}`;
};

export const num = (value: number) => new Intl.NumberFormat('en-US').format(value);

export const km = (value: number) => `${new Intl.NumberFormat('en-US').format(value)} كم`;

export const dateAr = (value: string | Date) =>
  new Date(value).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

export const timeAr = (value: string | Date) =>
  new Date(value).toLocaleString('ar-EG', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export const waLink = (phone: string, text: string) => {
  const clean = (phone || '').replace(/\D/g, '');
  const withCountry = clean.startsWith('20') ? clean : clean.startsWith('0') ? `20${clean.slice(1)}` : clean;
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(text)}`;
};

export const telLink = (phone: string) => `tel:${(phone || '').replace(/\s/g, '')}`;
