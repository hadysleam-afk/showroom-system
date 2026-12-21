export const egp = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : `${new Intl.NumberFormat('en-US').format(Math.round(value))} ج.م`;

export const num = (value: number | null | undefined) => (value === null || value === undefined ? '—' : new Intl.NumberFormat('en-US').format(value));

export const dateAr = (value?: string | Date | null) =>
  !value ? '—' : new Date(value).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });

export const dateTimeAr = (value?: string | Date | null) =>
  !value ? '—' : new Date(value).toLocaleString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export const isoDate = (value?: string | Date | null) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export const STATUS: Record<string, { label: string; className: string }> = {
  AVAILABLE: { label: 'متاحة', className: 'bg-success/10 text-success' },
  RESERVED: { label: 'محجوزة', className: 'bg-warning/10 text-warning' },
  SOLD: { label: 'مباعة', className: 'bg-brand/10 text-brand' },
  UNAVAILABLE: { label: 'غير متاحة', className: 'bg-navy/10 text-navy/60' },
};
