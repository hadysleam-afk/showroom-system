import { PrismaClient, Prisma } from '@prisma/client';
import fs from 'node:fs';
import path from 'node:path';
import { BRANDS, CITIES, COLORS, FIRST_NAMES, IMAGE_QUERIES, LAST_NAMES, type BodyKey } from './data';
import { hashPassword } from '../src/lib/password';

const prisma = new PrismaClient();
const VEHICLE_COUNT = Number(process.env.SEED_VEHICLES || 1060);

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261221);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number) => min + rand() * (max - min);
const intBetween = (min: number, max: number) => Math.floor(between(min, max + 1));
const chance = (p: number) => rand() < p;
const round = (n: number, step = 1000) => Math.round(n / step) * step;

type ImageRow = { raw: string; query: string; alt: string; author: string };
const imagePool: ImageRow[] = JSON.parse(fs.readFileSync(path.join(__dirname, 'unsplash-images.json'), 'utf8'));
const byQuery = new Map<string, ImageRow[]>();
for (const img of imagePool) {
  if (!byQuery.has(img.query)) byQuery.set(img.query, []);
  byQuery.get(img.query)!.push(img);
}

function imagesFor(body: BodyKey, count: number) {
  const queries = IMAGE_QUERIES[body] ?? ['car'];
  const chosen: ImageRow[] = [];
  const seen = new Set<string>();
  for (const q of queries) {
    const pool = byQuery.get(q) || [];
    if (!pool.length) continue;
    for (let attempt = 0; attempt < 12 && chosen.length < count; attempt++) {
      const candidate = pool[Math.floor(rand() * pool.length)];
      if (seen.has(candidate.raw)) continue;
      seen.add(candidate.raw);
      chosen.push(candidate);
    }
    if (chosen.length >= count) break;
  }
  if (!chosen.length) {
    const fallback = imagePool[Math.floor(rand() * imagePool.length)];
    chosen.push(fallback);
  }
  return chosen.slice(0, count).map((img, index) => ({
    url: `${img.raw}?w=1200&q=75&auto=format&fit=crop`,
    alt: `${img.alt}`.slice(0, 150),
    position: index,
    isMain: index === 0,
  }));
}

const TRIMS = ['فل أوبشن', 'هاي لاين', 'ستاندرد', 'لاين', 'هايبرد', 'توربو', 'كومفورت'];
const dep = (year: number) => Math.max(0.42, Math.pow(0.925, 2026 - year));

function conditionFor(age: number, mileage: number) {
  const score = age * 0.9 + mileage / 20000;
  if (score < 2) return 'EXCELLENT';
  if (score < 4) return 'VERY_GOOD';
  if (score < 7) return 'GOOD';
  if (score < 10) return 'FAIR';
  return 'NEEDS_WORK';
}

const expenseDescriptions: Record<string, string[]> = {
  TRANSPORT: ['نقل السيارة للمعرض', 'مصاريف نقل ورفع'],
  MAINTENANCE: ['تغيير زيت وفلاتر', 'صيانة فرامل', 'إصلاح تكييف', 'تغيير بطارية'],
  PREPARATION: ['تنظيف وتلميع كامل', 'تجهيز السيارة للعرض', 'تلميع داخلي وخارجي'],
  INSPECTION: ['فحص شامل بالكمبيوتر', 'فحص ميكانيكا'],
  DOCUMENTATION: ['تجديد رخصة', 'نقل ملكية', 'أوراق وتراخيص'],
  OTHER: ['مصاريف متنوعة'],
};

