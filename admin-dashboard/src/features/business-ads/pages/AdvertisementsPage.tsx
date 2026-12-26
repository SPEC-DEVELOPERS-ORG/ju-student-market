
import { useEffect, useState } from 'react'
import { adminBusinessAdsApi } from '../api'
import { useSession } from '../../../shared/session'
import type {
  Advertisement,
  AdvertisementPackage,
} from '../types'

export function AdvertisementsPage() {
  const { session } = useSession()

  const [items, setItems] = useState<Advertisement[]>([])
  const [packages, setPackages] = useState<AdvertisementPackage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const [name, setName] = useState('')
  const [duration, setDuration] = useState('7')
  const [price, setPrice] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    if (!session) return

    setLoading(true)
    setError('')

    try {
      const [ads, packageItems] = await Promise.all([
        adminBusinessAdsApi.advertisements(session.token),
        adminBusinessAdsApi.packages(session.token),
      ])

      setItems(ads)
      setPackages(packageItems)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load advertising data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [session])

  async function moderate(
    id: string,
    action: 'APPROVE' | 'REJECT' | 'PAUSE',
  ) {
    if (!session) return

    const reason = action === 'REJECT' || action === 'PAUSE'
      ? window.prompt('Enter a reason:')
      : undefined

    if ((action === 'REJECT' || action === 'PAUSE') && !reason?.trim()) {
      return
    }

    setBusyId(id)
    setError('')

    try {
      await adminBusinessAdsApi.moderateAdvertisement(
        session.token,
        id,
        { action, reason: reason?.trim() },
      )
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Moderation failed.')
    } finally {
      setBusyId('')
    }
  }

  async function createPackage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session) return

    setSaving(true)
    setError('')

    try {
      await adminBusinessAdsApi.createPackage(session.token, {
        name,
        durationDays: Number(duration),
        priceMinor: price,
        currency: 'ETB',
        placementRules: {
          placement: 'sponsored',
        },
      })

      setName('')
      setDuration('7')
      setPrice('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Package creation failed.')
    } finally {
      setSaving(false)
    }
  }

  async function togglePackage(item: AdvertisementPackage) {
    if (!session) return

    try {
      await adminBusinessAdsApi.updatePackage(
        session.token,
        item.id,
        { active: !item.active },
      )
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Package update failed.')
    }
  }

  return (
    <main className="space-y-8 p-4 sm:p-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-orange-800">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-bold text-stone-950">
          Advertisement management
        </h1>
        <p className="mt-2 text-stone-600">
          Review advertising campaigns and manage available packages.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-stone-950">
          Create advertising package
        </h2>

        <form onSubmit={createPackage} className="mt-5 grid gap-4 sm:grid-cols-3">
          <input
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Package name"
            className="rounded-lg border border-stone-300 px-4 py-3"
          />

          <input
            required
            type="number"
            min="1"
            max="365"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="Duration in days"
            className="rounded-lg border border-stone-300 px-4 py-3"
          />

          <input
            required
            type="text"
            inputMode="numeric"
            pattern="[0-9]+"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price in minor units"
            className="rounded-lg border border-stone-300 px-4 py-3"
          />

          <button
            disabled={saving}
            className="rounded-lg bg-orange-800 px-5 py-3 font-semibold text-white hover:bg-orange-900 disabled:opacity-50 sm:col-span-3"
          >
            {saving ? 'Creating...' : 'Create package'}
          </button>
        </form>

        <p className="mt-3 text-xs text-stone-500">
          Enter the price as an integer in the smallest ETB currency unit.
          Confirm the currency's minor-unit convention with the payment integration owner.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-stone-950">
          Advertising packages
        </h2>

        {packages.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 p-6 text-stone-500">
            No advertising packages have been created.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-stone-200 bg-white p-5"
              >
                <h3 className="font-semibold text-stone-950">{item.name}</h3>
                <p className="mt-2 text-sm text-stone-600">
                  Duration: {item.durationDays} days
                </p>
                <p className="mt-2 text-sm text-stone-600">
                  Price: {item.priceMinor} minor units ({item.currency})
                </p>
                <p className="mt-2 text-sm">
                  Status: {item.active ? 'Active' : 'Inactive'}
                </p>
                <button
                  onClick={() => void togglePackage(item)}
                  className="mt-4 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100"
                >
                  {item.active ? 'Deactivate' : 'Activate'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-stone-950">
          Campaign moderation
        </h2>

        {loading ? (
          <p className="text-stone-600">Loading campaigns...</p>
        ) : items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-stone-500">
            No advertisement campaigns found.
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="font-semibold text-stone-950">
                    {item.title}
                  </h3>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                    {item.status}
                  </span>
                </div>

                <p className="mt-3 text-sm text-stone-600">
                  {item.content}
                </p>

                <div className="mt-4 space-y-1 text-sm text-stone-600">
                  <p>Business: {item.business.name}</p>
                  <p>Category: {item.business.category}</p>
                  <p>Package: {item.package.name}</p>
                </div>

                <div className="mt-4 border-t border-stone-200 pt-4">
                  <p className="text-sm font-semibold text-stone-800">
                    Payment history
                  </p>
                  {item.payments.length === 0 ? (
                    <p className="mt-2 text-sm text-stone-500">
                      No payment record.
                    </p>
                  ) : (
                    item.payments.map((payment, index) => (
                      <p key={index} className="mt-2 text-sm text-stone-600">
                        {payment.status} — {payment.amountMinor} {payment.currency}
                      </p>
                    ))
                  )}
                </div>

                {item.status === 'PENDING_APPROVAL' && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      disabled={busyId === item.id}
                      onClick={() => void moderate(item.id, 'APPROVE')}
                      className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      disabled={busyId === item.id}
                      onClick={() => void moderate(item.id, 'REJECT')}
                      className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}

                {(item.status === 'ACTIVE' || item.status === 'SCHEDULED') && (
                  <button
                    disabled={busyId === item.id}
                    onClick={() => void moderate(item.id, 'PAUSE')}
                    className="mt-5 rounded-lg border border-orange-700 px-4 py-2 text-sm font-semibold text-orange-900 disabled:opacity-50"
                  >
                    Pause campaign
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
