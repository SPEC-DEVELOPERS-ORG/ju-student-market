import { ApiError } from '../../shared/http.js'

const fail = (field: string, message: string): never => {
  throw new ApiError(400, 'VALIDATION_ERROR',
    'Please correct the highlighted fields.', { [field]: message })
}

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? v as Record<string, unknown>
    : fail('body', 'Provide a valid object.')

const str = (v: unknown, field: string, min: number, max: number) =>
  typeof v === 'string' && v.trim().length >= min && v.trim().length <= max
    ? v.trim()
    : fail(field, `Enter ${min}–${max} characters.`)

export function parseStudentRegistration(v: unknown) {
  const b = obj(v)
  const email = str(b.email, 'email', 5, 254).toLowerCase()

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    fail('email', 'Enter a valid email address.')

  return {
    name: str(b.name, 'name', 2, 120),
    email,
    password: str(b.password, 'password', 10, 128),
    universityId: str(b.universityId, 'universityId', 3, 40),
    campusId: str(b.campusId, 'campusId', 1, 64),
    collegeId: b.collegeId === undefined || b.collegeId === ''
      ? undefined : str(b.collegeId, 'collegeId', 1, 64),
    departmentId: str(b.departmentId, 'departmentId', 1, 64),
    academicYearId: str(b.academicYearId, 'academicYearId', 1, 64)
  }
}

export function parseBusinessRegistration(v: unknown) {
  const b = obj(v)
  const email = str(b.email, 'email', 5, 254).toLowerCase()

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    fail('email', 'Enter a valid email address.')

  return {
    name: str(b.name, 'name', 2, 120),
    email,
    password: str(b.password, 'password', 10, 128),
    businessName: str(b.businessName, 'businessName', 2, 160),
    category: str(b.category, 'category', 2, 80),
    description: b.description === undefined
      ? '' : str(b.description, 'description', 0, 1000),
    location: b.location === undefined
      ? '' : str(b.location, 'location', 0, 160)
  }
}

export function parseLogin(v: unknown) {
  const b = obj(v)

  return {
    email: str(b.email, 'email', 5, 254).toLowerCase(),
    password: str(b.password, 'password', 1, 128)
  }
}

export function parseProfileUpdate(v: unknown) {
  const b = obj(v)
  const out: Record<string, string> = {}

  for (const key of [
    'name',
    'campusId',
    'collegeId',
    'departmentId',
    'academicYearId'
  ] as const) {
    if (b[key] !== undefined) {
      out[key] = str(
        b[key],
        key,
        key === 'name' ? 2 : 1,
        key === 'name' ? 120 : 64
      )
    }
  }

  if (!Object.keys(out).length)
    fail('body', 'Provide at least one permitted field.')

  return out
}