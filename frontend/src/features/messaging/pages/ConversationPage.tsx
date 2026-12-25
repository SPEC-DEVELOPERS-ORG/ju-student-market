
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import type { FormEvent } from 'react'

import {
  Link,
  useParams,
} from 'react-router-dom'

import { ApiError } from '../../../shared/http'
import { useSession } from '../../../shared/session'

import {
  getConversations,
  getItems,
  getMessages,
  markConversationRead,
  sendMessage,
} from '../api'

import type {
  Conversation,
  Message,
} from '../types'

function dateLabel(value: string) {
  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(date)
}

function getParticipantName(
  person?: {
    name?: string
    displayName?: string
    fullName?: string
  },
) {
  return (
    person?.name?.trim() ||
    person?.displayName?.trim() ||
    person?.fullName?.trim() ||
    'Student'
  )
}

function sortMessages(messages: Message[]) {
  return [...messages].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() -
      new Date(b.createdAt).getTime(),
  )
}

export function ConversationPage() {
  const { conversationId = '' } = useParams()
  const { session } = useSession()

  const [conversation, setConversation] =
    useState<Conversation | null>(null)

  const [messages, setMessages] =
    useState<Message[]>([])

  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)

  const [error, setError] = useState('')
  const [sendError, setSendError] = useState('')

  const bottomRef = useRef<HTMLDivElement>(null)

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!session?.token || !conversationId) {
        setError('Sign in to open this conversation.')
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      try {
        const [
          conversationResult,
          messageResult,
        ] = await Promise.all([
          getConversations(session.token, signal),
          getMessages(
            session.token,
            conversationId,
            signal,
          ),
        ])

        const found = getItems(
          conversationResult,
        ).find((item) => item.id === conversationId)

        if (!found) {
          setError(
            'This conversation is unavailable or you do not have access to it.',
          )
          return
        }

        const loadedMessages = sortMessages(
          getItems(messageResult),
        )

        setConversation(found)
        setMessages(loadedMessages)

        void markConversationRead(
          session.token,
          conversationId,
        ).catch(() => undefined)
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
            : 'Could not load this conversation.',
        )
      } finally {
        setLoading(false)
      }
    },
    [conversationId, session?.token],
  )

  useEffect(() => {
    const controller = new AbortController()

    void load(controller.signal)

    return () => controller.abort()
  }, [load])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
    })
  }, [messages.length])

  const otherPerson = useMemo(
    () =>
      conversation?.participants.find(
        (person) => person.id !== session?.user.id,
      ),
    [conversation, session?.user.id],
  )

  const participantName = getParticipantName(otherPerson)

  async function handleSend(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    const body = draft.trim()

    if (
      !body ||
      !session?.token ||
      !conversationId ||
      sending
    ) {
      return
    }

    setSending(true)
    setSendError('')

    try {
      const created = await sendMessage(
        session.token,
        conversationId,
        { body },
      )

      setMessages((current) =>
        sortMessages([
          ...current,
          created,
        ]),
      )

      setConversation((current) => {
        if (!current) {
          return current
        }

        return {
          ...current,
          latestMessage: created,
        }
      })

      setDraft('')

      void markConversationRead(
        session.token,
        conversationId,
      ).catch(() => undefined)
    } catch (cause) {
      setSendError(
        cause instanceof ApiError
          ? cause.message
          : 'Message could not be sent. Please try again.',
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-[75vh] w-full max-w-5xl flex-col px-4 py-6 text-[#080402] sm:px-6">
      <div className="mb-4">
        <Link
          className="text-sm text-[#A53E1B] hover:underline"
          to="/messages"
        >
          ← Back to messages
        </Link>
      </div>

      {loading && (
        <p
          className="rounded-xl border border-[#DED1C0] bg-[#FFFBF3] p-6 text-sm text-[#63564D]"
          role="status"
        >
          Loading conversation…
        </p>
      )}

      {!loading && error && (
        <div
          className="rounded-xl border border-[#DED1C0] bg-[#FFFBF3] p-6"
          role="alert"
        >
          <p className="text-sm text-red-800">
            {error}
          </p>

          <button
            className="mt-3 rounded-lg bg-[#A53E1B] px-4 py-2 text-sm text-white"
            onClick={() => void load()}
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && conversation && (
        <section className="flex min-h-[65vh] flex-1 flex-col overflow-hidden rounded-2xl border border-[#DED1C0] bg-[#FFFBF3] shadow-sm">
          <header className="flex items-center gap-3 border-b border-[#DED1C0] px-4 py-4 sm:px-6">
            <div
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#F3DFD3] font-medium text-[#843213]"
              aria-hidden="true"
            >
              {participantName.slice(0, 1).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-medium">
                {participantName}
              </h1>

              <p className="truncate text-xs text-[#63564D]">
                {conversation.product?.title
                  ? `About ${conversation.product.title}`
                  : conversation.order?.id
                    ? `Order ${conversation.order.id}`
                    : 'Private conversation'}
              </p>
            </div>
          </header>

          {conversation.product && (
            <div className="border-b border-[#DED1C0] bg-[#F7F2E8] px-4 py-3 text-sm sm:px-6">
              <span className="text-[#63564D]">
                Product context:{' '}
              </span>

              <span className="font-medium">
                {conversation.product.title}
              </span>
            </div>
          )}

          {conversation.order && (
            <div className="border-b border-[#DED1C0] bg-[#F7F2E8] px-4 py-3 text-sm sm:px-6">
              <span className="text-[#63564D]">
                Order context:{' '}
              </span>

              <span className="font-medium">
                {conversation.order.id}
              </span>

              {conversation.order.status && (
                <span className="ml-2 text-[#63564D]">
                  {conversation.order.status}
                </span>
              )}
            </div>
          )}

          <div
            className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6"
            aria-label="Message history"
            aria-live="polite"
          >
            {messages.length === 0 && (
              <p className="py-12 text-center text-sm text-[#63564D]">
                No messages in this conversation yet.
                Send a message to start.
              </p>
            )}

            {messages.map((message) => {
              const own =
                message.senderId === session?.user.id

              return (
                <div
                  key={message.id}
                  className={`flex ${
                    own ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <article
                    className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${
                      own
                        ? 'rounded-br-sm bg-[#A53E1B] text-white'
                        : 'rounded-bl-sm bg-[#F3DFD3] text-[#080402]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-sm">
                      {message.body}
                    </p>

                    {message.attachments?.length ? (
                      <ul className="mt-2 space-y-1 text-xs">
                        {message.attachments.map(
                          (attachment) => (
                            <li key={attachment.id}>
                              {attachment.url ? (
                                <a
                                  className="underline"
                                  href={attachment.url}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {attachment.fileName ??
                                    'Attachment'}
                                </a>
                              ) : (
                                <span>
                                  {attachment.fileName ??
                                    'Attachment'}{' '}
                                  (preview unavailable)
                                </span>
                              )}
                            </li>
                          ),
                        )}
                      </ul>
                    ) : null}

                    <time
                      className={`mt-2 block text-right text-[11px] ${
                        own
                          ? 'text-white/80'
                          : 'text-[#63564D]'
                      }`}
                      dateTime={message.createdAt}
                    >
                      {dateLabel(message.createdAt)}
                    </time>
                  </article>
                </div>
              )
            })}

            <div ref={bottomRef} />
          </div>

          <form
            className="border-t border-[#DED1C0] p-3 sm:p-4"
            onSubmit={handleSend}
          >
            {sendError && (
              <p
                className="mb-2 text-sm text-red-800"
                role="alert"
              >
                {sendError}
              </p>
            )}

            <label
              className="sr-only"
              htmlFor="message-body"
            >
              Write a message
            </label>

            <div className="flex items-end gap-2">
              <textarea
                id="message-body"
                className="min-h-12 max-h-36 min-w-0 flex-1 resize-y rounded-xl border border-[#8C7766] bg-white px-3 py-3 text-sm placeholder:text-[#63564D] focus:border-[#A53E1B] focus:outline-none"
                value={draft}
                onChange={(event) =>
                  setDraft(event.target.value)
                }
                placeholder="Write your message…"
                rows={1}
                maxLength={4000}
                disabled={sending}
              />

              <button
                className="min-h-12 rounded-xl bg-[#A53E1B] px-5 text-sm font-semibold text-white hover:bg-[#843213] disabled:cursor-not-allowed disabled:opacity-50"
                type="submit"
                disabled={!draft.trim() || sending}
              >
                {sending ? 'Sending…' : 'Send'}
              </button>
            </div>

            <p className="mt-2 text-xs text-[#63564D]">
              Keep conversations respectful and related to
              the listing or order.
            </p>
          </form>
        </section>
      )}
    </main>
  )
}
