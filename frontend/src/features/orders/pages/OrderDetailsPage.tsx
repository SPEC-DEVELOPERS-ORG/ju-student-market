import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useSession } from "../../../shared/session";
import { getOrder, respondToOrder } from "../api";
import type { Order } from "../types";
import styles from "../orders.module.css";

function formatMoney(minor: string, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(Number(BigInt(minor)) / 100);
}

function label(value: string) {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function OrderDetailsPage() {
  const { orderId } = useParams();
  const { session } = useSession();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      if (!session || !orderId) return;
      setLoading(true);
      setError(null);
      try {
        const data = await getOrder(orderId, session.token, signal);
        if (!signal?.aborted) setOrder(data);
      } catch (cause) {
        if (!signal?.aborted)
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load this order.",
          );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [orderId, session],
  );

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  async function decide(decision: "ACCEPT" | "DECLINE") {
    if (!session || !orderId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const treamedReason = reason.trim();
      const updated = await respondToOrder(
        orderId,
        {
          decision,
          ...(decision === "DECLINE" && treamedReason
            ? { reason: reason.trim() }
            : {}),
        },
        session.token,
      );
      setOrder(updated);
      setReason("");
      setNotice(
        decision === "ACCEPT"
          ? "Request accepted. The product is now reserved."
          : "Request declined.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to update this order.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!session)
    return (
      <main className={styles.page}>
        <h1>Order details</h1>
        <p>Sign in to view this order.</p>
        <Link to="/login">Sign in</Link>
      </main>
    );
  if (loading)
    return (
      <main className={styles.page}>
        <section className={styles.panel} role="status">
          Loading order…
        </section>
      </main>
    );
  if (error && !order)
    return (
      <main className={styles.page}>
        <section className={styles.panel} role="alert">
          <p className={styles.error}>{error}</p>
          <Link to="/orders">Back to orders</Link>
        </section>
      </main>
    );
  if (!order) return null;

  const isSeller = order.seller.id === session.user.id;
  const isBuyer = order.buyer.id === session.user.id;
  const canRespond = isSeller && order.status === "REQUESTED";

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <h1>Order details</h1>
          <p className={styles.muted}>Order #{order.id}</p>
        </div>
        <Link to="/orders">Back to orders</Link>
      </header>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className={styles.success} role="status">
          {notice}
        </p>
      )}
      <section className={styles.panel}>
        <div className={styles.heading}>
          <div>
            <h2>{order.item?.title ?? order.product.title}</h2>
            <p className={styles.muted}>
              Product condition:{" "}
              {label(order.item?.condition ?? order.product.condition)}
            </p>
          </div>
          <span className={styles.status}>{label(order.status)}</span>
        </div>
        <h2>{formatMoney(order.amountMinor, order.currency)}</h2>
        <p>Buyer: {order.buyer.name}</p>
        <p>Seller: {order.seller.name}</p>
        <p className={styles.muted}>
          Requested {new Date(order.createdAt).toLocaleString()}
        </p>
        {canRespond && (
          <div className={styles.actions}>
            <button
              className={styles.primary}
              type="button"
              disabled={busy}
              onClick={() => void decide("ACCEPT")}
            >
              {busy ? "Saving…" : "Accept and reserve"}
            </button>
          </div>
        )}
        {canRespond && (
          <form
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              void decide("DECLINE");
            }}
            className={styles.form}
          >
            <div className={styles.field}>
              <label htmlFor="declineReason">Reason for declining</label>
              <input
                id="declineReason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={500}
                placeholder="Optional explanation"
              />
            </div>
            <button className={styles.danger} type="submit" disabled={busy}>
              Decline request
            </button>
          </form>
        )}
        {isBuyer && order.status === "REQUESTED" && (
          <p className={styles.muted}>Waiting for the seller to respond.</p>
        )}
        {order.status === "AWAITING_PAYMENT" && (
          <p className={styles.muted}>
            The seller accepted and reserved this product. Payment integration
            is handled by the payments feature.
          </p>
        )}
      </section>
      <section className={styles.panel}>
        <h2>Order history</h2>
        <ol className={styles.history}>
          {order.statusHistory.map((entry) => (
            <li key={entry.id}>
              <strong>{label(entry.newStatus)}</strong>
              <p>{entry.reason ?? "Status updated."}</p>
              <p className={styles.muted}>
                {entry.actor?.name ?? "System"} ·{" "}
                {new Date(entry.createdAt).toLocaleString()}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
