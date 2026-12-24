import {
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual
} from 'node:crypto'

import { promisify } from 'node:util'
import {
  createSession,
  revokeSession
} from '../../shared/auth.js'

import { getDb } from '../../shared/db.js'
import { ApiError } from '../../shared/http.js'

const scrypt = promisify(scryptCb)

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const key = await scrypt(password, salt, 64) as Buffer

  return `scrypt$${salt}$${key.toString('hex')}`
}

async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, key] = stored.split('$')

  if (scheme !== 'scrypt' || !salt || !key)
    return false

  const actual = await scrypt(password, salt, 64) as Buffer
  const expected = Buffer.from(key, 'hex')

  return actual.length === expected.length &&
    timingSafeEqual(actual, expected)
}

const safeUser = (u: any) => ({
  id: u.id,
  role: u.role,
  verificationStatus:
    u.studentProfile?.verificationStatus ?? null
})

export async function registerStudent(input: any) {
  const db = getDb()

  const [
    email,
    id,
    campus,
    department,
    year,
    college
  ] = await Promise.all([
    db.user.findUnique({
      where: { email: input.email }
    }),
    db.studentProfile.findUnique({
      where: { universityId: input.universityId }
    }),
    db.campus.findFirst({
      where: { id: input.campusId, active: true }
    }),
    db.department.findFirst({
      where: {
        id: input.departmentId,
        campusId: input.campusId,
        active: true
      }
    }),
    db.academicYear.findFirst({
      where: { id: input.academicYearId, active: true }
    }),
    input.collegeId
      ? db.college.findFirst({
          where: {
            id: input.collegeId,
            campusId: input.campusId,
            active: true
          }
        })
      : Promise.resolve(null)
  ])

  if (email || id) {
    throw new ApiError(
      409,
      'DUPLICATE_ACCOUNT',
      'Email or university ID is already registered.'
    )
  }

  if (
    !campus ||
    !department ||
    !year ||
    (input.collegeId && !college)
  ) {
    throw new ApiError(
      400,
      'INVALID_ACADEMIC_INFO',
      'Select valid active academic information.'
    )
  }

  let user: any

  try {
    user = await db.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
        role: 'STUDENT',

        studentProfile: {
          create: {
            universityId: input.universityId,
            campusId: input.campusId,
            collegeId: input.collegeId,
            departmentId: input.departmentId,
            academicYearId: input.academicYearId
          }
        }
      },

      select: {
        id: true,
        role: true,
        studentProfile: {
          select: {
            verificationStatus: true
          }
        }
      }
    })
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      (error as { code: string }).code === 'P2002'
    ) {
      throw new ApiError(
        409,
        'DUPLICATE_ACCOUNT',
        'Email or university ID is already registered.'
      )
    }

    throw error
  }

  return safeUser(user)
}

export async function registerBusiness(input: any) {
  const db = getDb()

  if (
    await db.user.findUnique({
      where: { email: input.email }
    })
  ) {
    throw new ApiError(
      409,
      'DUPLICATE_ACCOUNT',
      'Email is already registered.'
    )
  }

  let user: any

  try {
    user = await db.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
        role: 'BUSINESS_ADVERTISER',

        businessMemberships: {
          create: {
            business: {
              create: {
                name: input.businessName,
                category: input.category,
                description: input.description || null,
                location: input.location || null
              }
            }
          }
        }
      },

      select: {
        id: true,
        role: true
      }
    })
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      (error as { code: string }).code === 'P2002'
    ) {
      throw new ApiError(
        409,
        'DUPLICATE_ACCOUNT',
        'Email is already registered.'
      )
    }

    throw error
  }

  return safeUser(user)
}

export async function login(input: {
  email: string
  password: string
}) {
  const user = await getDb().user.findUnique({
    where: { email: input.email },

    select: {
      id: true,
      role: true,
      status: true,
      passwordHash: true,

      studentProfile: {
        select: {
          verificationStatus: true
        }
      },

      businessMemberships: {
        select: {
          business: {
            select: {
              status: true
            }
          }
        }
      }
    }
  })

  if (
    !user ||
    !(await verifyPassword(input.password, user.passwordHash))
  ) {
    throw new ApiError(
      401,
      'INVALID_CREDENTIALS',
      'Email or password is incorrect.'
    )
  }

  if (
    user.status !== 'ACTIVE' ||
    user.studentProfile?.verificationStatus === 'SUSPENDED' ||
    user.businessMemberships.some(
      (membership: any) =>
        membership.business.status === 'SUSPENDED'
    )
  ) {
    throw new ApiError(
      403,
      'ACCOUNT_INELIGIBLE',
      'This account is suspended or unavailable.'
    )
  }

  const session = await createSession(
    user.id,
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  )

  return {
    ...session,
    user: safeUser(user)
  }
}

export async function logout(sessionId: string) {
  await revokeSession(sessionId)
}