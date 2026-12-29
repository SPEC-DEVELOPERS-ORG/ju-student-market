import 'dotenv/config'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { test } from 'node:test'
import { app } from '../../app.js'
import { createSession } from '../../shared/auth.js'
import { getDb } from '../../shared/db.js'
import { transitionOrderStatus } from './service.js'

test('orders create snapshots, enforce participant access, and reserve a product once', async () => {
  const connection = process.env.DATABASE_URL
  assert.ok(connection && new URL(connection).pathname.endsWith('_test'), 'Use an isolated PostgreSQL database ending in _test.')
  const db = getDb()
  const suffix = randomUUID()
  const ids = {
    admin: randomUUID(), seller: randomUUID(), buyerOne: randomUUID(), buyerTwo: randomUUID(), outsider: randomUUID(),
    campus: randomUUID(), department: randomUUID(), academicYear: randomUUID(), category: randomUUID(),
    productRace: randomUUID(), productDecline: randomUUID(), productCancel: randomUUID(),
  }
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1`
  const createdOrderIds: string[] = []

  try {
    await db.user.createMany({ data: [
      { id: ids.admin, name: 'Fixture admin', email: `admin-${suffix}@example.test`, passwordHash: 'fixture-only', role: 'SUPER_ADMIN' },
      { id: ids.seller, name: 'Fixture seller', email: `seller-${suffix}@example.test`, passwordHash: 'fixture-only', role: 'STUDENT' },
      { id: ids.buyerOne, name: 'Fixture buyer one', email: `buyer-one-${suffix}@example.test`, passwordHash: 'fixture-only', role: 'STUDENT' },
      { id: ids.buyerTwo, name: 'Fixture buyer two', email: `buyer-two-${suffix}@example.test`, passwordHash: 'fixture-only', role: 'STUDENT' },
      { id: ids.outsider, name: 'Fixture outsider', email: `outsider-${suffix}@example.test`, passwordHash: 'fixture-only', role: 'STUDENT' },
    ] })
    await db.campus.create({ data: { id: ids.campus, name: 'Fixture campus', code: `T-${suffix}` } })
    await db.department.create({ data: { id: ids.department, campusId: ids.campus, name: `Fixture department ${suffix}` } })
    await db.academicYear.create({ data: { id: ids.academicYear, label: `Fixture year ${suffix}`, sortOrder: 1 } })
    await db.studentProfile.createMany({ data: [ids.seller, ids.buyerOne, ids.buyerTwo, ids.outsider].map(userId => ({
      userId, universityId: `U-${userId}`, campusId: ids.campus, departmentId: ids.department,
      academicYearId: ids.academicYear, verificationStatus: 'VERIFIED' as const,
    })) })
    await db.category.create({ data: { id: ids.category, name: `Fixture category ${suffix}` } })
    await db.product.createMany({ data: [
      { id: ids.productRace, sellerId: ids.seller, categoryId: ids.category, campusId: ids.campus, title: 'Race fixture product', description: 'Synthetic', priceMinor: 12500n, condition: 'GOOD', status: 'PUBLISHED' },
      { id: ids.productDecline, sellerId: ids.seller, categoryId: ids.category, campusId: ids.campus, title: 'Decline fixture product', description: 'Synthetic', priceMinor: 25000n, condition: 'NEW', status: 'PUBLISHED' },
      { id: ids.productCancel, sellerId: ids.seller, categoryId: ids.category, campusId: ids.campus, title: 'Cancel fixture product', description: 'Synthetic', priceMinor: 30000n, condition: 'GOOD', status: 'PUBLISHED' },
    ] })

    const expiresAt = new Date(Date.now() + 60_000)
    const [seller, buyerOne, buyerTwo, outsider, admin] = await Promise.all([
      createSession(ids.seller, expiresAt), createSession(ids.buyerOne, expiresAt),
      createSession(ids.buyerTwo, expiresAt), createSession(ids.outsider, expiresAt), createSession(ids.admin, expiresAt),
    ])
    const auth = (token: string) => ({ Authorization: `Bearer ${token}` })
    const postOrder = async (productId: string, token: string) => fetch(`${baseUrl}/orders`, {
      method: 'POST', headers: { ...auth(token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    })

    const invalid = await fetch(`${baseUrl}/orders`, {
      method: 'POST', headers: { ...auth(buyerOne.token), 'Content-Type': 'application/json' }, body: '{}',
    })
    assert.equal(invalid.status, 400)
    const forgedPrice = await fetch(`${baseUrl}/orders`, {
      method: 'POST', headers: { ...auth(buyerOne.token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: ids.productRace, amountMinor: '1', sellerId: ids.outsider }),
    })
    assert.equal(forgedPrice.status, 400, 'Clients cannot submit a price or seller override.')
    assert.equal((await postOrder(ids.productRace, seller.token)).status, 403, 'A seller cannot request their own product.')

    const firstResponse = await postOrder(ids.productRace, buyerOne.token)
    assert.equal(firstResponse.status, 201)
    const first = (await firstResponse.json()).data
    createdOrderIds.push(first.id)
    assert.equal(first.amountMinor, '12500', 'The server must derive the price from the product.')
    assert.equal(first.seller.id, ids.seller, 'The server must derive the seller from the product.')
    assert.equal(first.item.title, 'Race fixture product')
    assert.equal(first.statusHistory.length, 1)

    const secondResponse = await postOrder(ids.productRace, buyerTwo.token)
    assert.equal(secondResponse.status, 201)
    const second = (await secondResponse.json()).data
    createdOrderIds.push(second.id)

    const buyerList = await fetch(`${baseUrl}/orders`, { headers: auth(buyerOne.token) })
    assert.equal(buyerList.status, 200)
    assert.equal((await buyerList.json()).data.total, 1)
    assert.equal((await fetch(`${baseUrl}/orders/${first.id}`, { headers: auth(outsider.token) })).status, 404)

    const wrongSellerResponse = await fetch(`${baseUrl}/orders/${first.id}/seller-response`, {
      method: 'PATCH', headers: { ...auth(outsider.token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'ACCEPT' }),
    })
    assert.equal(wrongSellerResponse.status, 403, 'Only the product seller may respond.')

    const [acceptOne, acceptTwo] = await Promise.all([first.id, second.id].map(orderId => fetch(
      `${baseUrl}/orders/${orderId}/seller-response`, {
        method: 'PATCH', headers: { ...auth(seller.token), 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: 'ACCEPT' }),
      },
    )))
    const responseStatuses = [acceptOne.status, acceptTwo.status].sort((a, b) => a - b)
    assert.deepEqual(responseStatuses, [200, 409])
    assert.equal(await db.product.findUniqueOrThrow({ where: { id: ids.productRace } }).then(product => product.status), 'RESERVED')
    const raceOrders = await db.order.findMany({ where: { productId: ids.productRace } })
    assert.equal(raceOrders.filter(order => order.status === 'AWAITING_PAYMENT').length, 1)
    assert.equal(raceOrders.filter(order => order.status === 'DECLINED').length, 1)
    assert.equal((await postOrder(ids.productRace, buyerOne.token)).status, 409, 'A reserved product cannot receive another request.')
    const declinedHistory = await db.orderStatusHistory.count({ where: { orderId: raceOrders.find(order => order.status === 'DECLINED')!.id, newStatus: 'DECLINED' } })
    assert.equal(declinedHistory, 1)

    const declineResponse = await postOrder(ids.productDecline, buyerOne.token)
    assert.equal(declineResponse.status, 201)
    const declineOrder = (await declineResponse.json()).data
    createdOrderIds.push(declineOrder.id)
    const decline = await fetch(`${baseUrl}/orders/${declineOrder.id}/seller-response`, {
      method: 'PATCH', headers: { ...auth(seller.token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'DECLINE', reason: 'No longer available.' }),
    })
    assert.equal(decline.status, 200)
    assert.equal((await decline.json()).data.status, 'DECLINED')

    const reservedOrder = raceOrders.find(order => order.status === 'AWAITING_PAYMENT')!
    const transitioned = await db.$transaction(tx => transitionOrderStatus(tx, {
      orderId: reservedOrder.id, expectedStatus: 'AWAITING_PAYMENT', newStatus: 'PAID',
      actorId: ids.admin, reason: 'Synthetic verified payment event.',
    }))
    assert.equal(transitioned, true)
    assert.equal(await db.orderStatusHistory.count({ where: { orderId: reservedOrder.id, newStatus: 'PAID' } }), 1)

    // Delivery must be seller-owned and must advance through each valid milestone.
    const deliveryUrl = `${baseUrl}/orders/${reservedOrder.id}/delivery`
    const reservedBuyerToken = reservedOrder.buyerId === ids.buyerOne ? buyerOne.token : buyerTwo.token
    const deliveryHeaders = { ...auth(seller.token), 'Content-Type': 'application/json' }
    const unauthorizedDelivery = await fetch(deliveryUrl, {
      method: 'POST', headers: { ...auth(outsider.token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ method: 'In-person handover' }),
    })
    assert.equal(unauthorizedDelivery.status, 403)

    const earlyAcceptance = await fetch(`${baseUrl}/orders/${reservedOrder.id}/acceptance`, {
      method: 'POST', headers: { ...auth(reservedBuyerToken), 'Content-Type': 'application/json' }, body: JSON.stringify({}),
    })
    assert.equal(earlyAcceptance.status, 409, 'Buyer cannot accept before seller marks delivery delivered.')

    let deliveryUpdate = await fetch(deliveryUrl, {
      method: 'POST', headers: deliveryHeaders,
      body: JSON.stringify({ method: 'In-person handover', trackingReference: 'HANDOVER-001' }),
    })
    assert.equal(deliveryUpdate.status, 200)
    assert.equal((await deliveryUpdate.json()).data.status, 'PREPARING')

    for (const next of ['IN_TRANSIT', 'DELIVERED']) {
      deliveryUpdate = await fetch(deliveryUrl, {
        method: 'POST', headers: deliveryHeaders,
        body: JSON.stringify({ method: 'In-person handover' }),
      })
      assert.equal(deliveryUpdate.status, 200)
      assert.equal((await deliveryUpdate.json()).data.status, next)
    }

    const acceptedDelivery = await fetch(`${baseUrl}/orders/${reservedOrder.id}/acceptance`, {
      method: 'POST', headers: { ...auth(reservedBuyerToken), 'Content-Type': 'application/json' }, body: JSON.stringify({}),
    })
    assert.equal(acceptedDelivery.status, 200)
    const acceptedData = (await acceptedDelivery.json()).data
    assert.equal(acceptedData.status, 'ACCEPTED')
    assert.equal(acceptedData.delivery.status, 'DELIVERED')
    assert.equal(acceptedData.delivery.events.length, 3)

    const duplicateAcceptance = await fetch(`${baseUrl}/orders/${reservedOrder.id}/acceptance`, {
      method: 'POST', headers: { ...auth(reservedBuyerToken), 'Content-Type': 'application/json' }, body: JSON.stringify({}),
    })
    assert.equal(duplicateAcceptance.status, 409, 'A delivered order can only be accepted once.')

    assert.equal(await db.$transaction(tx => transitionOrderStatus(tx, {
      orderId: reservedOrder.id, expectedStatus: 'AWAITING_PAYMENT', newStatus: 'PAID', actorId: ids.admin,
    })), false, 'A stale expected status must not overwrite a newer state.')

    const cancelRequestResponse = await postOrder(ids.productCancel, buyerTwo.token)
    assert.equal(cancelRequestResponse.status, 201)
    const cancelRequest = (await cancelRequestResponse.json()).data
    createdOrderIds.push(cancelRequest.id)
    const cancelAccept = await fetch(`${baseUrl}/orders/${cancelRequest.id}/seller-response`, {
      method: 'PATCH', headers: { ...auth(seller.token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'ACCEPT' }),
    })
    assert.equal(cancelAccept.status, 200)
    const cancelled = await db.$transaction(tx => transitionOrderStatus(tx, {
      orderId: cancelRequest.id, expectedStatus: 'AWAITING_PAYMENT', newStatus: 'CANCELLED',
      actorId: ids.admin, reason: 'Synthetic payment expiry.',
    }))
    assert.equal(cancelled, true)
    assert.equal(await db.product.findUniqueOrThrow({ where: { id: ids.productCancel } }).then(product => product.status), 'PUBLISHED')

    const adminOrders = await fetch(`${baseUrl}/admin/orders`, { headers: auth(admin.token) })
    assert.equal(adminOrders.status, 200)
    assert.ok((await adminOrders.json()).data.total >= 3)
    assert.equal((await fetch(`${baseUrl}/admin/orders`, { headers: auth(buyerOne.token) })).status, 403)
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
    try {
      await db.$transaction([
        db.deliveryEvent.deleteMany({ where: { delivery: { is: { orderId: { in: createdOrderIds } } } } }),
        db.deliveryRecord.deleteMany({ where: { orderId: { in: createdOrderIds } } }),
        db.orderStatusHistory.deleteMany({ where: { orderId: { in: createdOrderIds } } }),
        db.orderItem.deleteMany({ where: { orderId: { in: createdOrderIds } } }),
        db.order.deleteMany({ where: { id: { in: createdOrderIds } } }),
        db.session.deleteMany({ where: { userId: { in: [ids.admin, ids.seller, ids.buyerOne, ids.buyerTwo, ids.outsider] } } }),
        db.product.deleteMany({ where: { id: { in: [ids.productRace, ids.productDecline, ids.productCancel] } } }),
        db.category.deleteMany({ where: { id: ids.category } }),
        db.studentProfile.deleteMany({ where: { userId: { in: [ids.seller, ids.buyerOne, ids.buyerTwo, ids.outsider] } } }),
        db.academicYear.deleteMany({ where: { id: ids.academicYear } }),
        db.department.deleteMany({ where: { id: ids.department } }),
        db.campus.deleteMany({ where: { id: ids.campus } }),
        db.user.deleteMany({ where: { id: { in: [ids.admin, ids.seller, ids.buyerOne, ids.buyerTwo, ids.outsider] } } }),
      ])
    } finally {
      await db.$disconnect()
    }
  }
})
