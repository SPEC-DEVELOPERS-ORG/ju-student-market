
import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { businessAdsApi } from '../api'
import { useSession } from '../../../shared/session'
import type { Business } from '../types'

export function BusinessPage() {
  const { session } = useSession()
  const [business, setBusiness] = useState<Business | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!session) {
      setLoading(false)
      return
    }

    businessAdsApi.applications(session.token)
      .then((items) => setBusiness(items[0] ?? null))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [session])

  if (loading) {
    return <main className="p-8 text-stone-600">Loading business dashboard...</main>
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-4 sm:p-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-orange-800">
            JU Student Market
          </p>
          <h1 className="mt-2 text-3xl font-bold text-stone-950">
            Business dashboard
          </h1>
          <p className="mt-2 text-stone-600">
            Manage your business verification and advertising.
          </p>
        </div>
        <Link
          to="/business/ads"
          className="rounded-lg bg-orange-800 px-5 py-3 text-center font-semibold text-white hover:bg-orange-900"
        >
          Manage advertisements
        </Link>
      </header>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      <section className="grid gap-5 md:grid-cols-2">
        <article className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-stone-950">Business verification</h2>

          {business ? (
            <>
              <p className="mt-3 text-xl font-bold">{business.name}</p>
              <span className="mt-3 inline-flex rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-900">
                {business.status}
              </span>
              <p className="mt-3 text-sm text-stone-600">
                {business.status === 'VERIFIED'
                  ? 'Your business is approved. You can manage advertisements.'
                  : 'Your application must be approved before you can advertise.'}
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-stone-600">
                Your business has not been registered yet.
              </p>
              <Link
                to="/business/apply"
                className="mt-5 inline-block rounded-lg bg-orange-800 px-4 py-2 font-semibold text-white hover:bg-orange-900"
              >
                Apply now
              </Link>
            </>
          )}
        </article>

        <article className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-stone-950">Advertising</h2>
          <p className="mt-3 text-stone-600">
            Create campaigns, select advertising packages and monitor campaign performance.
          </p>
          <Link
            to="/business/ads"
            className="mt-5 inline-block rounded-lg border border-orange-800 px-4 py-2 font-semibold text-orange-900 hover:bg-orange-50"
          >
            View campaigns
          </Link>
        </article>
      </section>
    </main>
  )
}

