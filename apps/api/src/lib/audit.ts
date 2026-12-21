import { prisma } from '../db';
import type { Request } from 'express';

export async function audit(req: Request, action: string, entity: string, entityId?: string, meta?: Record<string, unknown>) {
  try {
    await prisma.auditLog.create({
      data: {
        ownerId: req.owner?.id ?? null,
        action,
        entity,
        entityId: entityId ?? null,
        meta: (meta ?? {}) as object,
        ip: req.ip ?? null,
      },
    });
  } catch {
    // auditing must never break a business operation
  }
}
