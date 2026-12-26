
import { useEffect, useState } from 'react'
import { businessAdsApi } from '../api'
import { useSession } from '../../../shared/session'
import type { Advertisement, AdvertisementPackage } from '../types'

export function AdvertisementsPage() {
  const { session } = useSession()
  const [items, setItems] = useState<Advertisement[]>([])
  const [packages, setPackages] = useState<AdvertisementPackage[]>([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [packageId, setPackageId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadData() {
    if (!session) return

    try {
      const [ads, availablePackages] = await Promise.all([
        businessAdsApi.advertisements(session.token),
        businessAdsApi.packages(session.token),
      ])

      setItems(ads)
      setPackages(availablePackages)

      if (!packageId && availablePackages.length) {
        setPackageId(availablePackages[0].id)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load campaigns.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [session])

  async function createCampaign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await businessAdsApi.createAdvertisement(session.token, {
        title,
        content,
        packageId,
      })

      setTitle('')
      setContent('')
      setSuccess('Campaign submitted for administrator review.')
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Campaign submission failed.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <main className="p-8 text-stone-600">Loading advertisements...</main>
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-4 sm:p-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-orange-800">
          Business advertising
        </p>
        <h1 className="mt-2 text-3xl font-bold text-stone-950">
          My advertisements
        </h1>
        <p className="mt-2 text-stone-600">
          Create and monitor your advertising campaigns.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>
      )}

      {success && (
        <p role="status" className="rounded-lg bg-green-50 p-4 text-green-800">{success}</p>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-stone-950">Create a campaign</h2>

        <form onSubmit={createCampaign} className="mt-5 grid gap-4">
          <label className="grid gap-2">
            <span className="text-sm font-medium text-stone-800">Campaign title</span>
            <input
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-stone-300 px-4 py-3 focus:border-orange-700 focus:outline-none"
              placeholder="Campaign title"
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-medium text-stone-800">Campaign description</span>
            <textarea
              required
              minLength={10}
              maxLength={3000}
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="rounded-lg border border-stone-300 px-4 py-3 focus:border-orange-700 focus:outline-none"
              placeholder="Describe your advertisement..."
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-medium text-stone-800">Advertising package</span>
            <select
              required
              value={packageId}
              onChange={(e) => setPackageId(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-4 py-3"
            >
              {packages.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} — {item.durationDays} days — {item.priceMinor} minor units {item.currency}
                </option>
              ))}
            </select>
          </label>

          <button
            disabled={saving || packages.length === 0}
            className="rounded-lg bg-orange-800 px-5 py-3 font-semibold text-white hover:bg-orange-900 disabled:opacity-50"
          >
            {saving ? 'Submitting...' : 'Submit campaign for review'}
          </button>

          {packages.length === 0 && (
            <p className="text-sm text-amber-800">
              No active advertising packages are currently available.
            </p>
          )}
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-stone-950">Campaign history</h2>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-stone-500">
            You have not created any campaigns yet.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((item) => (
              <article key={item.id} className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-stone-950">{item.title}</h3>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                    {item.status}
                  </span>
                </div>
                <p className="mt-3 text-sm text-stone-600">{item.content}</p>
                <p className="mt-3 text-xs text-stone-500">
                  Created: {new Date(item.createdAt).toLocaleDateString()}
                </p>
                {item.package && (
                  <p className="mt-2 text-sm text-stone-600">
                    Package: {item.package.name}
                  </p>
                )}
                {item.payments?.map((payment, index) => (
                  <p key={payment.id ?? index} className="mt-2 text-sm text-stone-600">
                    Payment: {payment.status}
                  </p>
                ))}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
