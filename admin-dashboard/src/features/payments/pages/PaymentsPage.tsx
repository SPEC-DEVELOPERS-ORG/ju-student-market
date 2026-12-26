import { useEffect, useState } from 'react'
import { Ban, CircleCheck, CircleX, Clock } from 'lucide-react'
import { ApiError } from '../../../shared/http'
import { useSession } from '../../../shared/session'
import { getAdminPayments } from '../api'
import type { AdminPayment, Page } from '../types'
import styles from './PaymentsPage.module.css'

function formatMoney(minor: string, currency: string) {
  const digits = minor.padStart(3, '0')
  return currency + ' ' + digits.slice(0, -2) + '.' + digits.slice(-2)
}

const label = (status: string) => status.charAt(0) + status.slice(1).toLowerCase()

const statusIcons = { PENDING: Clock, SUCCEEDED: CircleCheck, FAILED: CircleX, CANCELLED: Ban }

function Status({ value }: { value: AdminPayment['status'] }) {
  const Icon = statusIcons[value]
  return (
    <span className={styles.status}>
      <Icon size={16} aria-hidden="true" />
      {label(value)}
    </span>
  )
}

interface Result {
  key: string
  data?: Page<AdminPayment>
  error?: string
}

function PaymentsTable({ token }: { token: string }) {
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result>()
  const key = [token, page, attempt].join(':')

  useEffect(() => {
    let active = true
    getAdminPayments(page, token)
      .then((data) => { if (active) setResult({ key, data }) })
      .catch((err: unknown) => {
        const error = err instanceof ApiError ? err.message : 'Something went wrong.'
        if (active) setResult({ key, error })
      })
    return () => { active = false }
  }, [page, token, key])

  const current = result?.key === key ? result : undefined
  if (!current) return <p>Loading payments...</p>

  const data = current.data
  if (!data) {
    return (
      <div role="alert">
        <p>{current.error}</p>
        <button type="button" className={styles.button} onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </button>
      </div>
    )
  }
  if (data.total === 0) return <p>No payments yet.</p>

  return (
    <>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Order</th>
              <th scope="col">Amount</th>
              <th scope="col">Status</th>
              <th scope="col">Provider</th>
              <th scope="col">Reference</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((payment) => (
              <tr key={payment.id}>
                <td>{new Date(payment.createdAt).toLocaleDateString()}</td>
                <td>{payment.orderId}</td>
                <td>{formatMoney(payment.amountMinor, payment.currency)}</td>
                <td><Status value={payment.status} /></td>
                <td>{payment.provider}</td>
                <td>{payment.providerReference ?? 'Not assigned'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={styles.pager}>
        <button type="button" className={styles.button} disabled={page === 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <span>{'Page ' + data.page + ' of ' + Math.max(1, Math.ceil(data.total / data.limit))}</span>
        <button type="button" className={styles.button} disabled={page * data.limit >= data.total} onClick={() => setPage(page + 1)}>
          Next
        </button>
      </div>
    </>
  )
}

export function PaymentsPage() {
  const { session } = useSession()

  return (
    <main className={styles.page}>
      <h1>Payments</h1>
      {session?.user.role === 'SUPER_ADMIN' ? (
        <PaymentsTable token={session.token} />
      ) : (
        <p>Sign in as a Super Administrator to view payments.</p>
      )}
    </main>
  )
}