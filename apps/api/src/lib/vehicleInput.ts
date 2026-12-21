import { z } from 'zod';

const optionalText = z.string().trim().max(2000).optional().or(z.literal('')).transform((v) => (v === '' ? null : v ?? null));

export const vehicleCreateSchema = z.object({
  brand: z.string().trim().min(1).max(60),
  brandEn: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(80),
  modelEn: z.string().trim().min(1).max(80),
  trim: optionalText,
  year: z.coerce.number().int().min(1950).max(new Date().getFullYear() + 1),
  countryOfOrigin: optionalText,
  exteriorColor: z.string().trim().min(1).max(40),
  exteriorColorEn: optionalText,
  colorCode: optionalText,
  bodyType: z.enum(['SEDAN', 'SUV', 'HATCHBACK', 'PICKUP', 'COUPE', 'VAN', 'MICROBUS', 'WAGON', 'CONVERTIBLE']),
  mileage: z.coerce.number().int().min(0).max(2_000_000),
  transmission: z.enum(['MANUAL', 'AUTOMATIC', 'CVT', 'DUAL_CLUTCH']),
  fuelType: z.enum(['PETROL', 'DIESEL', 'HYBRID', 'ELECTRIC', 'LPG', 'NATURAL_GAS']),
  previousOwners: z.coerce.number().int().min(0).max(50).default(1),
  engineNotes: optionalText,
  gearboxNotes: optionalText,
  condition: z.enum(['EXCELLENT', 'VERY_GOOD', 'GOOD', 'FAIR', 'NEEDS_WORK']),
  paintCondition: z.enum(['ORIGINAL', 'PARTIAL_REPAINT', 'FULL_REPAINT']),
  repaintedParts: optionalText,
  replacedParts: optionalText,
  accidentHistory: optionalText,
  maintenanceNotes: optionalText,
  inspectionNotes: optionalText,
  purchasePrice: z.coerce.number().min(0),
  purchaseDate: z.string().datetime().optional().or(z.string().date()).optional(),
  sellingPrice: z.coerce.number().min(0).optional().nullable(),
  status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD', 'UNAVAILABLE']).default('AVAILABLE'),
  acquisitionSource: optionalText,
  internalNotes: optionalText,
  isFeatured: z.boolean().default(false),
  isPublic: z.boolean().default(true),
  images: z.array(z.object({ url: z.string().min(1).max(1000), alt: z.string().max(200).optional() })).max(12).optional(),
});

export const vehicleUpdateSchema = vehicleCreateSchema.partial().omit({ images: true });
