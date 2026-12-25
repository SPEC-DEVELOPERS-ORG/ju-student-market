
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import type { FormEvent } from 'react'

import { Link, useNavigate } from 'react-router-dom'

import { ApiError } from '../../../shared/http'
import { useSession } from '../../../shared/session'

import {
  createConversation,
  getConversations,
  getItems,
} from '../api'

import type { Conversation } from '../types'

function participantName(name?: string) {
  return name?.trim() || 'Student'
}

function otherParticipant(
  conversation: Conversation,
  currentUserId: string,
) {
  return conversation.participants.find(
    (person) => person.id !== currentUserId,
  )
}

function preview(conversation: Conversation) {
  const message =
    conversation.latestMessage ??
    conversation.lastMessage ??
    conversation.messages?.[0] ??
    null

  return message?.body?.trim() || 'No messages yet'
}

function formatTime(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function MessagesPage() {
  const { session } = useSession()
  const navigate = useNavigate()

  const [conversations, setConversations] =
    useState<Conversation[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [contextId, setContextId] = useState('')

  const [contextType, setContextType] =
    useState<'productId' | 'orderId'>('productId')

  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!session?.token) {
        setError('Sign in to view your messages.')
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      try {
        const result = await getConversations(
          session.token,
          signal,
        )

        setConversations(getItems(result))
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
            : 'Could not load conversations.',
        )
      } finally {
        setLoading(false)
      }
    },
    [session?.token],
  )

  useEffect(() => {
    const controller = new AbortController()

    void load(controller.signal)

    return () => controller.abort()
  }, [load])

  async function handleCreateConversation(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    const value = contextId.trim()

    if (!session?.token || !value || creating) {
      return
    }

    setCreating(true)
    setCreateError('')

    try {
      const input =
        contextType === 'productId'
          ? { productId: value }
          : { orderId: value }

      const created = await createConversation(
        session.token,
        input,
      )

      navigate(
        `/messages/${encodeURIComponent(created.id)}`,
      )
    } catch (cause) {
      setCreateError(
        cause instanceof ApiError
          ? cause.message
          : 'Could not start this conversation.',
      )
    } finally {
      setCreating(false)
    }
  }

  const sorted = useMemo(
    () =>
      [...conversations].sort((a, b) => {
        const aTime =
          a.latestMessage?.createdAt ?? a.createdAt

        const bTime =
          b.latestMessage?.createdAt ?? b.createdAt

        return (
          new Date(bTime).getTime() -
          new Date(aTime).getTime()
        )
      }),
    [conversations],
  )

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 text-[#080402] sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-[#63564D]">
            Your marketplace conversations
          </p>

          <h1 className="mt-1 text-3xl font-medium">
            Messages
          </h1>
        </div>

        <Link
          className="rounded-lg border border-[#DED1C0] bg-[#FFFBF3] px-4 py-2 text-sm font-medium hover:bg-[#F3DFD3]"
          to="/products"
        >
          Browse products
        </Link>
      </div>

      {session && (
        <form
          className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] p-4 sm:flex-row sm:items-end"
          onSubmit={handleCreateConversation}
        >
          <div className="sm:w-40">
            <label
              className="mb-1 block text-xs font-medium text-[#63564D]"
              htmlFor="context-type"
            >
              Start from
            </label>

            <select
              id="context-type"
              className="min-h-11 w-full rounded-lg border border-[#8C7766] bg-white px-3 text-sm"
              value={contextType}
              onChange={(event) =>
                setContextType(
                  event.target.value as 'productId' | 'orderId',
                )
              }
            >
              <option value="productId">Product ID</option>
              <option value="orderId">Order ID</option>
            </select>
          </div>

          <div className="min-w-0 flex-1">
            <label
              className="mb-1 block text-xs font-medium text-[#63564D]"
              htmlFor="conversation-context"
            >
              Context ID
            </label>

            <input
              id="conversation-context"
              className="min-h-11 w-full rounded-lg border border-[#8C7766] bg-white px-3 text-sm"
              value={contextId}
              onChange={(event) =>
                setContextId(event.target.value)
              }
              placeholder={
                contextType === 'productId'
                  ? 'Paste a product ID'
                  : 'Paste an order ID'
              }
              required
            />
          </div>

          <button
            className="min-h-11 rounded-lg bg-[#A53E1B] px-4 text-sm font-semibold text-white hover:bg-[#843213] disabled:opacity-50"
            type="submit"
            disabled={!contextId.trim() || creating}
          >
            {creating ? 'Starting…' : 'Start conversation'}
          </button>

          {createError && (
            <p
              className="text-sm text-red-800 sm:basis-full"
              role="alert"
            >
              {createError}
            </p>
          )}
        </form>
      )}

      <section
        className="overflow-hidden rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] shadow-sm"
        aria-label="Conversation inbox"
      >
        {loading && (
          <p
            className="p-6 text-sm text-[#63564D]"
            role="status"
          >
            Loading conversations…
          </p>
        )}

        {!loading && error && (
          <div className="p-6" role="alert">
            <p className="text-sm text-red-800">
              {error}
            </p>

            <button
              className="mt-3 rounded-lg bg-[#A53E1B] px-4 py-2 text-sm text-white hover:bg-[#843213]"
              onClick={() => void load()}
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && sorted.length === 0 && (
          <div className="px-6 py-16 text-center">
            <div
              className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-[#F3DFD3] text-2xl"
              aria-hidden="true"
            >
              ✉
            </div>

            <h2 className="text-xl font-medium">
              No conversations yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-[#63564D]">
              When you contact a seller or discuss an order,
              your conversations will appear here.
            </p>

            <Link
              className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-[#A53E1B] px-5 text-sm font-semibold text-white hover:bg-[#843213]"
              to="/products"
            >
              Explore listings
            </Link>
          </div>
        )}

        {!loading && !error && sorted.length > 0 && (
          <ul className="divide-y divide-[#DED1C0]">
            {sorted.map((conversation) => {
              const person = session?.user.id
                ? otherParticipant(
                    conversation,
                    session.user.id,
                  )
                : undefined

              const name =
                person?.name?.trim() ||
                person?.displayName?.trim() ||
                person?.fullName?.trim() ||
                'Student'

              const context = conversation.product?.title
                ? `Product · ${conversation.product.title}`
                : conversation.order?.id
                  ? `Order · ${conversation.order.id}`
                  : 'Private conversation'

              const unread = conversation.unreadCount ?? 0

              const latestMessageTime =
                conversation.latestMessage?.createdAt ??
                conversation.createdAt

              return (
                <li key={conversation.id}>
                  <Link
                    className="flex min-h-24 items-center gap-4 px-4 py-4 transition hover:bg-[#F7F2E8] sm:px-6"
                    to={`/messages/${encodeURIComponent(conversation.id)}`}
                  >
                    <div
                      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#F3DFD3] text-lg font-medium text-[#843213]"
                      aria-hidden="true"
                    >
                      {name
                        .slice(0, 1)
                        .toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <h2 className="truncate text-base font-medium">
                          {participantName(name)}
                        </h2>

                        <time
                          className="text-xs text-[#63564D]"
                          dateTime={latestMessageTime}
                        >
                          {formatTime(latestMessageTime)}
                        </time>
                      </div>

                      <p className="mt-0.5 truncate text-xs text-[#A53E1B]">
                        {context}
                      </p>

                      <p className="mt-1 truncate text-sm text-[#63564D]">
                        {preview(conversation)}
                      </p>
                    </div>

                    {unread > 0 && (
                      <span
                        className="flex min-w-6 items-center justify-center rounded-full bg-[#A53E1B] px-2 py-1 text-xs font-medium text-white"
                        aria-label={`${unread} unread messages`}
                      >
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </main>
  )
}
