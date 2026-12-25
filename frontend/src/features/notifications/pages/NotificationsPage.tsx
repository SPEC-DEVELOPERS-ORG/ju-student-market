import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { ApiError } from '../../../shared/http'
import { useSession } from '../../../shared/session'

import {
  getNotificationItems,
  getNotifications,
  markNotificationRead,
} from '../api'

import type { NotificationRecord } from '../types'

function payloadText(
  payload: Record<string, unknown>,
  keys: string[],
) {
  for (const key of keys) {
    const value = payload[key]

    if (typeof value === 'string' && value.trim()) {
      return value
    }
  }

  return ''
}

function safeTarget(value: unknown) {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    value.includes('://')
  ) {
    return null
  }

  return value
}

function notificationTarget(item: NotificationRecord) {
  return safeTarget(
    item.payload.href ??
    item.payload.path ??
    item.payload.target,
  )
}

function formatDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function NotificationsPage() {
  const { session } = useSession()
  const navigate = useNavigate()

  const [items, setItems] = useState<NotificationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!session?.token) {
      setItems([])
      setError('Sign in to view your notifications.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await getNotifications(
        session.token,
        signal,
      )

      setItems(getNotificationItems(result))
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
          : 'Could not load notifications.',
      )
    } finally {
      setLoading(false)
    }
  }, [session?.token])

  useEffect(() => {
    const controller = new AbortController()

    void load(controller.signal)

    return () => controller.abort()
  }, [load])

  const unreadCount = useMemo(
    () => items.filter((item) => !item.readAt).length,
    [items],
  )

  async function openNotification(item: NotificationRecord) {
    if (!session?.token || updatingId) {
      return
    }

    setUpdatingId(item.id)
    setError('')

    try {
      if (!item.readAt) {
        await markNotificationRead(
          session.token,
          item.id,
        )

        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  readAt: new Date().toISOString(),
                }
              : entry,
          ),
        )
      }

      const target = notificationTarget(item)

      if (target) {
        navigate(target)
      }
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Could not update this notification.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 text-[#080402] sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-[#63564D]">
            Updates about your marketplace activity
          </p>

          <h1 className="mt-1 text-3xl font-medium">
            Notifications
          </h1>
        </div>

        {!loading && !error && (
          <p className="text-sm text-[#63564D]">
            {unreadCount} unread
          </p>
        )}
      </div>

      {!session && !loading && (
        <section className="rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] p-6">
          <p className="text-sm text-[#63564D]">
            Sign in to view your notifications.
          </p>

          <Link
            to="/login"
            className="mt-3 inline-block text-sm font-medium text-[#A53E1B] underline"
          >
            Sign in
          </Link>
        </section>
      )}

      {loading && (
        <div
          className="rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] p-6 text-sm text-[#63564D]"
          role="status"
        >
          Loading notifications...
        </div>
      )}

      {!loading && error && (
        <div
          className="rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] p-6"
          role="alert"
        >
          <p className="text-sm text-red-800">
            {error}
          </p>

          {session && (
            <button
              className="mt-3 rounded-lg bg-[#A53E1B] px-4 py-2 text-sm text-white hover:bg-[#843213]"
              onClick={() => void load()}
            >
              Try again
            </button>
          )}
        </div>
      )}

      {!loading && !error && session && items.length === 0 && (
        <div className="rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] px-6 py-16 text-center">
          <div
            className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-[#F3DFD3] text-2xl"
            aria-hidden="true"
          >
            ♧
          </div>

          <h2 className="text-xl font-medium">
            You’re all caught up
          </h2>

          <p className="mt-2 text-sm text-[#63564D]">
            New updates will appear here when there is activity on your account.
          </p>

          <Link
            className="mt-5 inline-flex min-h-11 items-center rounded-lg border border-[#DED1C0] px-4 text-sm hover:bg-[#F7F2E8]"
            to="/products"
          >
            Browse products
          </Link>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <ul className="overflow-hidden rounded-2xl border border-[#DED1C0] bg-[#FFFBF3]">
          {items.map((item) => {
            const title = payloadText(
              item.payload,
              ['title', 'heading'],
            )

            const description = payloadText(
              item.payload,
              ['description', 'message', 'body'],
            )

            const target = notificationTarget(item)
            const isRead = Boolean(item.readAt)

            return (
              <li
                key={item.id}
                className={`border-b border-[#DED1C0] last:border-b-0 ${
                  isRead ? '' : 'bg-[#F3DFD3]/40'
                }`}
              >
                <div className="flex items-start gap-3 px-4 py-4 sm:px-6">
                  <span
                    className={`mt-1 size-2.5 shrink-0 rounded-full ${
                      isRead
                        ? 'bg-[#DED1C0]'
                        : 'bg-[#A53E1B]'
                    }`}
                    aria-label={isRead ? 'Read' : 'Unread'}
                  />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium uppercase tracking-wide text-[#A53E1B]">
                      {item.type.replaceAll('_', ' ')}
                    </p>

                    <h2 className="mt-1 text-base font-medium">
                      {title || item.type.replaceAll('_', ' ')}
                    </h2>

                    {description && (
                      <p className="mt-1 whitespace-pre-wrap text-sm text-[#63564D]">
                        {description}
                      </p>
                    )}

                    <time
                      className="mt-2 block text-xs text-[#63564D]"
                      dateTime={item.createdAt}
                    >
                      {formatDate(item.createdAt)}
                    </time>

                    {target && (
                      <button
                        className="mt-3 text-sm font-medium text-[#A53E1B] underline underline-offset-4 hover:text-[#843213] disabled:opacity-50"
                        disabled={updatingId === item.id}
                        onClick={() => void openNotification(item)}
                      >
                        {updatingId === item.id
                          ? 'Opening...'
                          : 'View update'}
                      </button>
                    )}
                  </div>

                  {!isRead && (
                    <button
                      className="shrink-0 rounded-lg border border-[#DED1C0] px-3 py-2 text-xs text-[#63564D] hover:bg-white disabled:opacity-50"
                      disabled={updatingId === item.id}
                      onClick={() => void openNotification(item)}
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}