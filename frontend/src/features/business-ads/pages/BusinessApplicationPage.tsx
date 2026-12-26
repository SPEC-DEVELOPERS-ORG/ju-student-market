
import { useEffect, useState } from 'react'
import { businessAdsApi } from '../api'
import { useSession } from '../../../shared/session'
import type { Business } from '../types'

export function BusinessApplicationPage() {
  const { session } = useSession()
  const [business, setBusiness] = useState<Business | null>(null)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (!session) return

    businessAdsApi.applications(session.token)
      .then((items) => {
        if (items.length > 0) setBusiness(items[0])
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [session])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session) return

    setError('')
    setSuccess('')
    setSaving(true)

    try {
      const result = await businessAdsApi.submitApplication(session.token, {
        name,
        category,
        description,
        location,
      })

      setBusiness(result)
      setSuccess('Your business application was submitted successfully.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <main className="p-6 text-stone-600">Loading application...</main>
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-orange-800">
          Business advertiser
        </p>
        <h1 className="mt-2 text-3xl font-bold text-stone-950">
          Business application
        </h1>
        <p className="mt-2 text-stone-600">
          Apply to advertise your business to Jimma University students.
        </p>
      </header>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-800">
          {success}
        </div>
      )}

      {business ? (
        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">{business.name}</h2>
          <p className="text-stone-600">{business.category}</p>
          <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-900">
            {business.status}
          </span>
          {business.verifications?.[0]?.reviewReason && (
            <p className="text-sm text-red-700">
              Review note: {business.verifications[0].reviewReason}
            </p>
          )}
          <p className="text-sm text-stone-500">
            Your application is recorded. Contact the platform administrator
            if you need help with verification.
          </p>
        </section>
      ) : (
        <form onSubmit={submit} className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-stone-800">Business name</span>
            <input
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-4 py-3 outline-none focus:border-orange-700 focus:ring-2 focus:ring-orange-100"
              placeholder="Your business name"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-stone-800">Business category</span>
            <input
              required
              minLength={2}
              maxLength={80}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-4 py-3 outline-none focus:border-orange-700 focus:ring-2 focus:ring-orange-100"
              placeholder="For example: Food, Clothing, Technology"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-stone-800">Business location</span>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={200}
              className="w-full rounded-lg border border-stone-300 px-4 py-3 outline-none focus:border-orange-700"
              placeholder="Business location"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-stone-800">Description</span>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-4 py-3 outline-none focus:border-orange-700"
              placeholder="Describe your business..."
            />
          </label>

          <button
            disabled={saving}
            className="w-full rounded-lg bg-orange-800 px-5 py-3 font-semibold text-white hover:bg-orange-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Submitting...' : 'Submit application'}
          </button>
        </form>
      )}
    </main>
  )
}
