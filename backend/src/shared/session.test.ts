import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { test } from 'node:test'
import { app } from '../app.js'
import { createSession, revokeSession } from './auth.js'
import { getDb } from './db.js'

test('session access through the admin settings API', async (t) => {
  const connection = process.env.DATABASE_URL
  assert.ok(connection && new URL(connection).pathname.endsWith('_test'), 'Use an isolated PostgreSQL database ending in _test.')
  const db = getDb()
  const userId = randomUUID()
  const server = app.listen(0, '127.0.0.1')
  t.after(async () => {
    server.close()
    try {
      await db.$transaction([
        db.session.deleteMany({ where: { userId } }),
        db.user.deleteMany({ where: { id: userId } }),
      ])
    } finally {
      await db.$disconnect()
    }
  })

  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const url = `http://127.0.0.1:${address.port}/api/v1/admin/settings`
  await db.user.create({
    data: {
      id: userId, name: 'Session fixture', email: `session-${userId}@example.test`,
      passwordHash: 'fixture-only', role: 'SUPER_ADMIN',
    },
  })

  async function checkAccess(authorization: string, expectedStatus: 200 | 401 | 403) {
    const response = await fetch(url, { headers: { Authorization: authorization } })
    assert.equal(response.status, expectedStatus)
    const body = await response.json()
    if (expectedStatus === 401) {
      assert.deepEqual(body, { error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } })
    } else if (expectedStatus === 403) {
      assert.equal(body.error.code, 'FORBIDDEN')
    } else {
      assert.ok(body.data)
    }
  }

  async function issueBearer() {
    const session = await createSession(userId, new Date(Date.now() + 300_000))
    return `Bearer ${session.token}`
  }

  await t.test('malformed and unknown credentials receive the same error', async () => {
    await checkAccess('Bearer invalid', 401)
    await checkAccess('Bearer ' + 'a'.repeat(43), 401)
  })

  await t.test('ending one session preserves access from another device', async () => {
    const first = await issueBearer()
    const session = await db.session.findFirstOrThrow({ where: { userId }, select: { id: true } })
    const second = await issueBearer()
    await checkAccess(first, 200)
    await revokeSession(session.id)
    await checkAccess(first, 401)
    await checkAccess(second, 200)
  })

  await t.test('a previously valid session loses access at expiry', async () => {
    const authorization = await issueBearer()
    await checkAccess(authorization, 200)
    await db.session.updateMany({ where: { userId }, data: { expiresAt: new Date(0) } })
    await checkAccess(authorization, 401)
  })

  await t.test('the next request reflects role changes and account suspension', async () => {
    const authorization = await issueBearer()
    await checkAccess(authorization, 200)
    await db.user.update({ where: { id: userId }, data: { role: 'STUDENT' } })
    await checkAccess(authorization, 403)
    await db.user.update({ where: { id: userId }, data: { role: 'SUPER_ADMIN', status: 'SUSPENDED' } })
    await checkAccess(authorization, 401)
  })
})
