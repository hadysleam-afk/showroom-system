import { Link } from 'react-router-dom';
import { Gauge, Cog, Fuel, Heart } from 'lucide-react';
import type { Card } from '../lib/api';
import { egp, km } from '../lib/format';

export function VehicleCard({ car }: { car: Card }) {
  return (
    <Link to={`/cars/${car.slug}`} className="group card overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-accent/40">
      <div className="relative aspect-[4/3] overflow-hidden bg-raised">
        {car.image ? (
          <img src={car.image} alt={car.imageAlt} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.06]" />
        ) : (
          <div className="grid h-full place-items-center text-xs text-muted">لا توجد صورة</div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <div className="flex flex-col gap-1.5">
            {car.isFeatured && <span className="badge bg-accent text-base">مميزة</span>}
            {!car.available && <span className="badge bg-danger/90 text-white">غير متاحة</span>}
          </div>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-base/60 text-ink/70 backdrop-blur transition group-hover:text-accent"><Heart className="h-3.5 w-3.5" /></span>
        </div>
      </div>
      <div className="p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">{car.brand} · {car.bodyType}</p>
        <h3 className="mt-2 font-display text-lg leading-snug">{car.model} <span className="text-muted">{car.year}</span></h3>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5"><Gauge className="h-3.5 w-3.5 text-accent/60" />{km(car.mileage)}</span>
          <span className="inline-flex items-center gap-1.5"><Cog className="h-3.5 w-3.5 text-accent/60" />{car.transmission}</span>
          <span className="inline-flex items-center gap-1.5"><Fuel className="h-3.5 w-3.5 text-accent/60" />{car.fuelType}</span>
        </div>
        <div className="mt-4 flex items-end justify-between border-t border-line/10 pt-4">
          <p className="font-display text-xl text-accent">{egp(car.price)}</p>
          <span className="text-[11px] font-bold text-muted transition group-hover:text-ink">عرض التفاصيل</span>
        </div>
      </div>
    </Link>
  );
}

export function VehicleCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-3 w-1/3" />
        <div className="skeleton h-4 w-2/3" />
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-5 w-1/2" />
      </div>
    </div>
  );
}
