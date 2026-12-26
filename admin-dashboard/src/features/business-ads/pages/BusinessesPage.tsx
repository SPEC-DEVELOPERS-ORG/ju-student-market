
import { useEffect, useState } from 'react'
import { adminBusinessAdsApi } from '../api'
import { useSession } from '../../../shared/session'
import type { Business } from '../types'

export function BusinessesPage() {
  const { session } = useSession()
  const [items, setItems] = useState<Business[]>([])
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  async function load() {
    if (!session) return

    setLoading(true)
    setError('')

    try {
      setItems(await adminBusinessAdsApi.businesses(session.token, status || undefined))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load businesses.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [session, status])

  async function review(id: string, decision: 'APPROVE' | 'REJECT') {
    if (!session) return

    const reason = decision === 'REJECT'
      ? window.prompt('Enter the rejection reason:')
      : undefined

    if (decision === 'REJECT' && !reason?.trim()) return

    setBusyId(id)
    setError('')

    try {
      await adminBusinessAdsApi.reviewBusiness(session.token, id, {
        decision,
        reason: reason?.trim(),
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review failed.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <main className="space-y-6 p-4 sm:p-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-orange-800">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-bold text-stone-950">
          Business applications
        </h1>
        <p className="mt-2 text-stone-600">
          Review and manage advertiser verification requests.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="business-status" className="text-sm font-medium text-stone-700">
          Filter by status
        </label>
        <select
          id="business-status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-4 py-2"
        >
          <option value="">All businesses</option>
          <option value="PENDING">Pending</option>
          <option value="VERIFIED">Verified</option>
          <option value="REJECTED">Rejected</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
        <button
          onClick={() => void load()}
          className="rounded-lg border border-stone-300 px-4 py-2 hover:bg-stone-100"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-stone-600">Loading businesses...</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-stone-500">
          No business applications found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="bg-stone-100 text-stone-700">
              <tr>
                <th className="p-4">Business</th>
                <th className="p-4">Category</th>
                <th className="p-4">Location</th>
                <th className="p-4">Status</th>
                <th className="p-4">Campaigns</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {items.map((business) => (
                <tr key={business.id}>
                  <td className="p-4 font-semibold text-stone-950">{business.name}</td>
                  <td className="p-4">{business.category}</td>
                  <td className="p-4">{business.location || 'Not provided'}</td>
                  <td className="p-4">
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                      {business.status}
                    </span>
                  </td>
                  <td className="p-4">{business._count.advertisements}</td>
                  <td className="p-4">
                    {business.status === 'PENDING' && (
                      <div className="flex gap-2">
                        <button
                          disabled={busyId === business.id}
                          onClick={() => void review(business.id, 'APPROVE')}
                          className="rounded-md bg-green-700 px-3 py-2 font-medium text-white disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          disabled={busyId === business.id}
                          onClick={() => void review(business.id, 'REJECT')}
                          className="rounded-md bg-red-700 px-3 py-2 font-medium text-white disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
