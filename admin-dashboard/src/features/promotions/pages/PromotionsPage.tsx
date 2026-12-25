import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError } from '../../../shared/http'
import { useSession } from '../../../shared/session'

import {
  createAdminPromotionPackage,
  getAdminPromotionPackages,
  getAdminPromotions,
  updateAdminPromotion,
  updateAdminPromotionPackage,
} from '../api'

import type {
  CreatePromotionPackageInput,
  PromotionPackage,
  PromotionReviewAction,
  StudentPromotion,
} from '../types'

const styles = new Proxy({} as Record<string, string>, {
  get: (_target, property) =>
    typeof property === 'string' ? property : '',
})

type Tab = 'requests' | 'packages'

type PackageForm = {
  name: string
  durationDays: string
  priceMinor: string
  currency: string
  placementRules: string
  active: boolean
}

const emptyPackageForm: PackageForm = {
  name: '',
  durationDays: '7',
  priceMinor: '',
  currency: 'ETB',
  placementRules: '{}',
  active: true,
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    return error.details.message
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.'
}

function humanize(value: string) {
  return value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/^./, character => character.toUpperCase())
}

function formatMoney(minor: string, currency: string) {
  try {
    const digits = new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2

    const scale = 10n ** BigInt(digits)
    const amount = BigInt(minor)
    const absolute = amount < 0n ? -amount : amount

    const whole = new Intl.NumberFormat('en').format(
      absolute / scale,
    )

    const fraction = digits
      ? `.${(absolute % scale).toString().padStart(digits, '0')}`
      : ''

    return `${currency} ${amount < 0n ? '-' : ''}${whole}${fraction}`
  } catch {
    return `${currency} ${minor} (minor units)`
  }
}

function formatDate(value: string | null | undefined) {
  if (!value) return 'Not scheduled'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
  }).format(date)
}

function Status({ value }: { value: string }) {
  return (
    <span
      className={styles.status}
      data-status={value}
    >
      {humanize(value)}
    </span>
  )
}

function latestPaymentStatus(promotion: StudentPromotion) {
  const payments = promotion.payments ?? []

  if (payments.some(payment => payment.status === 'SUCCEEDED')) {
    return 'SUCCEEDED'
  }

  if (payments.some(payment => payment.status === 'PENDING')) {
    return 'PENDING'
  }

  if (payments.some(payment => payment.status === 'FAILED')) {
    return 'FAILED'
  }

  if (payments.some(payment => payment.status === 'CANCELLED')) {
    return 'CANCELLED'
  }

  return 'NOT_RECORDED'
}

