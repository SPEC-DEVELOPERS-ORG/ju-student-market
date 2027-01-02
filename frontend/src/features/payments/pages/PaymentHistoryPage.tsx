import { useEffect, useState } from 'react'
import { ApiError } from '../../../shared/http'
import { useSession } from '../../../shared/session'
import { getMyPayments, getMyPayouts } from '../api'
import { StatusIcon } from '../StatusIcon'
import type { Page, Payment, Payout } from '../types'
import styles from './PaymentHistoryPage.module.css'

function formatMoney(minor: string, currency: string) {
  const digits = minor.padStart(3, '0')
  return currency + ' ' + digits.slice(0, -2) + '.' + digits.slice(-2)
}

const label = (status: string) => status.charAt(0) + status.slice(1).toLowerCase()

interface HistoryProps {
  title: string
  empty: string
  token: string
  load: (page: number, token: string) => Promise<Page<Payment | Payout>>
}

function History({ title, empty, token, load }: HistoryProps) {
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; data?: Page<Payment | Payout>; error?: string }>()
  const key = [token, page, attempt].join(':')

  useEffect(() => {
    let active = true
    load(page, token)
      .then((data) => { if (active) setResult({ key, data }) })
      .catch((err: unknown) => {
        const error = err instanceof ApiError ? err.message : 'Something went wrong.'
        if (active) setResult({ key, error })
      })
    return () => { active = false }
  }, [load, page, token, key])

  const current = result?.key === key ? result : undefined
  const data = current?.data

  return (
    <section className={styles.card}>
      <h2>{title}</h2>
      {!current ? <p>Loading...</p> : null}
      {current?.error ? (
        <div role="alert">
          <p>{current.error}</p>
          <button type="button" className={styles.button} onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      ) : null}
      {data && data.items.length === 0 ? <p>{empty}</p> : null}
      {data ? (
        <ul className={styles.list}>
          {data.items.map((item) => (
            <li key={item.id} className={styles.row}>
              <span>{new Date(item.createdAt).toLocaleDateString()}</span>
              <span>{formatMoney(item.amountMinor, item.currency)}</span>
              <span><StatusIcon status={item.status} /> {label(item.status)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {data && data.total > data.limit ? (
        <div className={styles.pager}>
          <button type="button" className={styles.button} disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <button type="button" className={styles.button} disabled={page * data.limit >= data.total} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      ) : null}
    </section>
  )
}

export function PaymentHistoryPage() {
  const { session } = useSession()
  const token = session?.token

  return (
    <main className={styles.page}>
      <h1>Payments and payouts</h1>
      {token ? (
        <>
          <History title="Payments" empty="No payments yet." token={token} load={getMyPayments} />
          <History title="Payouts" empty="No payouts yet." token={token} load={getMyPayouts} />
        </>
      ) : (
        <p>Sign in to see your payment history.</p>
      )}
    </main>
  )
}