import { ApiError } from "../../shared/http.js";

export interface CreateOrderInput {
  productId: string;
}

export interface SellerResponseInput {
  decision: "ACCEPT" | "DECLINE";
  reason?: string;
}

export interface OrderListQuery {
  page: number;
  limit: number;
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function invalid(fields: Record<string, string>): never {
  throw new ApiError(
    400,
    "VALIDATION_ERROR",
    "Please correct the highlighted fields.",
    fields,
  );
}

export function parseOrderId(value: string | undefined): string {
  if (!value || !uuidPattern.test(value))
    invalid({ orderId: "A valid order ID is required." });
  return value;
}

export function parseCreateOrder(body: unknown): CreateOrderInput {
  if (!body || typeof body !== "object" || Array.isArray(body))
    invalid({ body: "A JSON object is required." });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => key !== "productId"))
    invalid({ body: "Only productId is accepted." });
  if (
    typeof value.productId !== "string" ||
    !uuidPattern.test(value.productId)
  ) {
    invalid({ productId: "A valid product ID is required." });
  }
  return { productId: value.productId };
}

export function parseSellerResponse(body: unknown): SellerResponseInput {
  if (!body || typeof body !== "object" || Array.isArray(body))
    invalid({ body: "A JSON object is required." });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => !["decision", "reason"].includes(key))) {
    invalid({ body: "Only decision and reason are accepted." });
  }
  if (value.decision !== "ACCEPT" && value.decision !== "DECLINE") {
    invalid({ decision: "Choose ACCEPT or DECLINE." });
  }
  if (
    value.reason !== undefined &&
    (typeof value.reason !== "string" || value.reason.trim().length > 500)
  ) {
    invalid({ reason: "Reason must be 500 characters or fewer." });
  }
  if (
    value.decision === "DECLINE" &&
    typeof value.reason === "string" &&
    !value.reason.trim()
  ) {
    invalid({ reason: "Provide a reason when declining." });
  }
  return {
    decision: value.decision,
    reason: typeof value.reason === "string" ? value.reason.trim() : undefined,
  };
}

export function parseOrderListQuery(
  query: Record<string, unknown>,
): OrderListQuery {
  const pageRaw = query.page ?? "1";
  const limitRaw = query.limit ?? "20";
  const page = Number(pageRaw);
  const limit = Number(limitRaw);
  if (!Number.isInteger(page) || page < 1)
    invalid({ page: "Page must be a positive integer." });
  if (!Number.isInteger(limit) || limit < 1 || limit > 100)
    invalid({ limit: "Limit must be between 1 and 100." });
  return { page, limit };
}
