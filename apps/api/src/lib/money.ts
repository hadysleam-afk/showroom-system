import { Prisma } from '@prisma/client';

export type Money = Prisma.Decimal;

export const dec = (value: Prisma.Decimal | string | number | null | undefined): Money => {
  if (value === null || value === undefined || value === '') return new Prisma.Decimal(0);
  return new Prisma.Decimal(value as Prisma.Decimal.Value);
};

export const add = (...values: Array<Prisma.Decimal | string | number | null | undefined>): Money =>
  values.reduce<Money>((acc, v) => acc.plus(dec(v)), new Prisma.Decimal(0));

export const sub = (a: Prisma.Decimal | string | number, b: Prisma.Decimal | string | number): Money => dec(a).minus(dec(b));

export const mul = (a: Prisma.Decimal | string | number, b: Prisma.Decimal | string | number): Money => dec(a).times(dec(b));

export const money = (value: Money | Prisma.Decimal | string | number | null | undefined): number =>
  Number(dec(value as never).toFixed(2));

export const round2 = (value: Money): Money => dec(value).toDecimalPlaces(2);
