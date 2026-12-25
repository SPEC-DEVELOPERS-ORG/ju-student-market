import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { Link } from 'react-router-dom'

import { ApiError } from '../../../shared/http'
import { useSession } from '../../../shared/session'

import {
  getItems,
  getMyPromotions,
  getPromotionPackages,
  requestPromotion,
} from '../api'

import type {
  PromotionPackage,
  StudentPromotion,
} from '../types'

function money(minor: string, currency: string) {
  const amount = Number(minor)

  if (!Number.isFinite(amount)) {
    return `${currency} ${minor}`
  }

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount / 100)
  } catch {
    return `${currency} ${(amount / 100).toFixed(2)}`
  }
}

function statusClass(status: string) {
  switch (status.toUpperCase()) {
    case 'ACTIVE':
    case 'APPROVED':
      return 'bg-green-100 text-green-900'

    case 'REJECTED':
    case 'EXPIRED':
      return 'bg-stone-200 text-stone-700'

    case 'PAUSED':
      return 'bg-amber-100 text-amber-900'

    default:
      return 'bg-[#F3DFD3] text-[#843213]'
  }
}

function formatDate(value?: string | null) {
  if (!value) {
    return 'Not set'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Not set'
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
  }).format(date)
}

function readableStatus(status: string) {
  return status.replaceAll('_', ' ')
}

