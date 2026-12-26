import { createHmac, timingSafeEqual } from "node:crypto";

export type PaymentStatus = "pending" | "succeeded" | "failed";

export interface CreateIntentInput {
  idempotencyKey: string;
  amountMinor: number; // integer minor units, taken from the order snapshot
  currency: string;
}

export interface ProviderPayment {
  reference: string;
  amountMinor: number;
  currency: string;
  status: PaymentStatus;
}

export interface VerifiedEvent extends ProviderPayment {
  eventId: string; // store with a unique constraint to block replays
}

export interface PaymentProvider {
  createIntent(input: CreateIntentInput): Promise<ProviderPayment>;
  getStatus(reference: string): Promise<ProviderPayment | null>;
  /** Returns null if the signature or payload is invalid. */
  verifyWebhook(rawBody: Buffer, signature: string | undefined): VerifiedEvent | null;
}

/** In-memory double for local development and tests only. */
export class TestPaymentProvider implements PaymentProvider {
  private byKey = new Map<string, ProviderPayment>();

  constructor(private readonly secret: string) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("TestPaymentProvider cannot run in production");
    }
    if (!secret) throw new Error("Webhook secret is required");
  }

  async createIntent({ idempotencyKey, amountMinor, currency }: CreateIntentInput) {
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
      throw new Error("Invalid amount");
    }
    const existing = this.byKey.get(idempotencyKey);
    if (existing) {
      if (existing.amountMinor !== amountMinor || existing.currency !== currency) {
        throw new Error("Idempotency key reused with different values");
      }
      return { ...existing };
    }
    const payment: ProviderPayment = {
      reference: "test_" + idempotencyKey,
      amountMinor,
      currency,
      status: "pending",
    };
    this.byKey.set(idempotencyKey, payment);
    return { ...payment };
  }

  async getStatus(reference: string) {
    const found = [...this.byKey.values()].find((p) => p.reference === reference);
    return found ? { ...found } : null;
  }

  /** Test helper: simulates the provider settling a payment. */
  setStatus(reference: string, status: PaymentStatus) {
    for (const p of this.byKey.values()) {
      if (p.reference === reference) p.status = status
    }
  }

  sign(rawBody: Buffer): string {
    return createHmac("sha256", this.secret).update(rawBody).digest("hex");
  }

  verifyWebhook(rawBody: Buffer, signature: string | undefined): VerifiedEvent | null {
    if (!signature) return null;
    const expected = Buffer.from(this.sign(rawBody));
    const received = Buffer.from(signature);
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
      return null;
    }
    try {
      const e = JSON.parse(rawBody.toString("utf8"));
      const valid =
        typeof e?.eventId === "string" &&
        typeof e.reference === "string" &&
        typeof e.currency === "string" &&
        Number.isSafeInteger(e.amountMinor) &&
        e.amountMinor > 0 &&
        ["pending", "succeeded", "failed"].includes(e.status);
      return valid ? (e as VerifiedEvent) : null;
    } catch {
      return null;
    }
  }
}