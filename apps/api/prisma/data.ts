export type BodyKey = 'SEDAN' | 'SUV' | 'HATCHBACK' | 'PICKUP' | 'COUPE' | 'VAN' | 'MICROBUS' | 'WAGON' | 'CONVERTIBLE';
export type ModelDef = { ar: string; en: string; body: BodyKey; base: number };

export const BRANDS: { ar: string; en: string; country: string; models: ModelDef[] }[] = [
  { ar: 'تويوتا', en: 'Toyota', country: 'اليابان', models: [
    { ar: 'كورولا', en: 'Corolla', body: 'SEDAN', base: 1650000 },
    { ar: 'يارس', en: 'Yaris', body: 'HATCHBACK', base: 1150000 },
    { ar: 'كامري', en: 'Camry', body: 'SEDAN', base: 2600000 },
    { ar: 'راف فور', en: 'RAV4', body: 'SUV', base: 3100000 },
    { ar: 'هايلكس', en: 'Hilux', body: 'PICKUP', base: 2400000 },
    { ar: 'فورتشنر', en: 'Fortuner', body: 'SUV', base: 3400000 },
  ]},
  { ar: 'هيونداي', en: 'Hyundai', country: 'كوريا الجنوبية', models: [
    { ar: 'إلنترا', en: 'Elantra', body: 'SEDAN', base: 1550000 },
    { ar: 'أكسنت', en: 'Accent', body: 'SEDAN', base: 1050000 },
    { ar: 'توسان', en: 'Tucson', body: 'SUV', base: 2750000 },
    { ar: 'كريتا', en: 'Creta', body: 'SUV', base: 1900000 },
    { ar: 'i10', en: 'i10', body: 'HATCHBACK', base: 750000 },
    { ar: 'H1', en: 'H1', body: 'VAN', base: 2100000 },
  ]},
  { ar: 'كيا', en: 'Kia', country: 'كوريا الجنوبية', models: [
    { ar: 'سيراتو', en: 'Cerato', body: 'SEDAN', base: 1450000 },
    { ar: 'سبورتاج', en: 'Sportage', body: 'SUV', base: 2700000 },
    { ar: 'ريو', en: 'Rio', body: 'HATCHBACK', base: 950000 },
    { ar: 'سول', en: 'Soul', body: 'HATCHBACK', base: 1300000 },
    { ar: 'بيجاس', en: 'Pegas', body: 'SEDAN', base: 900000 },
    { ar: 'كارينز', en: 'Carens', body: 'VAN', base: 1750000 },
  ]},
  { ar: 'نيسان', en: 'Nissan', country: 'اليابان', models: [
    { ar: 'صني', en: 'Sunny', body: 'SEDAN', base: 950000 },
    { ar: 'قشقاي', en: 'Qashqai', body: 'SUV', base: 2350000 },
    { ar: 'إكس تريل', en: 'X-Trail', body: 'SUV', base: 2800000 },
    { ar: 'باترول', en: 'Patrol', body: 'SUV', base: 5200000 },
    { ar: 'ميكرا', en: 'Micra', body: 'HATCHBACK', base: 850000 },
  ]},
  { ar: 'شيفروليه', en: 'Chevrolet', country: 'أمريكا', models: [
    { ar: 'أفيو', en: 'Aveo', body: 'SEDAN', base: 820000 },
    { ar: 'أوبترا', en: 'Optra', body: 'SEDAN', base: 880000 },
    { ar: 'كروز', en: 'Cruze', body: 'SEDAN', base: 1150000 },
    { ar: 'تاهو', en: 'Tahoe', body: 'SUV', base: 6500000 },
    { ar: 'ترافيرس', en: 'Traverse', body: 'SUV', base: 4200000 },
  ]},
  { ar: 'مرسيدس', en: 'Mercedes-Benz', country: 'ألمانيا', models: [
    { ar: 'C180', en: 'C180', body: 'SEDAN', base: 4600000 },
    { ar: 'E200', en: 'E200', body: 'SEDAN', base: 6200000 },
    { ar: 'GLC', en: 'GLC', body: 'SUV', base: 7200000 },
    { ar: 'A200', en: 'A200', body: 'HATCHBACK', base: 3800000 },
    { ar: 'فيتو', en: 'Vito', body: 'VAN', base: 4100000 },
  ]},
  { ar: 'بي إم دبليو', en: 'BMW', country: 'ألمانيا', models: [
    { ar: '318i', en: '318i', body: 'SEDAN', base: 4200000 },
    { ar: '520i', en: '520i', body: 'SEDAN', base: 5800000 },
    { ar: 'X3', en: 'X3', body: 'SUV', base: 6400000 },
    { ar: 'X1', en: 'X1', body: 'SUV', base: 4600000 },
    { ar: '420i', en: '420i', body: 'COUPE', base: 5400000 },
  ]},
  { ar: 'فولكس فاجن', en: 'Volkswagen', country: 'ألمانيا', models: [
    { ar: 'جولف', en: 'Golf', body: 'HATCHBACK', base: 2400000 },
    { ar: 'باسات', en: 'Passat', body: 'SEDAN', base: 3300000 },
    { ar: 'تيجوان', en: 'Tiguan', body: 'SUV', base: 3900000 },
    { ar: 'بولو', en: 'Polo', body: 'HATCHBACK', base: 1750000 },
  ]},
  { ar: 'سكودا', en: 'Skoda', country: 'التشيك', models: [
    { ar: 'أوكتافيا', en: 'Octavia', body: 'SEDAN', base: 2600000 },
    { ar: 'سوبيرب', en: 'Superb', body: 'SEDAN', base: 3500000 },
    { ar: 'كاروك', en: 'Karoq', body: 'SUV', base: 3100000 },
    { ar: 'فابيا', en: 'Fabia', body: 'HATCHBACK', base: 1650000 },
  ]},
  { ar: 'رينو', en: 'Renault', country: 'فرنسا', models: [
    { ar: 'لوجان', en: 'Logan', body: 'SEDAN', base: 780000 },
    { ar: 'سانديرو', en: 'Sandero', body: 'HATCHBACK', base: 850000 },
    { ar: 'داستر', en: 'Duster', body: 'SUV', base: 1500000 },
    { ar: 'ميجان', en: 'Megane', body: 'SEDAN', base: 1450000 },
    { ar: 'كابتشر', en: 'Captur', body: 'SUV', base: 1700000 },
  ]},
  { ar: 'بيجو', en: 'Peugeot', country: 'فرنسا', models: [
    { ar: '301', en: '301', body: 'SEDAN', base: 950000 },
    { ar: '2008', en: '2008', body: 'SUV', base: 2100000 },
    { ar: '3008', en: '3008', body: 'SUV', base: 2900000 },
    { ar: '508', en: '508', body: 'SEDAN', base: 3200000 },
  ]},
  { ar: 'فيات', en: 'Fiat', country: 'إيطاليا', models: [
    { ar: 'تيبو', en: 'Tipo', body: 'SEDAN', base: 1050000 },
    { ar: 'بونتو', en: 'Punto', body: 'HATCHBACK', base: 720000 },
    { ar: '٥٠٠', en: '500', body: 'HATCHBACK', base: 1350000 },
  ]},
  { ar: 'أوبل', en: 'Opel', country: 'ألمانيا', models: [
    { ar: 'أسترا', en: 'Astra', body: 'HATCHBACK', base: 1650000 },
    { ar: 'كورسا', en: 'Corsa', body: 'HATCHBACK', base: 1250000 },
    { ar: 'إنسيجنيا', en: 'Insignia', body: 'SEDAN', base: 2500000 },
  ]},
  { ar: 'ميتسوبيشي', en: 'Mitsubishi', country: 'اليابان', models: [
    { ar: 'لانسر', en: 'Lancer', body: 'SEDAN', base: 1150000 },
    { ar: 'إكليبس كروس', en: 'Eclipse Cross', body: 'SUV', base: 2500000 },
    { ar: 'باجيرو', en: 'Pajero', body: 'SUV', base: 4300000 },
    { ar: 'أتريج', en: 'Attrage', body: 'SEDAN', base: 850000 },
  ]},
  { ar: 'سوزوكي', en: 'Suzuki', country: 'اليابان', models: [
    { ar: 'سويفت', en: 'Swift', body: 'HATCHBACK', base: 1050000 },
    { ar: 'ديزاير', en: 'Dzire', body: 'SEDAN', base: 950000 },
    { ar: 'فيتارا', en: 'Vitara', body: 'SUV', base: 1900000 },
    { ar: 'إرتيجا', en: 'Ertiga', body: 'MICROBUS', base: 1250000 },
  ]},
  { ar: 'هوندا', en: 'Honda', country: 'اليابان', models: [
    { ar: 'سيفيك', en: 'Civic', body: 'SEDAN', base: 2450000 },
    { ar: 'أكورد', en: 'Accord', body: 'SEDAN', base: 3400000 },
    { ar: 'CR-V', en: 'CR-V', body: 'SUV', base: 3600000 },
    { ar: 'سيتي', en: 'City', body: 'SEDAN', base: 1350000 },
  ]},
  { ar: 'مازدا', en: 'Mazda', country: 'اليابان', models: [
    { ar: 'مازدا ٣', en: 'Mazda 3', body: 'SEDAN', base: 1950000 },
    { ar: 'CX-5', en: 'CX-5', body: 'SUV', base: 3200000 },
    { ar: 'مازدا ٦', en: 'Mazda 6', body: 'SEDAN', base: 2800000 },
  ]},
  { ar: 'شيري', en: 'Chery', country: 'الصين', models: [
    { ar: 'تيجو ٤', en: 'Tiggo 4', body: 'SUV', base: 1350000 },
    { ar: 'تيجو ٧', en: 'Tiggo 7', body: 'SUV', base: 1750000 },
    { ar: 'أريزو ٥', en: 'Arrizo 5', body: 'SEDAN', base: 950000 },
  ]},
  { ar: 'إم جي', en: 'MG', country: 'الصين', models: [
    { ar: 'MG5', en: 'MG5', body: 'SEDAN', base: 900000 },
    { ar: 'MG6', en: 'MG6', body: 'SEDAN', base: 1250000 },
    { ar: 'ZS', en: 'ZS', body: 'SUV', base: 1450000 },
    { ar: 'HS', en: 'HS', body: 'SUV', base: 1850000 },
  ]},
  { ar: 'جيلي', en: 'Geely', country: 'الصين', models: [
    { ar: 'إمجراند', en: 'Emgrand', body: 'SEDAN', base: 850000 },
    { ar: 'كولراي', en: 'Coolray', body: 'SUV', base: 1400000 },
    { ar: 'أزكارا', en: 'Azkarra', body: 'SUV', base: 1750000 },
  ]},
  { ar: 'بي واي دي', en: 'BYD', country: 'الصين', models: [
    { ar: 'F3', en: 'F3', body: 'SEDAN', base: 700000 },
    { ar: 'دولفين', en: 'Dolphin', body: 'HATCHBACK', base: 1250000 },
    { ar: 'أتّو ٣', en: 'Atto 3', body: 'SUV', base: 1950000 },
  ]},
  { ar: 'ستروين', en: 'Citroen', country: 'فرنسا', models: [
    { ar: 'C4', en: 'C4', body: 'HATCHBACK', base: 1850000 },
    { ar: 'C3', en: 'C3', body: 'HATCHBACK', base: 1150000 },
    { ar: 'C-Elysee', en: 'C-Elysee', body: 'SEDAN', base: 950000 },
  ]},
];

