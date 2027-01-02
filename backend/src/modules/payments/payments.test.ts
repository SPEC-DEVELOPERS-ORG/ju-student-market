import 'dotenv/config'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { test } from 'node:test'
import { app } from '../../app.js'
import { createSession } from '../../shared/auth.js'
import { getDb } from '../../shared/db.js'
import type { TestPaymentProvider } from './provider.js'
import { getProvider, startAdvertisementPayment, startPromotionPayment } from './service.js'

test('payments enforce access, verify webhooks and never double count', async () => {
  const connection = process.env.DATABASE_URL
  assert.ok(connection && new URL(connection).pathname.endsWith('_test'), 'Use an isolated PostgreSQL database ending in _test.')
  const db = getDb()
  const run = randomUUID()
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const url = 'http://127.0.0.1:' + address.port + '/api/v1'

  try {
    const campus = await db.campus.create({ data: { name: 'Fixture campus', code: 'TEST-' + run } })
    const department = await db.department.create({ data: { name: 'Fixture department', campusId: campus.id } })
    const year = await db.academicYear.create({ data: { label: 'Year ' + run, sortOrder: 1 } })
    const category = await db.category.create({ data: { name: 'Fixture ' + run } })

    async function student(label: string) {
      const user = await db.user.create({
        data: {
          name: label, email: label + run + '@example.test', passwordHash: 'fixture-only', role: 'STUDENT',
          studentProfile: { create: {
            universityId: label + run, campusId: campus.id, departmentId: department.id,
            academicYearId: year.id, verificationStatus: 'VERIFIED',
          } },
        },
      })
      const { token } = await createSession(user.id, new Date(Date.now() + 3600000))
      return { id: user.id, token }
    }
    const buyer = await student('buyer')
    const seller = await student('seller')

    async function newOrder() {
      const product = await db.product.create({ data: {
        sellerId: seller.id, categoryId: category.id, campusId: campus.id, title: 'Fixture item',
        description: 'Synthetic', priceMinor: 5000n, condition: 'GOOD', status: 'RESERVED',
      } })
      return db.order.create({ data: {
        buyerId: buyer.id, sellerId: seller.id, productId: product.id, amountMinor: 5000n, status: 'AWAITING_PAYMENT',
      } })
    }

    async function call(method: string, path: string, token: string) {
      const res = await fetch(url + path, { method, headers: { authorization: 'Bearer ' + token } })
      return { status: res.status, body: await res.json() }
    }

    const provider = getProvider() as TestPaymentProvider

    async function hook(reference: string, status: string, eventId: string, amountMinor = 5000, signature?: string) {
      const body = JSON.stringify({ eventId: eventId + run, reference, amountMinor, currency: 'ETB', status })
      const res = await fetch(url + '/payments/webhook', {
        method: 'POST',
        headers: { 'x-test-signature': signature ?? provider.sign(Buffer.from(body)) },
        body,
      })
      return res.status
    }

    const order = await newOrder()
    const intentPath = '/orders/' + order.id + '/payment-intent'
    const first = await call('POST', intentPath, buyer.token)
    assert.equal(first.status, 201)
    const retry = await call('POST', intentPath, buyer.token)
    assert.equal(retry.body.data.id, first.body.data.id)
    assert.equal((await call('POST', intentPath, seller.token)).status, 404)
    assert.equal((await call('GET', '/admin/payments', buyer.token)).status, 403)

    const { id, providerReference } = first.body.data
    assert.equal(await hook(providerReference, 'succeeded', 'bad', 5000, 'bad'), 400)
    assert.equal(await hook(providerReference, 'succeeded', 'amount', 1), 409)
    provider.setStatus(providerReference, 'succeeded')
    assert.equal(await hook(providerReference, 'succeeded', 'ok'), 200)
    assert.equal(await hook(providerReference, 'succeeded', 'ok'), 200)
    assert.equal((await db.payment.findUniqueOrThrow({ where: { id } })).status, 'SUCCEEDED')
    assert.equal(await db.financialLedgerEntry.count({ where: { referenceId: id } }), 1)

    const late = await newOrder()
    const second = (await call('POST', '/orders/' + late.id + '/payment-intent', buyer.token)).body.data
    await hook(second.providerReference, 'failed', 'failed')
    await hook(second.providerReference, 'succeeded', 'unconfirmed')
    assert.equal((await db.payment.findUniqueOrThrow({ where: { id: second.id } })).status, 'FAILED')
    provider.setStatus(second.providerReference, 'succeeded')
    await hook(second.providerReference, 'succeeded', 'confirmed')
    assert.equal((await db.payment.findUniqueOrThrow({ where: { id: second.id } })).status, 'SUCCEEDED')

    // Unknown provider result: the payment must stay pending.
    const unknown = await newOrder()
    const third = (await call('POST', '/orders/' + unknown.id + '/payment-intent', buyer.token)).body.data
    await db.payment.update({ where: { id: third.id }, data: { providerReference: 'unknown-' + run } })
    const checked = await call('GET', '/orders/' + unknown.id + '/payments', buyer.token)
    assert.equal(checked.body.data[0].status, 'PENDING')

    // Promotion payment created by the promotions module, then started here.
    const pack = await db.promotionPackage.create({ data: {
      name: 'Fixture ' + run, durationDays: 7, priceMinor: 5000n, placementRules: {},
    } })
    const promotion = await db.studentPromotion.create({ data: {
      productId: order.productId, packageId: pack.id, status: 'AWAITING_PAYMENT',
    } })
    const promoPayment = await db.promotionPayment.create({ data: {
      promotionId: promotion.id, provider: 'PENDING_PROVIDER_SETUP',
      idempotencyKey: randomUUID(), amountMinor: 5000n, currency: 'ETB',
    } })
    const started = await startPromotionPayment(promoPayment.id)
    assert.deepEqual(await startPromotionPayment(promoPayment.id), started)
    assert.equal(await hook(started.providerReference, 'succeeded', 'promo'), 200)
    assert.equal((await db.promotionPayment.findUniqueOrThrow({ where: { id: promoPayment.id } })).status, 'SUCCEEDED')
    assert.equal(await db.financialLedgerEntry.count({ where: { referenceId: promoPayment.id } }), 1)

    const business = await db.business.create({ data: { name: 'Fixture ' + run, category: 'Fixture' } })
    const adPack = await db.advertisementPackage.create({ data: {
      name: 'Fixture ' + run, durationDays: 7, priceMinor: 5000n, placementRules: {},
    } })
    const ad = await db.advertisement.create({ data: {
      businessId: business.id, packageId: adPack.id, title: 'Fixture', content: 'Fixture', status: 'AWAITING_PAYMENT',
    } })
    const adPayment = await db.advertisementPayment.create({ data: {
      advertisementId: ad.id, provider: 'PENDING_PROVIDER_SETUP',
      idempotencyKey: randomUUID(), amountMinor: 5000n, currency: 'ETB',
    } })
    const adStarted = await startAdvertisementPayment(adPayment.id)
    assert.deepEqual(await startAdvertisementPayment(adPayment.id), adStarted)
    assert.equal(await hook(adStarted.providerReference, 'succeeded', 'ad'), 200)
    assert.equal((await db.advertisementPayment.findUniqueOrThrow({ where: { id: adPayment.id } })).status, 'SUCCEEDED')

    const history = await call('GET', '/me/payments', buyer.token)
    assert.equal(history.body.data.total, 3)

    // A second successful attempt is recorded once and flagged, not a server error.
    const twice = await newOrder()
    const path = '/orders/' + twice.id + '/payment-intent'
    const one = (await call('POST', path, buyer.token)).body.data
    await hook(one.providerReference, 'failed', 'one-failed')
    const two = (await call('POST', path, buyer.token)).body.data
    await hook(two.providerReference, 'succeeded', 'two-ok')
    provider.setStatus(one.providerReference, 'succeeded')
    assert.equal(await hook(one.providerReference, 'succeeded', 'one-late'), 200)
    assert.equal(await hook(one.providerReference, 'succeeded', 'one-late'), 200)
    assert.equal(await db.auditLog.count({ where: { targetId: one.id, action: 'PAYMENT_REVIEW_REQUIRED' } }), 1)
    assert.equal(await db.financialLedgerEntry.count({ where: { referenceId: one.id } }), 1)
  } finally {
    server.close()
    await db.$disconnect()
  }
})
