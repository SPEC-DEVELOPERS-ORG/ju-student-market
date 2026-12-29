import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSession } from '../../../shared/session'
import { acceptDelivery, getOrder, updateDelivery } from '../api'
import type { Order } from '../types'
import styles from '../orders.module.css'

const milestones = ['PAID', 'PREPARING', 'IN_TRANSIT', 'DELIVERED', 'ACCEPTED'] as const
function label(value: string) { return value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase()) }

export function DeliveryPage() {
  const { orderId } = useParams()
  const { session } = useSession()
  const [order, setOrder] = useState<Order | null>(null)
  const [method, setMethod] = useState('In-person handover')
  const [trackingReference, setTrackingReference] = useState('')
  const [evidenceStorageKey, setEvidenceStorageKey] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!session || !orderId) return
    setLoading(true); setError(null)
    try { const result = await getOrder(orderId, session.token, signal); if (!signal?.aborted) setOrder(result) }
    catch (cause) { if (!signal?.aborted) setError(cause instanceof Error ? cause.message : 'Unable to load delivery.') }
    finally { if (!signal?.aborted) setLoading(false) }
  }, [orderId, session])

  useEffect(() => { const controller = new AbortController(); void refresh(controller.signal); return () => controller.abort() }, [refresh])

  async function advanceDelivery() {
    if (!session || !orderId) return
    setBusy(true); setError(null); setNotice(null)
    try {
      // The backend derives the next allowed milestone from the current order state.
      const updated = await updateDelivery(orderId, {
        method: method.trim(),
        ...(trackingReference.trim() ? { trackingReference: trackingReference.trim() } : {}),
        ...(evidenceStorageKey.trim() ? { evidenceStorageKey: evidenceStorageKey.trim() } : {}),
      }, session.token)
      setOrder(updated); setNotice(`Delivery updated to ${label(updated.status)}.`)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to update delivery.') }
    finally { setBusy(false) }
  }

  async function confirmReceipt() {
    if (!session || !orderId) return
    setBusy(true); setError(null); setNotice(null)
    try { const updated = await acceptDelivery(orderId, session.token); setOrder(updated); setNotice('You confirmed receipt of the product.') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to confirm receipt.') }
    finally { setBusy(false) }
  }

  if (!session) return <main className={styles.page}><h1>Delivery</h1><p>Sign in to continue.</p><Link to="/login">Sign in</Link></main>
  if (loading) return <main className={styles.page}><section className={styles.panel}>Loading delivery…</section></main>
  if (!order) return <main className={styles.page}><section className={styles.panel}><p className={styles.error}>{error ?? 'Order not found.'}</p><Link to="/orders">Back to orders</Link></section></main>

  const isSeller = order.seller.id === session.user.id
  const isBuyer = order.buyer.id === session.user.id
  const canAdvance = isSeller && ['PAID', 'PREPARING', 'IN_TRANSIT'].includes(order.status)
  const canAccept = isBuyer && order.status === 'DELIVERED'
  const next = order.status === 'PAID' ? 'PREPARING' : order.status === 'PREPARING' ? 'IN_TRANSIT' : order.status === 'IN_TRANSIT' ? 'DELIVERED' : null

  return <main className={styles.page}>
    <header className={styles.heading}><div><h1>Delivery</h1><p className={styles.muted}>Order #{order.id}</p></div><Link to={`/orders/${order.id}`}>Back to order</Link></header>
    {error && <p className={styles.error} role="alert">{error}</p>}{notice && <p className={styles.success} role="status">{notice}</p>}
    <section className={styles.panel}>
      <h2>{order.item?.title ?? order.product.title}</h2><p>Order status: <strong>{label(order.status)}</strong></p>
      <p>Delivery status: <strong>{order.delivery ? label(order.delivery.status) : 'Not started'}</strong></p>
      {order.delivery && <><p>Method: {order.delivery.method}</p><p>Tracking reference: {order.delivery.trackingReference ?? 'Not provided'}</p></>}
      {canAdvance && next && <form className={styles.form} onSubmit={event => { event.preventDefault(); void advanceDelivery() }}>
        <h2>Seller delivery update: {label(next)}</h2>
        <div className={styles.field}><label htmlFor="deliveryMethod">Delivery method</label><input id="deliveryMethod" value={method} onChange={event => setMethod(event.target.value)} maxLength={80} required disabled={Boolean(order.delivery)} /></div>
        <div className={styles.field}><label htmlFor="trackingReference">Tracking / handover reference (optional)</label><input id="trackingReference" value={trackingReference} onChange={event => setTrackingReference(event.target.value)} maxLength={255} /></div>
        <div className={styles.field}><label htmlFor="evidenceStorageKey">Evidence reference (optional)</label><input id="evidenceStorageKey" value={evidenceStorageKey} onChange={event => setEvidenceStorageKey(event.target.value)} maxLength={255} placeholder="Existing storage key, if available" /></div>
        <button className={styles.primary} type="submit" disabled={busy || !method.trim()}>{busy ? 'Saving…' : `Record ${label(next)}`}</button>
      </form>}
      {canAccept && <div className={styles.actions}><button className={styles.primary} type="button" disabled={busy} onClick={() => void confirmReceipt()}>{busy ? 'Saving…' : 'Confirm receipt'}</button></div>}
      {!canAdvance && !canAccept && <p className={styles.muted}>There are no delivery actions available for your role or the current order status.</p>}
    </section>
    <section className={styles.panel}><h2>Delivery timeline</h2>{order.delivery?.events.length ? <ol className={styles.history}>{order.delivery.events.map(event => <li key={event.id}><strong>{label(event.status)}</strong><p>{event.actor?.name ?? 'System'} · {new Date(event.createdAt).toLocaleString()}</p>{event.evidenceStorageKey && <p>Evidence reference: {event.evidenceStorageKey}</p>}</li>)}</ol> : <p className={styles.muted}>No delivery updates have been recorded.</p>}</section>
    <section className={styles.panel}><h2>Order milestones</h2><ol className={styles.history}>{milestones.map(status => <li key={status}><strong>{label(status)}</strong>{order.status === status && <p>Current milestone</p>}</li>)}</ol></section>
  </main>
}
