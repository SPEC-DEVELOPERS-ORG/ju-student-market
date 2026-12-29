import { createHash, randomBytes } from 'node:crypto'
import type { RequestHandler, Response } from 'express'
import type { Role, VerificationStatus } from '../generated/prisma/enums.js'
import { getDb } from './db.js'
import { ApiError } from './http.js'

export interface AuthIdentity {
  userId: string
  role: Role
  verificationStatus: VerificationStatus | null
  sessionId: string
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export async function createSession(userId: string, expiresAt: Date) {
  if (expiresAt.getTime() <= Date.now() || Number.isNaN(expiresAt.getTime())) {
    throw new ApiError(400, 'INVALID_SESSION_EXPIRY', 'Invalid session expiry.')
  }

  const token = randomBytes(32).toString('base64url')
  await getDb().session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt },
  })

  return { token, expiresAt }
}

export async function revokeSession(sessionId: string) {
  await getDb().session.update({
    where: { id: sessionId },
    data: { revokedAt: new Date() },
  })
}

export const resolveSession: RequestHandler = async (req, res, next) => {
  const authorization = req.header('authorization')
  if (!authorization) {
    next()
    return
  }

  const match = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(authorization)
  if (!match) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue.')
  }

  const session = await getDb().session.findUnique({
    where: { tokenHash: hashToken(match[1]) },
    include: {
      user: {
        select: {
          status: true,
          role: true,
          studentProfile: { select: { verificationStatus: true } },
        },
      },
    },
  })

  if (!session || session.revokedAt || session.expiresAt <= new Date() || session.user.status !== 'ACTIVE') {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue.')
  }

  const identity: AuthIdentity = {
    userId: session.userId,
    role: session.user.role,
    verificationStatus: session.user.studentProfile?.verificationStatus ?? null,
    sessionId: session.id,
  }

  res.locals.auth = identity
  next()
}

export function getIdentity(res: Response): AuthIdentity {
  const identity = res.locals.auth as AuthIdentity | undefined
  if (!identity) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue.')
  }
  return identity
}

export const requireAuth: RequestHandler = (_req, res, next) => {
  getIdentity(res)
  next()
}

export function requireRole(role: Role): RequestHandler {
  return (_req, res, next) => {
    if (getIdentity(res).role !== role) {
      throw new ApiError(403, 'FORBIDDEN', 'Access is not permitted.')
    }
    next()
  }
}

export const requireVerifiedStudent: RequestHandler = (_req, res, next) => {
  const identity = getIdentity(res)
  if (identity.role !== 'STUDENT' || identity.verificationStatus !== 'VERIFIED') {
    throw new ApiError(403, 'STUDENT_VERIFICATION_REQUIRED', 'Verified student access is required.')
  }
  next()
}