export function PromotionsPage() {
  const { session } = useSession()

  const [packages, setPackages] = useState<PromotionPackage[]>([])
  const [promotions, setPromotions] = useState<StudentPromotion[]>([])

  const [productId, setProductId] = useState('')
  const [selectedPackage, setSelectedPackage] = useState('')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const verified =
    session?.user.role === 'STUDENT' &&
    session.user.verificationStatus === 'VERIFIED'

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError('')

    try {
      const packageResult = await getPromotionPackages(
        session?.token,
        signal,
      )

      const availablePackages = getItems(packageResult).filter(
        (item) => item.active,
      )

      setPackages(availablePackages)

      setSelectedPackage((current) => {
        if (
          current &&
          availablePackages.some((item) => item.id === current)
        ) {
          return current
        }

        return availablePackages[0]?.id ?? ''
      })

      if (session?.token && verified) {
        const promotionResult = await getMyPromotions(
          session.token,
          signal,
        )

        setPromotions(getItems(promotionResult))
      } else {
        setPromotions([])
      }
    } catch (cause) {
      if (
        cause instanceof DOMException &&
        cause.name === 'AbortError'
      ) {
        return
      }

      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Could not load promotion information.',
      )
    } finally {
      setLoading(false)
    }
  }, [session?.token, verified])

  useEffect(() => {
    const controller = new AbortController()

    void load(controller.signal)

    return () => controller.abort()
  }, [load])

  const selectedPackageDetails = useMemo(
    () =>
      packages.find(
        (item) => item.id === selectedPackage,
      ),
    [packages, selectedPackage],
  )

  async function handlePurchase() {
    if (
      !session?.token ||
      !verified ||
      !productId.trim() ||
      !selectedPackage ||
      submitting
    ) {
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      const created = await requestPromotion(
        session.token,
        productId.trim(),
        {
          packageId: selectedPackage,
        },
      )

      setPromotions((current) => [
        created,
        ...current,
      ])

      setSuccess(
        'Your promotion request was submitted. The status shown below comes from the server.',
      )

      setProductId('')
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Could not submit the promotion request.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 text-[#080402] sm:px-6">
      <div className="mb-7">
        <p className="text-sm text-[#63564D]">
          Give your eligible listing more visibility
        </p>

        <h1 className="mt-1 text-3xl font-medium">
          Listing promotions
        </h1>

        <p className="mt-2 max-w-2xl text-sm text-[#63564D]">
          Choose an available package and submit your listing
          for promotion review. Approval and payment confirmation
          are handled by the platform.
        </p>
      </div>

      {error && (
        <div
          className="mb-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="mb-5 rounded-xl border border-[#DED1C0] bg-[#F3DFD3] p-4 text-sm text-[#843213]"
          role="status"
        >
          {success}
        </div>
      )}

      {!session && !loading && (
        <section className="rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] p-6">
          <p className="text-sm text-[#63564D]">
            Sign in to request a listing promotion.
          </p>

          <Link
            className="mt-3 inline-block text-sm font-medium text-[#A53E1B] underline"
            to="/login"
          >
            Sign in
          </Link>
        </section>
      )}

      {session && !verified && !loading && (
        <section className="mb-7 rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] p-5">
          <h2 className="text-lg font-medium">
            Student verification required
          </h2>

          <p className="mt-1 text-sm text-[#63564D]">
            Only verified student accounts can request
            promotions for their own listings.
          </p>

          <p className="mt-2 text-sm text-[#63564D]">
            Current verification status:{' '}
            {session.user.verificationStatus ?? 'Not available'}
          </p>
        </section>
      )}

      {loading && (
        <p
          className="rounded-xl border border-[#DED1C0] bg-[#FFFBF3] p-6 text-sm text-[#63564D]"
          role="status"
        >
          Loading promotion packages and history...
        </p>
      )}

      {!loading && packages.length === 0 && (
        <section className="rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] p-6 text-sm text-[#63564D]">
          There are no promotion packages available at the moment.
        </section>
      )}

      {!loading && packages.length > 0 && (
        <>
          <section className="mb-8">
            <div className="mb-4 flex items-end justify-between gap-3">
              <h2 className="text-xl font-medium">
                Available packages
              </h2>

              <span className="text-xs text-[#63564D]">
                {packages.length} available
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {packages.map((item) => (
                <article
                  key={item.id}
                  className={`rounded-2xl border bg-[#FFFBF3] p-5 ${
                    selectedPackage === item.id
                      ? 'border-[#A53E1B] ring-2 ring-[#F3DFD3]'
                      : 'border-[#DED1C0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-medium">
                      {item.name}
                    </h3>

                    {selectedPackage === item.id && (
                      <span className="rounded-full bg-[#F3DFD3] px-2 py-1 text-xs text-[#843213]">
                        Selected
                      </span>
                    )}
                  </div>

                  <p className="mt-4 text-2xl font-medium">
                    {money(item.priceMinor, item.currency)}
                  </p>

                  <p className="mt-1 text-sm text-[#63564D]">
                    {item.durationDays} days
                  </p>

                  {Object.keys(item.placementRules ?? {}).length > 0 && (
                    <div className="mt-4 border-t border-[#DED1C0] pt-3">
                      <p className="text-xs font-medium text-[#63564D]">
                        Package placement details
                      </p>

                      <ul className="mt-2 space-y-1 text-sm text-[#63564D]">
                        {Object.entries(item.placementRules).map(
                          ([key, value]) => (
                            <li key={key}>
                              {key.replaceAll(/([A-Z])/g, ' $1')}:{' '}
                              {typeof value === 'string' ||
                              typeof value === 'number' ||
                              typeof value === 'boolean'
                                ? String(value)
                                : 'Configured'}
                            </li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}

                  <button
                    className="mt-5 min-h-11 w-full rounded-lg border border-[#A53E1B] px-4 text-sm font-medium text-[#A53E1B] hover:bg-[#F3DFD3] disabled:opacity-50"
                    disabled={!verified}
                    onClick={() => setSelectedPackage(item.id)}
                  >
                    Select package
                  </button>
                </article>
              ))}
            </div>
          </section>

          {verified && (
            <section className="mb-10 rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] p-5 sm:p-6">
              <h2 className="text-xl font-medium">
                Request a promotion
              </h2>

              <p className="mt-1 text-sm text-[#63564D]">
                Enter the ID of one of your own product listings
                and select a promotion package.
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <label
                    className="mb-1 block text-sm font-medium"
                    htmlFor="promotion-product-id"
                  >
                    Product ID
                  </label>

                  <input
                    id="promotion-product-id"
                    type="text"
                    value={productId}
                    onChange={(event) =>
                      setProductId(event.target.value)
                    }
                    placeholder="Enter your product ID"
                    className="min-h-11 w-full rounded-lg border border-[#8C7766] bg-white px-3 text-sm outline-none focus:border-[#A53E1B] focus:ring-2 focus:ring-[#F3DFD3]"
                  />
                </div>

                <div>
                  <label
                    className="mb-1 block text-sm font-medium"
                    htmlFor="promotion-package"
                  >
                    Promotion package
                  </label>

                  <select
                    id="promotion-package"
                    className="min-h-11 w-full rounded-lg border border-[#8C7766] bg-white px-3 text-sm"
                    value={selectedPackage}
                    onChange={(event) =>
                      setSelectedPackage(event.target.value)
                    }
                  >
                    <option value="">
                      Choose a package
                    </option>

                    {packages.map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                      >
                        {item.name} —{' '}
                        {money(item.priceMinor, item.currency)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedPackageDetails && (
                <p className="mt-4 rounded-lg bg-[#F7F2E8] p-3 text-sm">
                  Selected:{' '}
                  <span className="font-medium">
                    {selectedPackageDetails.name}
                  </span>
                  {' · '}
                  {money(
                    selectedPackageDetails.priceMinor,
                    selectedPackageDetails.currency,
                  )}
                  {' · '}
                  {selectedPackageDetails.durationDays} days
                </p>
              )}

              <p className="mt-3 text-xs text-[#63564D]">
                The displayed package price is informational.
                The server determines the authoritative amount
                and checks product ownership when you submit.
                This page does not mark a promotion as paid or active.
              </p>

              <button
                className="mt-4 min-h-11 rounded-lg bg-[#A53E1B] px-5 text-sm font-semibold text-white hover:bg-[#843213] disabled:cursor-not-allowed disabled:opacity-50"
                disabled={
                  !productId.trim() ||
                  !selectedPackage ||
                  submitting
                }
                onClick={() => void handlePurchase()}
              >
                {submitting
                  ? 'Submitting...'
                  : 'Submit promotion request'}
              </button>
            </section>
          )}
        </>
      )}

      {!loading && verified && (
        <section>
          <h2 className="mb-4 text-xl font-medium">
            Your promotion history
          </h2>

          {promotions.length === 0 ? (
            <div className="rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] p-6 text-sm text-[#63564D]">
              You have not submitted any promotion requests yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#DED1C0] bg-[#FFFBF3]">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-[#F7F2E8] text-[#63564D]">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      Product
                    </th>

                    <th className="px-4 py-3 font-medium">
                      Package
                    </th>

                    <th className="px-4 py-3 font-medium">
                      Status
                    </th>

                    <th className="px-4 py-3 font-medium">
                      Payment
                    </th>

                    <th className="px-4 py-3 font-medium">
                      Dates
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#DED1C0]">
                  {promotions.map((promotion) => (
                    <tr key={promotion.id}>
                      <td className="px-4 py-4 font-medium">
                        {promotion.product?.title ??
                          `Product ${promotion.productId.slice(0, 8)}`}
                      </td>

                      <td className="px-4 py-4">
                        {promotion.package?.name ??
                          `Package ${promotion.packageId.slice(0, 8)}`}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs ${statusClass(
                            promotion.status,
                          )}`}
                        >
                          {readableStatus(promotion.status)}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        {promotion.payments?.length
                          ? promotion.payments
                              .map((payment) => payment.status)
                              .join(', ')
                          : 'Not available'}
                      </td>

                      <td className="px-4 py-4 text-xs text-[#63564D]">
                        <p>
                          Starts {formatDate(promotion.startsAt)}
                        </p>

                        <p>
                          Ends {formatDate(promotion.endsAt)}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  )
}