export const COLORS: { ar: string; en: string; hex: string }[] = [
  { ar: 'أبيض', en: 'White', hex: 'F2F4F5' },
  { ar: 'أسود', en: 'Black', hex: '111315' },
  { ar: 'فضي', en: 'Silver', hex: 'C6CBD1' },
  { ar: 'رمادي', en: 'Grey', hex: '6B7076' },
  { ar: 'بيج', en: 'Beige', hex: 'D9C9A8' },
  { ar: 'أحمر', en: 'Red', hex: 'B3202A' },
  { ar: 'أزرق', en: 'Blue', hex: '1D3F8F' },
  { ar: 'كحلي', en: 'Navy', hex: '16233A' },
  { ar: 'أخضر', en: 'Green', hex: '1F5B43' },
  { ar: 'بني', en: 'Brown', hex: '5B4436' },
  { ar: 'ذهبي', en: 'Gold', hex: 'B08D57' },
  { ar: 'برتقالي', en: 'Orange', hex: 'C46A21' },
];

export const FIRST_NAMES = ['أحمد', 'محمود', 'محمد', 'مصطفى', 'إبراهيم', 'كريم', 'عمرو', 'حسام', 'طارق', 'شريف', 'وليد', 'هشام', 'ياسر', 'سامح', 'علاء', 'منى', 'هبة', 'سارة', 'نورهان', 'دعاء', 'إيمان', 'رحاب'];
export const LAST_NAMES = ['السيد', 'عبد الله', 'حسن', 'الشربيني', 'الزناتي', 'فؤاد', 'عبد الرحمن', 'الجندي', 'مرسي', 'سليم', 'الشافعي', 'عوض', 'البدري', 'قنديل', 'الحلواني'];
export const CITIES = ['الزقازيق', 'منيا القمح', 'بلبيس', 'العاشر من رمضان', 'أبو حماد', 'فاقوس', 'ديرب نجم', 'كفر صقر', 'ههيا', 'القرين'];

export const IMAGE_QUERIES: Record<BodyKey, string[]> = {
  SEDAN: ['sedan car', 'car exterior side view', 'black car', 'white car'],
  SUV: ['suv car', 'car front view', 'car'],
  HATCHBACK: ['hatchback car', 'car', 'car wheel'],
  PICKUP: ['pickup truck car', 'car'],
  COUPE: ['sports car', 'luxury car'],
  VAN: ['van car', 'car'],
  MICROBUS: ['van car', 'car'],
  WAGON: ['car', 'car exterior side view'],
  CONVERTIBLE: ['sports car', 'luxury car'],
};