export function PromotionsPage() {
  const { session } = useSession()
  const token = session?.token

  const [tab, setTab] = useState<Tab>('requests')

  const [promotions, setPromotions] = useState<StudentPromotion[]>([])
  const [packages, setPackages] = useState<PromotionPackage[]>([])

  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const [actionId, setActionId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const [showPackageForm, setShowPackageForm] = useState(false)
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null)

  const [packageForm, setPackageForm] = useState<PackageForm>(
    emptyPackageForm,
  )

  const [savingPackage, setSavingPackage] = useState(false)

  /**
   * Load promotion requests and packages.
   */
  const loadData = useCallback(async () => {
    if (!token) {
      setLoading(false)
      setPageError(
        'Administrator session is unavailable. Sign in again.',
      )
      return
    }

    setLoading(true)
    setPageError(null)

    try {
      const [promotionResult, packageResult] = await Promise.all([
        getAdminPromotions(token),
        getAdminPromotionPackages(token),
      ])

      setPromotions(promotionResult.items ?? [])
      setPackages(packageResult.items ?? [])
    } catch (error) {
      setPageError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void loadData()
  }, [loadData])

  /**
   * Search promotion requests.
   */
  const filteredPromotions = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) {
      return promotions
    }

    return promotions.filter(item => [
      item.product?.title,
      item.product?.id,
      item.package?.name,
      item.status,
      item.id,
    ].some(value => value?.toLowerCase().includes(query)))
  }, [promotions, search])

  /**
   * Prepare the create-package form.
   */
  function startCreatePackage() {
    setEditingPackageId(null)
    setPackageForm(emptyPackageForm)
    setShowPackageForm(true)
    setFeedback(null)
  }

  /**
   * Prepare the edit-package form.
   */
  function startEditPackage(item: PromotionPackage) {
    setEditingPackageId(item.id)

    setPackageForm({
      name: item.name,
      durationDays: String(item.durationDays),
      priceMinor: item.priceMinor,
      currency: item.currency,
      placementRules: JSON.stringify(
        item.placementRules ?? {},
        null,
        2,
      ),
      active: item.active,
    })

    setShowPackageForm(true)
    setFeedback(null)
  }

  /**
   * Review a promotion.
   *
   * The backend remains responsible for verifying payment
   * and deciding whether a promotion can become active.
   */
  async function reviewPromotion(
    item: StudentPromotion,
    action: PromotionReviewAction,
  ) {
    if (!token) return

    const label = action === 'APPROVE' ? 'approve' : 'pause'

    const confirmed = window.confirm(
      `Are you sure you want to ${label} this promotion? ` +
      'The backend will enforce payment and campaign-state rules.',
    )

    if (!confirmed) return

    setActionId(item.id)
    setFeedback(null)

    try {
      await updateAdminPromotion(token, item.id, action)

      setFeedback(
        `Promotion ${label} request submitted successfully.`,
      )

      await loadData()
    } catch (error) {
      setFeedback(errorMessage(error))
    } finally {
      setActionId(null)
    }
  }

  /**
   * Create or update a promotion package.
   */
  async function savePackage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!token) return

    setSavingPackage(true)
    setFeedback(null)

    try {
      const durationDays = Number(packageForm.durationDays)
      const priceMinor = packageForm.priceMinor.trim()

      if (!Number.isInteger(durationDays) || durationDays < 1) {
        throw new Error(
          'Duration must be a positive whole number of days.',
        )
      }

      if (!/^\d+$/.test(priceMinor)) {
        throw new Error(
          'Price must be a non-negative integer in minor currency units.',
        )
      }

      let placementRules: Record<string, unknown>

      try {
        const parsed: unknown = JSON.parse(
          packageForm.placementRules,
        )

        if (
          !parsed ||
          typeof parsed !== 'object' ||
          Array.isArray(parsed)
        ) {
          throw new Error('Placement rules must be a JSON object.')
        }

        placementRules = parsed as Record<string, unknown>
      } catch {
        throw new Error(
          'Enter valid JSON object syntax for placement rules.',
        )
      }

      const input: CreatePromotionPackageInput = {
        name: packageForm.name.trim(),
        durationDays,
        priceMinor,
        currency: packageForm.currency.trim().toUpperCase(),
        placementRules,
        active: packageForm.active,
      }

      if (!input.name) {
        throw new Error('Package name is required.')
      }

      if (!/^[A-Z]{3}$/.test(input.currency)) {
        throw new Error(
          'Currency must be a three-letter ISO code, such as ETB.',
        )
      }

      if (editingPackageId) {
        await updateAdminPromotionPackage(
          token,
          editingPackageId,
          input,
        )

        setFeedback('Promotion package updated successfully.')
      } else {
        await createAdminPromotionPackage(token, input)

        setFeedback('Promotion package created successfully.')
      }

      setShowPackageForm(false)
      setPackageForm(emptyPackageForm)
      setEditingPackageId(null)

      await loadData()
    } catch (error) {
      setFeedback(errorMessage(error))
    } finally {
      setSavingPackage(false)
    }
  }

  /**
   * Protect the page from non-admin accounts.
   */
  if (!session || session.user.role !== 'SUPER_ADMIN') {
    return (
      <main className={styles.page}>
        <section className={styles.panel}>
          <h1>Student promotions</h1>

          <p role="alert">
            Super Administrator access is required to manage
            student promotions.
          </p>
        </section>
      </main>
    )
  }

  return (
    <main className={styles.page}>
      {/* Page header */}
      <header className={styles.header}>
        <div>
          <h1>Student promotions</h1>

          <p className={styles.subtitle}>
            Review student campaigns and manage promotion packages.
          </p>
        </div>

        <button
          type="button"
          className={styles.secondaryButton}
          onClick={() => void loadData()}
          disabled={loading}
        >
          {loading ? 'Refreshing…' : 'Refresh data'}
        </button>
      </header>

      {/* Tabs */}
      <div
        className={styles.tabs}
        role="tablist"
        aria-label="Promotion management sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'requests'}
          className={`${styles.tab} ${
            tab === 'requests' ? styles.activeTab : ''
          }`}
          onClick={() => setTab('requests')}
        >
          Promotion requests
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'packages'}
          className={`${styles.tab} ${
            tab === 'packages' ? styles.activeTab : ''
          }`}
          onClick={() => setTab('packages')}
        >
          Packages
        </button>
      </div>

      {/* Success and action feedback */}
      {feedback && (
        <p className={styles.feedback} role="status">
          {feedback}
        </p>
      )}

      {/* Error state */}
      {pageError && (
        <section className={styles.panel} role="alert">
          <p className={styles.error}>{pageError}</p>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => void loadData()}
          >
            Try again
          </button>
        </section>
      )}

      {/* Loading state */}
      {loading && !pageError && (
        <section className={styles.panel} role="status">
          <p>Loading promotion data…</p>
        </section>
      )}

      {/* Promotion requests */}
      {!loading && !pageError && tab === 'requests' && (
        <section className={styles.panel}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Submitted promotion requests</h2>

              <p className={styles.subtitle}>
                {filteredPromotions.length} of {promotions.length} campaigns
              </p>
            </div>
          </div>

          {/* Search */}
          <div className={styles.toolbar}>
            <label>
              Search campaigns

              <input
                className={`${styles.input} ${styles.search}`}
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Product, package or status"
              />
            </label>
          </div>

          {/* Empty state */}
          {filteredPromotions.length === 0 ? (
            <p className={styles.empty}>
              {promotions.length
                ? 'No campaigns match your search.'
                : 'There are no student promotion requests yet.'}
            </p>
          ) : (
            <div
              className={styles.tableWrap}
              role="region"
              aria-label="Student promotion requests"
              tabIndex={0}
            >
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">Package</th>
                    <th scope="col">Requested dates</th>
                    <th scope="col">Payment</th>
                    <th scope="col">Review status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPromotions.map(item => {
                    const paymentStatus = latestPaymentStatus(item)

                    const canApprove =
                      item.status === 'PENDING_APPROVAL' ||
                      item.status === 'AWAITING_PAYMENT'

                    const canPause =
                      item.status === 'ACTIVE' ||
                      item.status === 'SCHEDULED'

                    return (
                      <tr key={item.id}>
                        {/* Product */}
                        <td>
                          <span className={styles.productName}>
                            {item.product?.title ?? 'Product unavailable'}
                          </span>

                          <span className={styles.meta}>
                            ID: {item.product?.id ?? item.id}
                          </span>
                        </td>

                        {/* Package */}
                        <td>
                          {item.package?.name ?? 'Package unavailable'}

                          {item.package && (
                            <span className={styles.meta}>
                              {item.package.durationDays} days ·{' '}
                              {formatMoney(
                                item.package.priceMinor,
                                item.package.currency,
                              )}
                            </span>
                          )}
                        </td>

                        {/* Requested dates */}
                        <td>
                          <span>
                            Start: {formatDate(item.startsAt)}
                          </span>

                          <span className={styles.meta}>
                            End: {formatDate(item.endsAt)}
                          </span>
                        </td>

                        {/* Payment state */}
                        <td>
                          <div className={styles.paymentLine}>
                            <Status value={paymentStatus} />
                          </div>

                          <span className={styles.meta}>
                            Payment status is provider-controlled.
                          </span>
                        </td>

                        {/* Review status */}
                        <td>
                          <Status value={item.status} />
                        </td>

                        {/* Actions */}
                        <td>
                          <div className={styles.actions}>
                            {canApprove && (
                              <button
                                type="button"
                                className={styles.primaryButton}
                                disabled={actionId === item.id}
                                onClick={() =>
                                  void reviewPromotion(item, 'APPROVE')
                                }
                              >
                                {actionId === item.id
                                  ? 'Saving…'
                                  : 'Approve'}
                              </button>
                            )}

                            {canPause && (
                              <button
                                type="button"
                                className={styles.dangerButton}
                                disabled={actionId === item.id}
                                onClick={() =>
                                  void reviewPromotion(item, 'PAUSE')
                                }
                              >
                                Pause
                              </button>
                            )}

                            {!canApprove && !canPause && (
                              <span className={styles.meta}>
                                No action available
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Promotion packages */}
      {!loading && !pageError && tab === 'packages' && (
        <section className={styles.panel}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Promotion packages</h2>

              <p className={styles.subtitle}>
                Configure price, duration and placement rules.
              </p>
            </div>

            {!showPackageForm && (
              <button
                type="button"
                className={styles.primaryButton}
                onClick={startCreatePackage}
              >
                Create package
              </button>
            )}
          </div>

          {/* Create/edit package form */}
          {showPackageForm && (
            <form
              className={styles.card}
              onSubmit={event => void savePackage(event)}
            >
              <div className={styles.packageHeading}>
                <h3>
                  {editingPackageId
                    ? 'Edit package'
                    : 'New promotion package'}
                </h3>

                <span className={styles.meta}>
                  Prices use integer minor units.
                </span>
              </div>

              <div className={styles.formGrid}>
                <label>
                  Package name

                  <input
                    className={styles.input}
                    required
                    maxLength={80}
                    value={packageForm.name}
                    onChange={event =>
                      setPackageForm(current => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                  />
                </label>

                <label>
                  Duration (days)

                  <input
                    className={styles.input}
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={packageForm.durationDays}
                    onChange={event =>
                      setPackageForm(current => ({
                        ...current,
                        durationDays: event.target.value,
                      }))
                    }
                  />
                </label>

                <label>
                  Price (minor units)

                  <input
                    className={styles.input}
                    inputMode="numeric"
                    pattern="[0-9]+"
                    required
                    value={packageForm.priceMinor}
                    onChange={event =>
                      setPackageForm(current => ({
                        ...current,
                        priceMinor: event.target.value,
                      }))
                    }
                    placeholder="e.g. 50000"
                  />
                </label>

                <label>
                  Currency

                  <input
                    className={styles.input}
                    required
                    minLength={3}
                    maxLength={3}
                    value={packageForm.currency}
                    onChange={event =>
                      setPackageForm(current => ({
                        ...current,
                        currency: event.target.value,
                      }))
                    }
                  />
                </label>

                <label className={styles.fullWidth}>
                  Placement rules (JSON object)

                  <textarea
                    className={styles.textarea}
                    required
                    value={packageForm.placementRules}
                    onChange={event =>
                      setPackageForm(current => ({
                        ...current,
                        placementRules: event.target.value,
                      }))
                    }
                    spellCheck={false}
                  />
                </label>

                <label className={styles.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={packageForm.active}
                    onChange={event =>
                      setPackageForm(current => ({
                        ...current,
                        active: event.target.checked,
                      }))
                    }
                  />

                  Available to students
                </label>
              </div>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  disabled={savingPackage}
                  onClick={() => {
                    setShowPackageForm(false)
                    setEditingPackageId(null)
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={savingPackage}
                >
                  {savingPackage
                    ? 'Saving…'
                    : editingPackageId
                      ? 'Save changes'
                      : 'Create package'}
                </button>
              </div>
            </form>
          )}

          {/* Package empty state */}
          {packages.length === 0 ? (
            <p className={styles.empty}>
              No promotion packages have been configured.
            </p>
          ) : (
            <div className={styles.packageGrid}>
              {packages.map(item => (
                <article
                  className={styles.card}
                  key={item.id}
                >
                  <div className={styles.packageHeading}>
                    <h3>{item.name}</h3>

                    <Status
                      value={item.active ? 'ACTIVE' : 'PAUSED'}
                    />
                  </div>

                  <p className={styles.packagePrice}>
                    {formatMoney(item.priceMinor, item.currency)}
                  </p>

                  <p className={styles.muted}>
                    {item.durationDays} day
                    {item.durationDays === 1 ? '' : 's'}
                  </p>

                  <div>
                    <strong className={styles.meta}>
                      Placement rules
                    </strong>

                    <pre className={styles.ruleList}>
                      {JSON.stringify(
                        item.placementRules ?? {},
                        null,
                        2,
                      )}
                    </pre>
                  </div>

                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={() => startEditPackage(item)}
                    >
                      Edit package
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  )
}