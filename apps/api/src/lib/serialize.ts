import type { Vehicle, VehicleImage } from '@prisma/client';
import { money } from './money';

type VehicleWithImages = Vehicle & { images?: VehicleImage[] };

export const PUBLIC_STATUS_LABEL: Record<string, string> = {
  AVAILABLE: 'متاحة للبيع',
  RESERVED: 'غير متاحة',
  SOLD: 'غير متاحة',
  UNAVAILABLE: 'غير متاحة',
};

export const STATUS_LABEL: Record<string, string> = {
  AVAILABLE: 'متاحة',
  RESERVED: 'محجوزة',
  SOLD: 'مباعة',
  UNAVAILABLE: 'غير متاحة',
};

export const BODY_LABEL: Record<string, string> = {
  SEDAN: 'سيدان',
  SUV: 'SUV',
  HATCHBACK: 'هاتشباك',
  PICKUP: 'بيك أب',
  COUPE: 'كوبيه',
  VAN: 'فان',
  MICROBUS: 'ميكروباص',
  WAGON: 'ستيشن',
  CONVERTIBLE: 'كابريوليه',
};

export const TRANSMISSION_LABEL: Record<string, string> = {
  MANUAL: 'مانيوال',
  AUTOMATIC: 'أوتوماتيك',
  CVT: 'CVT',
  DUAL_CLUTCH: 'دبل كلتش',
};

export const FUEL_LABEL: Record<string, string> = {
  PETROL: 'بنزين',
  DIESEL: 'ديزل',
  HYBRID: 'هايبرد',
  ELECTRIC: 'كهرباء',
  LPG: 'غاز',
  NATURAL_GAS: 'غاز طبيعي',
};

export const CONDITION_LABEL: Record<string, string> = {
  EXCELLENT: 'ممتازة',
  VERY_GOOD: 'جيدة جدًا',
  GOOD: 'جيدة',
  FAIR: 'مقبولة',
  NEEDS_WORK: 'تحتاج شغل',
};

export const PAINT_LABEL: Record<string, string> = {
  ORIGINAL: 'دهان المصنع بالكامل',
  PARTIAL_REPAINT: 'أجزاء معادة الدهان',
  FULL_REPAINT: 'دهان كامل جديد',
};

export const PAYMENT_LABEL: Record<string, string> = {
  CASH: 'كاش',
  BANK_TRANSFER: 'تحويل بنكي',
  CHEQUE: 'شيك',
  INSTALLMENTS: 'تقسيط',
  OTHER: 'أخرى',
};

export const EXPENSE_LABEL: Record<string, string> = {
  TRANSPORT: 'نقل',
  MAINTENANCE: 'صيانة',
  PREPARATION: 'تجهيز',
  INSPECTION: 'فحص',
  DOCUMENTATION: 'أوراق',
  OTHER: 'أخرى',
};

export function imagesOf(vehicle: VehicleWithImages) {
  const images = (vehicle.images || []).slice().sort((a, b) => a.position - b.position);
  const main = images.find((i) => i.isMain) || images[0];
  return { images, main };
}

/** Public card: no cost, no notes, no seller data. */
export function toPublicCard(vehicle: VehicleWithImages) {
  const { main } = imagesOf(vehicle);
  return {
    id: vehicle.id,
    ref: vehicle.ref,
    slug: vehicle.slug,
    brand: vehicle.brand,
    model: vehicle.model,
    trim: vehicle.trim,
    year: vehicle.year,
    price: vehicle.sellingPrice ? money(vehicle.sellingPrice) : null,
    mileage: vehicle.mileage,
    transmission: TRANSMISSION_LABEL[vehicle.transmission],
    transmissionCode: vehicle.transmission,
    fuelType: FUEL_LABEL[vehicle.fuelType],
    fuelCode: vehicle.fuelType,
    condition: CONDITION_LABEL[vehicle.condition],
    bodyType: BODY_LABEL[vehicle.bodyType],
    bodyCode: vehicle.bodyType,
    color: vehicle.exteriorColor,
    status: PUBLIC_STATUS_LABEL[vehicle.status],
    available: vehicle.status === 'AVAILABLE',
    isFeatured: vehicle.isFeatured,
    image: main?.url ?? null,
    imageAlt: main?.alt ?? `${vehicle.brand} ${vehicle.model} ${vehicle.year}`,
    createdAt: vehicle.createdAt,
  };
}

/** Public detail: everything a customer may see, still no money-in data. */
export function toPublicDetail(vehicle: VehicleWithImages) {
  const { images } = imagesOf(vehicle);
  return {
    ...toPublicCard(vehicle),
    countryOfOrigin: vehicle.countryOfOrigin,
    colorCode: vehicle.colorCode,
    previousOwners: vehicle.previousOwners,
    engineNotes: vehicle.engineNotes,
    gearboxNotes: vehicle.gearboxNotes,
    conditionDetails: {
      overall: CONDITION_LABEL[vehicle.condition],
      paint: PAINT_LABEL[vehicle.paintCondition],
      repaintedParts: vehicle.repaintedParts,
      replacedParts: vehicle.replacedParts,
      accidentHistory: vehicle.accidentHistory,
      maintenance: vehicle.maintenanceNotes,
      inspection: vehicle.inspectionNotes,
    },
    images: images.map((i) => ({ id: i.id, url: i.url, alt: i.alt, isMain: i.isMain })),
  };
}

/** Admin list row. */
export function toAdminRow(vehicle: VehicleWithImages & { expenses?: { amount: unknown }[] }) {
  const { main } = imagesOf(vehicle);
  const expenses = (vehicle.expenses || []).reduce((sum, e) => sum + Number(e.amount), 0);
  const purchase = vehicle.purchasePrice ? Number(vehicle.purchasePrice) : 0;
  const totalCost = purchase + expenses;
  const salePrice = vehicle.sellingPrice ? Number(vehicle.sellingPrice) : null;
  return {
    id: vehicle.id,
    ref: vehicle.ref,
    slug: vehicle.slug,
    brand: vehicle.brand,
    model: vehicle.model,
    trim: vehicle.trim,
    year: vehicle.year,
    status: vehicle.status,
    statusLabel: STATUS_LABEL[vehicle.status],
    mileage: vehicle.mileage,
    purchasePrice: purchase,
    sellingPrice: salePrice,
    totalCost,
    expectedProfit: salePrice === null ? null : salePrice - totalCost,
    isFeatured: vehicle.isFeatured,
    isPublic: vehicle.isPublic,
    image: main?.url ?? null,
    createdAt: vehicle.createdAt,
    updatedAt: vehicle.updatedAt,
  };
}