async function main() {
  console.log('[seed] clearing existing data');
  await prisma.$transaction([
    prisma.financialTransaction.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.sale.deleteMany(),
    prisma.purchase.deleteMany(),
    prisma.vehicleExpense.deleteMany(),
    prisma.generalExpense.deleteMany(),
    prisma.vehicleStatusHistory.deleteMany(),
    prisma.vehicleImage.deleteMany(),
    prisma.contactInquiry.deleteMany(),
    prisma.vehicle.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.seller.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.session.deleteMany(),
    prisma.passwordResetToken.deleteMany(),
  ]);

  console.log('[seed] settings + owner');
  await prisma.dealershipSettings.upsert({
    where: { id: 'main' },
    update: {},
    create: {
      id: 'main',
      name: 'معرض هادي سليم',
      tagline: 'سيارات مفحوصة، أسعار واضحة، وتعامل يليق بيك',
      about:
        'معرض هادي سليم متخصص في بيع وشراء السيارات المستعملة والجديدة. بنختار كل عربية بعناية، بنفحصها فحص فني كامل، وبنكتب حالة كل جزء منها بصراحة قبل ما تعرض للبيع. هدفنا إن العميل يشتري وهو مطمن، ويعرف بالظبط إيه اللي بياخده.',
      phone: '01000000000',
      whatsapp: '201000000000',
      address: 'طريق الزقازيق — منيا القمح، الشرقية',
      workingHours: 'السبت – الخميس: ١٠ ص إلى ٨ م · الجمعة: ٢ م إلى ٨ م',
      mapsUrl: 'https://maps.google.com/?q=Minya+El+Qamh+Sharqia+Egypt',
      facebook: 'https://facebook.com',
      instagram: 'https://instagram.com',
      tiktok: '',
      youtube: '',
      demoMode: true,
    },
  });

  const ownerEmail = process.env.OWNER_EMAIL || 'owner@showroom.local';
  const ownerPassword = process.env.OWNER_PASSWORD;
  if (!ownerPassword) {
    throw new Error('OWNER_PASSWORD is required to seed the owner account — there is no default.');
  }
  const passwordHash = await hashPassword(ownerPassword);
  await prisma.owner.upsert({
    where: { email: ownerEmail },
    update: { passwordHash, name: process.env.OWNER_NAME || 'هادي سليم' },
    create: { email: ownerEmail, name: process.env.OWNER_NAME || 'هادي سليم', passwordHash },
  });
  console.log(`[seed] owner: ${ownerEmail}`);

  const now = new Date();
  const vehicles: Prisma.VehicleCreateManyInput[] = [];
  const images: Prisma.VehicleImageCreateManyInput[] = [];
  const purchases: Prisma.PurchaseCreateManyInput[] = [];
  const sales: Prisma.SaleCreateManyInput[] = [];
  const expenses: Prisma.VehicleExpenseCreateManyInput[] = [];
  const transactions: Prisma.FinancialTransactionCreateManyInput[] = [];
  const histories: Prisma.VehicleStatusHistoryCreateManyInput[] = [];
  const customers: Prisma.CustomerCreateManyInput[] = [];
  const sellers: Prisma.SellerCreateManyInput[] = [];
  const payments: Prisma.PaymentCreateManyInput[] = [];
  const inquiries: Prisma.ContactInquiryCreateManyInput[] = [];

  const usedPhones = new Set<string>();
  const customerIds: string[] = [];

  console.log('[seed] generating vehicles');
  for (let i = 0; i < VEHICLE_COUNT; i++) {
    const brand = chance(0.25) ? BRANDS[0] : chance(0.4) ? BRANDS[intBetween(0, 4)] : pick(BRANDS);
    const model = pick(brand.models);
    const year = chance(0.45) ? intBetween(2019, 2026) : intBetween(2012, 2020);
    const age = 2026 - year;
    const mileage = Math.max(0, Math.round((age * between(9000, 17000) + between(0, 9000)) / 500) * 500);
    const color = pick(COLORS);
    const condition = conditionFor(age, mileage);
    const conditionFactor = { EXCELLENT: 1.03, VERY_GOOD: 1.0, GOOD: 0.95, FAIR: 0.88, NEEDS_WORK: 0.8 }[condition];
    const price = round(model.base * dep(year) * conditionFactor * between(0.97, 1.05), 5000);
    const purchasePrice = round(price * between(0.8, 0.92), 5000);
    const createdAt = new Date(now.getTime() - intBetween(1, 330) * 24 * 3600 * 1000);
    const purchaseDate = new Date(createdAt.getTime() - intBetween(2, 20) * 24 * 3600 * 1000);
    const ref = `CAR-${1001 + i}`;
    const slug = `${brand.en}-${model.en}-${year}-${ref}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + `-${ref.toLowerCase()}`;
    const id = `veh_${String(i + 1).padStart(5, '0')}`;

    const statusRoll = rand();
    const status = statusRoll < 0.58 ? 'AVAILABLE' : statusRoll < 0.62 ? 'RESERVED' : statusRoll < 0.97 ? 'SOLD' : 'UNAVAILABLE';
    const isFeatured = status === 'AVAILABLE' && chance(0.05);

    vehicles.push({
      id,
      ref,
      slug,
      brand: brand.ar,
      brandEn: brand.en,
      model: model.ar,
      modelEn: model.en,
      trim: chance(0.75) ? pick(TRIMS) : null,
      year,
      countryOfOrigin: brand.country,
      exteriorColor: color.ar,
      exteriorColorEn: color.en,
      colorCode: `#${color.hex}`,
      bodyType: model.body,
      mileage,
      transmission: chance(0.68) ? 'AUTOMATIC' : chance(0.6) ? 'MANUAL' : 'CVT',
      fuelType: chance(0.8) ? 'PETROL' : chance(0.4) ? 'HYBRID' : chance(0.5) ? 'DIESEL' : chance(0.5) ? 'NATURAL_GAS' : 'ELECTRIC',
      previousOwners: age <= 2 ? 1 : intBetween(1, 3),
      engineNotes: chance(0.5) ? `موتور ${intBetween(1200, 3000)} سي سي — حالة جيدة، لا يوجد تدخين` : null,
      gearboxNotes: chance(0.35) ? 'فتيس يعمل بسلاسة، لا توجد نتشة' : null,
      condition,
      paintCondition: chance(0.66) ? 'ORIGINAL' : chance(0.75) ? 'PARTIAL_REPAINT' : 'FULL_REPAINT',
      repaintedParts: chance(0.25) ? pick(['الرفرف الأمامي', 'الباب الخلفي', 'الكبوت', 'الرفرف الخلفي']) : null,
      replacedParts: chance(0.18) ? pick(['الفانوس الأمامي', 'المرايا اليمين', 'الإكصدام الأمامي']) : null,
      accidentHistory: chance(0.12) ? pick(['حادث خفيف في الخلف وتم إصلاحه', 'خبطة في الباب وتم السمكرة']) : null,
      maintenanceNotes: chance(0.6) ? pick(['صيانة دورية منتظمة', 'صيانة كاملة قبل العرض', 'تغيير زيت وفلاتر حديث']) : null,
      inspectionNotes: chance(0.5) ? pick(['فحص كمبيوتر سليم بدون أخطاء', 'السيارة مفحوصة بالكامل في المعرض']) : null,
      purchasePrice: new Prisma.Decimal(purchasePrice),
      purchaseDate,
      sellingPrice: new Prisma.Decimal(price),
      status: status as never,
      acquisitionSource: pick(['شراء من المالك', 'مزاد', 'تبادل', 'شراء من معرض']),
      internalNotes: chance(0.3) ? pick(['مرشحة للبيع السريع', 'تحتاج تلميع قبل التسليم', 'سعر الشراء جيد']) : null,
      isFeatured,
      isPublic: status !== 'UNAVAILABLE',
      createdAt,
      updatedAt: createdAt,
    });

    const vehicleImages = imagesFor(model.body, intBetween(3, 5));
    for (const img of vehicleImages) {
      images.push({ id: `img_${images.length + 1}`, vehicleId: id, url: img.url, alt: img.alt, position: img.position, isMain: img.isMain });
    }

    histories.push({ id: `hist_${i + 1}`, vehicleId: id, toStatus: 'AVAILABLE', reason: 'شراء السيارة وإضافتها للمخزون', changedBy: 'هادي سليم', createdAt: purchaseDate });

    const sellerId = `sel_${i + 1}`;
    const sellerName = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    const sellerPhone = `01${intBetween(0, 2)}${intBetween(10000000, 99999999)}`;
    sellers.push({ id: sellerId, name: sellerName, phone: sellerPhone });

    const purchaseNumber = `PUR-${purchaseDate.getFullYear()}-${String(i + 1).padStart(4, '0')}`;
    const purchasePaid = chance(0.85) ? purchasePrice : round(purchasePrice * between(0.5, 0.9), 5000);
    purchases.push({
      id: `pur_${String(i + 1).padStart(5, '0')}`,
      number: purchaseNumber,
      vehicleId: id,
      sellerId,
      sellerName,
      sellerPhone,
      date: purchaseDate,
      price: new Prisma.Decimal(purchasePrice),
      paymentMethod: chance(0.7) ? 'CASH' : chance(0.6) ? 'BANK_TRANSFER' : 'CHEQUE',
      amountPaid: new Prisma.Decimal(purchasePaid),
      remainingAmount: new Prisma.Decimal(purchasePrice - purchasePaid),
      extraExpenses: new Prisma.Decimal(0),
      documents: chance(0.7) ? 'توكيل بيع + رخصة سارية' : null,
      createdAt: purchaseDate,
    });
    transactions.push({
      id: `trx_p_${i + 1}`,
      ref: `TRX-${purchaseNumber}-P`,
      type: 'PURCHASE',
      direction: 'OUT',
      amount: new Prisma.Decimal(purchasePaid),
      date: purchaseDate,
      method: 'CASH',
      description: `دفعة شراء ${brand.ar} ${model.ar} ${year}`,
      party: sellerName,
      vehicleId: id,
      purchaseId: `pur_${String(i + 1).padStart(5, '0')}`,
      createdAt: purchaseDate,
    });

    // vehicle expenses
    const expenseCount = intBetween(0, 3);
    for (let e = 0; e < expenseCount; e++) {
      const category = pick(['TRANSPORT', 'MAINTENANCE', 'PREPARATION', 'INSPECTION', 'DOCUMENTATION', 'OTHER'] as const);
      const amount = round(between(1500, 38000), 500);
      const date = new Date(purchaseDate.getTime() + intBetween(1, 12) * 24 * 3600 * 1000);
      const expId = `vexp_${expenses.length + 1}`;
      expenses.push({
        id: expId,
        vehicleId: id,
        category,
        amount: new Prisma.Decimal(amount),
        date,
        description: pick(expenseDescriptions[category]),
        createdAt: date,
      });
      transactions.push({
        id: `trx_e_${expenses.length}`,
        ref: `TRX-EXP-${expId}`,
        type: 'VEHICLE_EXPENSE',
        direction: 'OUT',
        amount: new Prisma.Decimal(amount),
        date,
        method: 'CASH',
        description: pick(expenseDescriptions[category]),
        vehicleId: id,
        createdAt: date,
      });
    }

    if (status === 'SOLD') {
      const saleDate = new Date(Math.min(now.getTime() - 24 * 3600 * 1000, createdAt.getTime() + intBetween(3, 90) * 24 * 3600 * 1000));
      const salePrice = round(price * between(0.95, 1.04), 5000);
      const paid = chance(0.7) ? salePrice : round(salePrice * between(0.45, 0.9), 5000);
      const customerName = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
      let phone = `01${intBetween(0, 2)}${intBetween(10000000, 99999999)}`;
      while (usedPhones.has(phone)) phone = `01${intBetween(0, 2)}${intBetween(10000000, 99999999)}`;
      usedPhones.add(phone);
      const customerId = `cus_${customerIds.length + 1}`;
      customerIds.push(customerId);
      customers.push({
        id: customerId,
        name: customerName,
        phone,
        email: chance(0.35) ? `customer${customerIds.length}@example.com` : null,
        address: `${pick(CITIES)} — الشرقية`,
        createdAt: saleDate,
        updatedAt: saleDate,
      });
      const saleId = `sale_${String(i + 1).padStart(5, '0')}`;
      const saleNumber = `SLS-${saleDate.getFullYear()}-${String(i + 1).padStart(4, '0')}`;
      sales.push({
        id: saleId,
        number: saleNumber,
        vehicleId: id,
        customerId,
        date: saleDate,
        price: new Prisma.Decimal(salePrice),
        paymentMethod: chance(0.65) ? 'CASH' : chance(0.7) ? 'BANK_TRANSFER' : 'INSTALLMENTS',
        amountReceived: new Prisma.Decimal(paid),
        remainingAmount: new Prisma.Decimal(salePrice - paid),
        notes: chance(0.25) ? 'تم التسليم بعد الفحص النهائي' : null,
        createdAt: saleDate,
      });
      transactions.push({
        id: `trx_s_${i + 1}`,
        ref: `TRX-${saleNumber}-S`,
        type: 'SALE',
        direction: 'IN',
        amount: new Prisma.Decimal(paid),
        date: saleDate,
        method: 'CASH',
        description: `بيع ${brand.ar} ${model.ar} ${year}`,
        party: customerName,
        vehicleId: id,
        saleId,
        createdAt: saleDate,
      });
      histories.push({ id: `hist_s_${i + 1}`, vehicleId: id, fromStatus: 'AVAILABLE', toStatus: 'SOLD', reason: `بيع بعقد ${saleNumber}`, changedBy: 'هادي سليم', createdAt: saleDate });
      if (salePrice - paid > 0 && chance(0.35)) {
        const partial = round((salePrice - paid) * 0.5, 1000);
        payments.push({
          id: `pay_${payments.length + 1}`,
          saleId,
          amount: new Prisma.Decimal(partial),
          date: new Date(saleDate.getTime() + intBetween(5, 40) * 24 * 3600 * 1000),
          method: 'CASH',
          notes: 'دفعة من المتبقي',
        });
      }
    }

    if (status === 'RESERVED') {
      histories.push({ id: `hist_r_${i + 1}`, vehicleId: id, fromStatus: 'AVAILABLE', toStatus: 'RESERVED', reason: 'حجز مؤقت لعميل', changedBy: 'هادي سليم', createdAt: new Date(createdAt.getTime() + 5 * 24 * 3600 * 1000) });
    }
  }

  // general expenses over the last 12 months
  const generalExpenses: Prisma.GeneralExpenseCreateManyInput[] = [];
  for (let m = 0; m < 12; m++) {
    const base = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const items = [
      { category: 'OTHER' as const, description: 'إيجار المعرض', amount: 25000 },
      { category: 'OTHER' as const, description: 'كهرباء ومياه', amount: intBetween(1800, 4200) },
      { category: 'OTHER' as const, description: 'رواتب وأجور', amount: intBetween(12000, 18000) },
      { category: 'OTHER' as const, description: 'دعاية وإعلان', amount: intBetween(1500, 6000) },
    ];
    for (const item of items) {
      const id = `gexp_${generalExpenses.length + 1}`;
      const date = new Date(base.getFullYear(), base.getMonth(), intBetween(1, 27));
      generalExpenses.push({ id, category: item.category, amount: new Prisma.Decimal(item.amount), date, description: item.description });
      transactions.push({
        id: `trx_g_${generalExpenses.length}`,
        ref: `TRX-GEN-${id}`,
        type: 'GENERAL_EXPENSE',
        direction: 'OUT',
        amount: new Prisma.Decimal(item.amount),
        date,
        method: 'CASH',
        description: item.description,
        createdAt: date,
      });
    }
  }

  // website inquiries
  for (let i = 0; i < 160; i++) {
    const vehicle = vehicles[Math.floor(rand() * vehicles.length)];
    const createdAt = new Date(now.getTime() - intBetween(0, 60) * 24 * 3600 * 1000);
    inquiries.push({
      id: `inq_${i + 1}`,
      name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      phone: `01${intBetween(0, 2)}${intBetween(10000000, 99999999)}`,
      email: chance(0.3) ? `lead${i}@example.com` : null,
      message: pick([
        'هل العربية دي لسه متاحة؟ وممكن أعرف آخر سعر؟',
        'عايز أعرف حالة الموتور والفتيس بالتفصيل',
        'ينفع أشوف العربية يوم الجمعة؟',
        'هل السعر قابل للتفاوض؟ وهل في ضمان؟',
        'محتاج أعرف مصاريف النقل للقاهرة',
        'ممكن تبعتلي صور إضافية للصالون؟',
      ]),
      vehicleId: vehicle.id,
      status: chance(0.55) ? 'NEW' : chance(0.6) ? 'CONTACTED' : 'CLOSED',
      source: 'website',
      createdAt,
    });
  }

  const chunk = 500;
  const insert = async <T,>(label: string, fn: (batch: T[]) => Promise<unknown>, rows: T[]) => {
    for (let i = 0; i < rows.length; i += chunk) {
      await fn(rows.slice(i, i + chunk));
    }
    console.log(`[seed] ${label}: ${rows.length}`);
  };

  console.log('[seed] inserting');
  await insert('vehicles', (batch) => prisma.vehicle.createMany({ data: batch, skipDuplicates: true }), vehicles);
  await insert('images', (batch) => prisma.vehicleImage.createMany({ data: batch, skipDuplicates: true }), images);
  await insert('sellers', (batch) => prisma.seller.createMany({ data: batch, skipDuplicates: true }), sellers);
  await insert('customers', (batch) => prisma.customer.createMany({ data: batch, skipDuplicates: true }), customers);
  await insert('purchases', (batch) => prisma.purchase.createMany({ data: batch, skipDuplicates: true }), purchases);
  await insert('sales', (batch) => prisma.sale.createMany({ data: batch, skipDuplicates: true }), sales);
  await insert('expenses', (batch) => prisma.vehicleExpense.createMany({ data: batch, skipDuplicates: true }), expenses);
  await insert('general expenses', (batch) => prisma.generalExpense.createMany({ data: batch, skipDuplicates: true }), generalExpenses);
  await insert('payments', (batch) => prisma.payment.createMany({ data: batch, skipDuplicates: true }), payments);
  await insert('transactions', (batch) => prisma.financialTransaction.createMany({ data: batch, skipDuplicates: true }), transactions);
  await insert('history', (batch) => prisma.vehicleStatusHistory.createMany({ data: batch, skipDuplicates: true }), histories);
  await insert('inquiries', (batch) => prisma.contactInquiry.createMany({ data: batch, skipDuplicates: true }), inquiries);

  const counts = {
    vehicles: await prisma.vehicle.count(),
    available: await prisma.vehicle.count({ where: { status: 'AVAILABLE' } }),
    sold: await prisma.vehicle.count({ where: { status: 'SOLD' } }),
    images: await prisma.vehicleImage.count(),
    sales: await prisma.sale.count(),
    purchases: await prisma.purchase.count(),
  };
  console.log('[seed] done', counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
