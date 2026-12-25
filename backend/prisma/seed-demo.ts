import 'dotenv/config'
import { getDb } from '../src/shared/db.js'
import { Prisma } from '../src/generated/prisma/client.js'

if (process.env.NODE_ENV === 'production') {
  throw new Error('Demo reference data cannot be loaded in production.')
}

const db = getDb()

try {
  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    for (const [index, label] of ['A', 'B'].entries()) {
      const code = `DEMO-${label}`
      const campus = await tx.campus.upsert({
        where: { code },
        update: {},
        create: { code, name: `Demo Campus ${label}` },
      })

      const college = await tx.college.upsert({
        where: { campusId_name: { campusId: campus.id, name: 'Demo College' } },
        update: {},
        create: { campusId: campus.id, name: 'Demo College' },
      })

      await tx.department.upsert({
        where: { id: `00000000-0000-4000-8000-00000000000${index + 1}` },
        update: {},
        create: {
          id: `00000000-0000-4000-8000-00000000000${index + 1}`,
          campusId: campus.id,
          collegeId: college.id,
          name: 'Demo Department',
        },
      })
    }

    for (const [index, label] of ['Demo Year 1', 'Demo Year 2'].entries()) {
      await tx.academicYear.upsert({
        where: { label },
        update: {},
        create: { label, sortOrder: index + 1 },
      })
    }

    for (const name of ['Demo Electronics', 'Demo Books']) {
      await tx.category.upsert({
        where: { name },
        update: {},
        create: { name },
      })
    }
  })

  console.log('Synthetic reference data is ready.')
} finally {
  await db.$disconnect()
}
