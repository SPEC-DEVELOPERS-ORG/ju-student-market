import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../../../shared/session";
import { ApiError } from "../../../shared/http";
import { createOrder, listOrders } from "../api";
import type { OrderPage } from "../types";
import styles from "../orders.module.css";

function formatMoney(minor: string, currency: string) {
  const amount = Number(BigInt(minor)) / 100;
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(amount);
}

function readableStatus(status: string) {
  return status
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function OrdersPage() {
  const { session } = useSession();
  const [result, setResult] = useState<OrderPage | null>(null);
  const [productId, setProductId] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      if (!session) return;
      setLoading(true);
      setError(null);
      try {
        const data = await listOrders(session.token, 1, signal);
        if (!signal?.aborted) setResult(data);
      } catch (cause) {
        if (!signal?.aborted)
          setError(
            cause instanceof Error ? cause.message : "Unable to load orders.",
          );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [session],
  );

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await createOrder(productId.trim(), session.token);
      setProductId("");
      setNotice("Your request has been sent to the seller.");
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : cause instanceof Error
            ? cause.message
            : "Unable to submit the request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!session)
    return (
      <main className={styles.page}>
        <h1>My orders</h1>
        <section className={styles.panel}>
          <p>Sign in to view your purchases and sales.</p>
          <Link className={styles.link} to="/login">
            Sign in
          </Link>
        </section>
      </main>
    );

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <h1>My orders</h1>
          <p className={styles.muted}>
            Track product requests you have sent and received.
          </p>
        </div>
        <button
          className={styles.secondary}
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
        >
          Refresh
        </button>
      </header>

      {session.user.role === "STUDENT" &&
        session.user.verificationStatus === "VERIFIED" && (
          <section className={styles.panel}>
            <h2>Request a product</h2>
            <p className={styles.muted}>
              Enter the product ID from its listing. The seller and current
              price are always verified by the server.
            </p>
            <form className={styles.form} onSubmit={submitRequest}>
              <div className={styles.field}>
                <label htmlFor="productId">Product ID</label>
                <input
                  id="productId"
                  value={productId}
                  onChange={(event) => setProductId(event.target.value)}
                  placeholder="Product UUID"
                  required
                />
              </div>
              <button
                className={styles.primary}
                type="submit"
                disabled={submitting || !productId.trim()}
              >
                {submitting ? "Sending…" : "Send request"}
              </button>
            </form>
          </section>
        )}

      {notice && (
        <p className={styles.success} role="status">
          {notice}
        </p>
      )}
      {error && (
        <section className={styles.panel} role="alert">
          <p className={styles.error}>{error}</p>
          <button
            className={styles.secondary}
            onClick={() => void refresh()}
            type="button"
          >
            Try again
          </button>
        </section>
      )}
      {loading ? (
        <section className={styles.panel} role="status">
          Loading your orders…
        </section>
      ) : !error && !result?.items.length ? (
        <section className={styles.panel}>
          <h2>No orders yet</h2>
          <p className={styles.muted}>
            When you request a product or receive a request, it will appear
            here.
          </p>
        </section>
      ) : (
        <section className={styles.list} aria-label="Orders">
          {result?.items.map((order) => {
            const isBuyer = order.buyer.id === session.user.id;
            return (
              <article className={styles.orderCard} key={order.id}>
                <div>
                  <h3>{order.item?.title ?? order.product.title}</h3>
                  <p>
                    {isBuyer
                      ? `Seller: ${order.seller.name}`
                      : `Buyer: ${order.buyer.name}`}
                  </p>
                  <p>Requested {new Date(order.createdAt).toLocaleString()}</p>
                  <Link className={styles.link} to={`/orders/${order.id}`}>
                    View order details
                  </Link>
                </div>
                <div className={styles.orderMeta}>
                  <span className={styles.status}>
                    {readableStatus(order.status)}
                  </span>
                  <p>{formatMoney(order.amountMinor, order.currency)}</p>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
