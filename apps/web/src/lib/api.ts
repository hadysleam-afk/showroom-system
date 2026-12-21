export type Card = {
  id: string; ref: string; slug: string; brand: string; model: string; trim: string | null; year: number;
  price: number | null; mileage: number; transmission: string; transmissionCode: string; fuelType: string;
  fuelCode: string; condition: string; bodyType: string; bodyCode: string; color: string; status: string;
  available: boolean; isFeatured: boolean; image: string | null; imageAlt: string; createdAt: string;
};
export type Settings = {
  name: string; tagline: string; about: string; phone: string; whatsapp: string; address: string;
  workingHours: string; mapsUrl: string; social: { facebook: string; instagram: string; tiktok: string; youtube: string };
  demoMode: boolean;
};
export type Detail = Card & {
  countryOfOrigin: string | null; colorCode: string | null; previousOwners: number; engineNotes: string | null;
  gearboxNotes: string | null;
  conditionDetails: { overall: string; paint: string; repaintedParts: string | null; replacedParts: string | null; accidentHistory: string | null; maintenance: string | null; inspection: string | null };
  images: { id: string; url: string; alt: string | null; isMain: boolean }[];
};

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message || 'حدث خطأ في تحميل البيانات');
  }
  return res.json();
}

export const api = {
  home: () => get<{ settings: Settings; stats: { available: number; brands: number; sold: number; total: number }; featured: Card[]; recent: Card[]; brands: { name: string; count: number }[] }>('/public/home'),
  filters: () => get<{ brands: { name: string; count: number }[]; bodyTypes: { code: string; count: number }[]; year: { min: number; max: number }; price: { min: number; max: number }; mileage: { max: number } }>('/public/filters'),
  vehicles: (params: URLSearchParams) => get<{ items: Card[]; total: number; page: number; pages: number }>(`/public/vehicles?${params.toString()}`),
  vehicle: (slug: string) => get<{ vehicle: Detail; similar: Card[]; settings: Settings }>(`/public/vehicles/${slug}`),
  settings: () => get<{ settings: Settings }>('/public/settings'),
  inquiry: async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/public/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body?.error?.message || 'تعذر إرسال الطلب، جرب تاني');
    }
    return res.json();
  },
};
