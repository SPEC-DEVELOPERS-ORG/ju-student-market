import 'dotenv/config'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { test } from 'node:test'
import { app } from '../../app.js'
import { createSession } from '../../shared/auth.js'
import { getDb } from '../../shared/db.js'
import { recordAudit } from './service.js'

test('administration routes enforce access, separate revenue and audit setting changes', async () => {
  const connection = process.env.DATABASE_URL
  assert.ok(connection && new URL(connection).pathname.endsWith('_test'), 'Use an isolated PostgreSQL database ending in _test.')
  const db = getDb()
  const suffix = randomUUID()
  const ids = {
    admin: randomUUID(), buyer: randomUUID(), seller: randomUUID(), campus: randomUUID(),
    category: randomUUID(), product: randomUUID(), order: randomUUID(), payment: randomUUID(),
    promotionPackage: randomUUID(), promotion: randomUUID(), business: randomUUID(),
    adPackage: randomUUID(), ad: randomUUID(),
  }
  const recordedAt = new Date('2024-03-10T12:00:00.000Z')
  const range = 'from=2024-03-10&to=2024-03-10'
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const url = `http://127.0.0.1:${address.port}/api/v1`

  try {
    assert.equal(await db.platformSetting.count({ where: { key: 'supportNotice' } }), 0, 'Use a fresh test settings database.')
    await db.user.createMany({
      data: [
        { id: ids.admin, name: 'Fixture admin', email: `admin-${suffix}@example.test`, passwordHash: 'fixture-only', role: 'SUPER_ADMIN' },
        { id: ids.buyer, name: 'Fixture buyer', email: `buyer-${suffix}@example.test`, passwordHash: 'fixture-only', role: 'STUDENT' },
        { id: ids.seller, name: 'Fixture seller', email: `seller-${suffix}@example.test`, passwordHash: 'fixture-only', role: 'STUDENT' },
      ],
    })
    await db.campus.create({ data: { id: ids.campus, name: 'Fixture campus', code: `TEST-${suffix}` } })
    await db.category.create({ data: { id: ids.category, name: `Fixture category ${suffix}` } })
    await db.product.create({ data: {
      id: ids.product, sellerId: ids.seller, categoryId: ids.category, campusId: ids.campus,
      title: 'Fixture listing', description: 'Synthetic test listing', priceMinor: 120000n,
      condition: 'GOOD', status: 'SOLD', createdAt: recordedAt,
    } })
    await db.order.create({ data: {
      id: ids.order, buyerId: ids.buyer, sellerId: ids.seller, productId: ids.product,
      status: 'COMPLETED', amountMinor: 120000n, currency: 'ETB', createdAt: recordedAt,
    } })
    await db.payment.createMany({ data: [
      { id: ids.payment, orderId: ids.order, provider: 'fixture', idempotencyKey: `paid-${suffix}`, amountMinor: 120000n, currency: 'ETB', status: 'SUCCEEDED', createdAt: recordedAt },
      { orderId: ids.order, provider: 'fixture', idempotencyKey: `pending-${suffix}`, amountMinor: 120000n, currency: 'ETB', status: 'PENDING', createdAt: recordedAt },
    ] })
    await db.commission.create({ data: { orderId: ids.order, rateBasisPoints: 500, baseMinor: 120000n, amountMinor: 6000n, currency: 'ETB', createdAt: recordedAt } })
    await db.refund.create({ data: { paymentId: ids.payment, idempotencyKey: `refund-${suffix}`, amountMinor: 1000n, currency: 'ETB', reason: 'Fixture refund', status: 'SUCCEEDED', createdAt: recordedAt } })
    await db.promotionPackage.create({ data: { id: ids.promotionPackage, name: 'Fixture promotion', durationDays: 7, priceMinor: 2000n, placementRules: {} } })
    await db.studentPromotion.create({ data: { id: ids.promotion, productId: ids.product, packageId: ids.promotionPackage, status: 'ACTIVE', createdAt: recordedAt } })
    await db.promotionPayment.create({ data: { promotionId: ids.promotion, provider: 'fixture', idempotencyKey: `promotion-${suffix}`, amountMinor: 2000n, currency: 'ETB', status: 'SUCCEEDED', createdAt: recordedAt } })
    await db.business.create({ data: { id: ids.business, name: 'Fixture business', category: 'Fixture', status: 'VERIFIED' } })
    await db.advertisementPackage.create({ data: { id: ids.adPackage, name: 'Fixture advertising', durationDays: 7, priceMinor: 4000n, placementRules: {} } })
    await db.advertisement.create({ data: { id: ids.ad, businessId: ids.business, packageId: ids.adPackage, title: 'Fixture ad', content: 'Synthetic', status: 'ACTIVE', createdAt: recordedAt } })
    await db.advertisementPayment.create({ data: { advertisementId: ids.ad, provider: 'fixture', idempotencyKey: `ad-${suffix}`, amountMinor: 4000n, currency: 'ETB', status: 'SUCCEEDED', createdAt: recordedAt } })

    const expiry = new Date(Date.now() + 60_000)
    const admin = await createSession(ids.admin, expiry)
    const student = await createSession(ids.buyer, expiry)
    const headers = { Authorization: `Bearer ${admin.token}` }

    for (const path of ['/admin/dashboard', '/admin/reports', '/admin/audit-logs', '/admin/settings']) {
      assert.equal((await fetch(url + path)).status, 401)
      assert.equal((await fetch(url + path, { headers: { Authorization: `Bearer ${student.token}` } })).status, 403)
    }
    assert.equal((await fetch(url + '/admin/settings', { method: 'PATCH', headers: { Authorization: `Bearer ${student.token}`, 'Content-Type': 'application/json' }, body: '{"supportNotice":"denied"}' })).status, 403)

    const report = await fetch(`${url}/admin/reports?${range}`, { headers })
    assert.equal(report.status, 200)
    const reportBody = await report.json()
    assert.deepEqual(reportBody.data.revenue, [{
      currency: 'ETB', commissionMinor: '6000', promotionMinor: '2000',
      advertisementMinor: '4000', platformRevenueMinor: '12000', grossSalesMinor: '120000', refundsMinor: '1000',
    }])
    assert.deepEqual(reportBody.data.orders, [{ status: 'COMPLETED', count: 1 }])
    const dashboard = await fetch(`${url}/admin/dashboard?${range}`, { headers })
    assert.equal(dashboard.status, 200)
    assert.deepEqual((await dashboard.json()).data.revenue, reportBody.data.revenue)
    assert.equal((await fetch(url + '/admin/reports?from=2024-02-30', { headers })).status, 400)

    await recordAudit({ actorId: ids.admin, action: 'FIXTURE_ACTION', targetType: 'fixture', targetId: suffix, metadata: { private: 'fixture-private-field' } })
    const audit = await fetch(`${url}/admin/audit-logs?q=${suffix}&limit=1`, { headers })
    assert.equal(audit.status, 200)
    const auditBody = await audit.json()
    assert.equal(auditBody.data.total, 1)
    assert.equal(auditBody.data.items[0].actor.name, 'Fixture admin')
    assert.equal('metadata' in auditBody.data.items[0], false)
    assert.equal('email' in auditBody.data.items[0].actor, false)
    assert.equal((await fetch(url + '/admin/audit-logs?limit=101', { headers })).status, 400)

    const patch = (body: unknown) => fetch(url + '/admin/settings', {
      method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
    assert.equal((await patch({ unknownSetting: 'denied' })).status, 400)
    assert.equal((await patch({ platformName: ' ' })).status, 400)
    const update = await patch({ supportNotice: 'Synthetic support notice' })
    assert.equal(update.status, 200)
    assert.equal((await update.json()).data.values.supportNotice, 'Synthetic support notice')
    assert.equal((await (await fetch(url + '/admin/settings', { headers })).json()).data.values.supportNotice, 'Synthetic support notice')
    assert.equal((await patch({ supportNotice: 'Synthetic support notice' })).status, 200)
    assert.equal(await db.auditLog.count({ where: { actorId: ids.admin, action: 'PLATFORM_SETTING_UPDATED' } }), 1)
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
    try {
      await db.$transaction([
        db.auditLog.deleteMany({ where: { actorId: ids.admin } }),
        db.platformSetting.deleteMany({ where: { key: 'supportNotice', updatedById: ids.admin } }),
        db.session.deleteMany({ where: { userId: { in: [ids.admin, ids.buyer, ids.seller] } } }),
        db.refund.deleteMany({ where: { paymentId: ids.payment } }),
        db.payment.deleteMany({ where: { orderId: ids.order } }),
        db.commission.deleteMany({ where: { orderId: ids.order } }),
        db.advertisementPayment.deleteMany({ where: { advertisementId: ids.ad } }),
        db.advertisement.deleteMany({ where: { id: ids.ad } }),
        db.advertisementPackage.deleteMany({ where: { id: ids.adPackage } }),
        db.business.deleteMany({ where: { id: ids.business } }),
        db.promotionPayment.deleteMany({ where: { promotionId: ids.promotion } }),
        db.studentPromotion.deleteMany({ where: { id: ids.promotion } }),
        db.promotionPackage.deleteMany({ where: { id: ids.promotionPackage } }),
        db.order.deleteMany({ where: { id: ids.order } }),
        db.product.deleteMany({ where: { id: ids.product } }),
        db.category.deleteMany({ where: { id: ids.category } }),
        db.campus.deleteMany({ where: { id: ids.campus } }),
        db.user.deleteMany({ where: { id: { in: [ids.admin, ids.buyer, ids.seller] } } }),
      ])
    } finally {
      await db.$disconnect()
    }
  }
})
