import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../../shared/session'
import { listAdminOrders } from '../api'
import type { AdminOrderPage, OrderStatus } from '../types'
import styles from '../Orders.module.css'

function formatMoney(minor: string, currency: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(BigInt(minor)) / 100)
}

function label(value: string) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase())
}

export function OrdersPage() {
  const { session } = useSession()
  const [data, setData] = useState<AdminOrderPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!session || session.user.role !== 'SUPER_ADMIN') return
    setLoading(true)
    setError(null)
    try {
      const result = await listAdminOrders(session.token, page, signal)
      if (!signal?.aborted) setData(result)
    } catch (cause) {
      if (!signal?.aborted) setError(cause instanceof Error ? cause.message : 'Unable to load orders.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [page, session])

  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    return () => controller.abort()
  }, [refresh])

  if (session?.user.role !== 'SUPER_ADMIN') {
    return <main className={styles.page}><section className={styles.panel}><h1>Orders</h1><p>Administrator access is required to view all marketplace orders.</p><Link to="/login">Sign in as administrator</Link></section></main>
  }

  const counts = (['REQUESTED', 'AWAITING_PAYMENT', 'COMPLETED'] as OrderStatus[]).map(status => ({
    status,
    count: data?.items.filter(order => order.status === status).length ?? 0,
  }))

  return <main className={styles.page}>
    <header className={styles.header}><div><h1>Orders</h1><p className={styles.muted}>Marketplace order oversight and reservation activity.</p></div>
      <button className={styles.refresh} type="button" disabled={loading} onClick={() => void refresh()}>{loading ? 'Refreshing…' : 'Refresh'}</button>
    </header>
    <section className={styles.summary} aria-label="Current page order summary">
      {counts.map(item => <div className={styles.metric} key={item.status}><strong>{item.count}</strong><span>{label(item.status)} on this page</span></div>)}
      <div className={styles.metric}><strong>{data?.total ?? '—'}</strong><span>Total orders</span></div>
    </section>
    {error && <section className={styles.panel} role="alert"><p className={styles.error}>{error}</p><button className={styles.refresh} onClick={() => void refresh()} type="button">Try again</button></section>}
    <section className={styles.panel}>
      {loading ? <p role="status">Loading orders…</p> : !data?.items.length ? <p className={styles.empty}>No orders have been created yet.</p> :
        <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th>Product</th><th>Buyer</th><th>Seller</th><th>Amount</th><th>Status</th><th>Delivery</th><th>Created</th></tr></thead>
          <tbody>{data.items.map(order => <tr key={order.id}>
            <td><strong>{order.item?.title ?? order.product.title}</strong><small>{order.id}</small></td>
            <td>{order.buyer.name}</td><td>{order.seller.name}</td>
            <td>{formatMoney(order.amountMinor, order.currency)}</td>
            <td><span className={styles.status}>{label(order.status)}</span></td>
            <td>{order.delivery ? label(order.delivery.status) : '—'}</td>
            <td>{new Date(order.createdAt).toLocaleString()}</td>
          </tr>)}</tbody>
        </table></div>}
      <div className={styles.header}>
        <span className={styles.muted}>Page {data?.page ?? page} · {data?.total ?? 0} orders</span>
        <div><button className={styles.refresh} type="button" disabled={page <= 1 || loading} onClick={() => setPage(value => value - 1)}>Previous</button>{' '}
          <button className={styles.refresh} type="button" disabled={!data || page * data.limit >= data.total || loading} onClick={() => setPage(value => value + 1)}>Next</button></div>
      </div>
    </section>
  </main>
}
