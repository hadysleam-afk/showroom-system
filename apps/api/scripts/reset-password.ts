/**
 * Reset the owner password from the server shell (no email provider needed).
 * Usage: npm run reset-password -- owner@showroom.local "NewStrongPass123"
 */
import { PrismaClient } from '@prisma/client';
import { hashPassword, passwordIssues } from '../src/lib/password';

const prisma = new PrismaClient();

async function main() {
  const [email, password] = process.argv.slice(2);
  if (!email || !password) {
    console.error('usage: reset-password <email> <new-password>');
    process.exit(2);
  }
  const issues = passwordIssues(password);
  if (issues.length) {
    console.error(issues.join(' · '));
    process.exit(2);
  }
  const owner = await prisma.owner.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!owner) {
    console.error('owner not found:', email);
    process.exit(1);
  }
  await prisma.$transaction([
    prisma.owner.update({ where: { id: owner.id }, data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null } }),
    prisma.session.deleteMany({ where: { ownerId: owner.id } }),
  ]);
  console.log('password updated for', email, '— all sessions revoked');
}

main().finally(() => prisma.$disconnect());
