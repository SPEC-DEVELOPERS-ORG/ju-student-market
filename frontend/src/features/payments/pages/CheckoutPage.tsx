import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ApiError } from '../../../shared/http'
import { useSession } from '../../../shared/session'
import { createPaymentIntent, getOrderPayments } from '../api'
import { StatusIcon } from '../StatusIcon'
import type { Payment, PaymentStatus } from '../types'
import styles from './CheckoutPage.module.css'

const statusText: Record<PaymentStatus, string> = {
  PENDING: 'Pending: waiting for the provider to confirm.',
  SUCCEEDED: 'Paid: the provider confirmed your payment.',
  FAILED: 'Failed: you can try again.',
  CANCELLED: 'Cancelled: you can try again.',
}

function formatMoney(minor: string, currency: string) {
  const digits = minor.padStart(3, '0')
  return currency + ' ' + digits.slice(0, -2) + '.' + digits.slice(-2)
}

const messageFrom = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'

export function CheckoutPage() {
  const { orderId = '' } = useParams()
  const { session } = useSession()
  const token = session?.token
  const [payments, setPayments] = useState<Payment[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!token) return
    let active = true
    getOrderPayments(orderId, token)
      .then((data) => { if (active) setPayments(data) })
      .catch((err: unknown) => { if (active) setError(messageFrom(err)) })
    return () => { active = false }
  }, [orderId, token, reload])

  function refresh() {
    setError('')
    setReload((value) => value + 1)
  }

  async function pay() {
    if (!token) return
    setBusy(true)
    setError('')
    try {
      await createPaymentIntent(orderId, token)
      setReload((value) => value + 1)
    } catch (err) {
      setError(messageFrom(err))
    } finally {
      setBusy(false)
    }
  }

  const latest = payments?.find((p) => p.status === "SUCCEEDED") ?? payments?.[0]

  return (
    <main className={styles.page}>
      <h1>Payment</h1>
      <section className={styles.card}>
        {!token ? (
          <p>Sign in to pay for this order.</p>
        ) : (
          <>
            {error ? <p role="alert">{error}</p> : null}
            {payments === null ? (
              error ? null : <p>Loading payment status...</p>
            ) : (
              <p role="status">{latest ? <StatusIcon status={latest.status} /> : null} {latest ? statusText[latest.status] : 'No payment started yet.'}</p>
            )}
            {latest ? <p>{formatMoney(latest.amountMinor, latest.currency)}</p> : null}
            <div className={styles.actions}>
              {payments !== null && latest?.status !== 'SUCCEEDED' ? (
                <button type="button" className={styles.primary} onClick={pay} disabled={busy}>
                  {busy ? 'Starting...' : latest?.status === 'PENDING' ? 'Retry payment setup' : 'Pay now'}
                </button>
              ) : null}
              <button type="button" className={styles.secondary} onClick={refresh} disabled={busy}>
                Check status
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  )
}