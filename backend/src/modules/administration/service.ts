import type { Prisma } from '../../generated/prisma/client.js'
import { getDb } from '../../shared/db.js'

interface AuditEntry {
  actorId?: string
  action: string
  targetType: string
  targetId: string
  metadata?: Prisma.InputJsonValue
}

export function recordAudit(
  entry: AuditEntry,
  db: Pick<Prisma.TransactionClient, 'auditLog'> = getDb(),
) {
  return db.auditLog.create({ data: entry })
}
