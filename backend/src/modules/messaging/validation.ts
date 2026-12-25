// Implement request validation for the messaging module here.
import { ApiError } from '../../shared/http.js';

export interface CreateConversationInput {
  productId?: string;
  orderId?: string;
  participantId?: string;
}

export interface CreateMessageInput {
  body: string;
  attachments?: {
    storageKey: string;
    mimeType: string;
    sizeBytes: number;
  }[];
}

const uuid = /^[0-9a-f-]{36}$/i;

export function parseId(value: string) {
  if (!uuid.test(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid identifier.');
  }
  return value;
}

export function parseConversation(input: unknown): CreateConversationInput {
  if (!input || typeof input !== 'object') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid conversation details.');
  }

  const value = input as Record<string, unknown>;

  const productId =
    typeof value.productId === 'string' ? parseId(value.productId) : undefined;

  const orderId =
    typeof value.orderId === 'string' ? parseId(value.orderId) : undefined;

  const participantId =
    typeof value.participantId === 'string'
      ? parseId(value.participantId)
      : undefined;

  if ((!productId && !orderId) || (productId && orderId)) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Choose exactly one product or order context.'
    );
  }

  return { productId, orderId, participantId };
}

export function parseMessage(input: unknown): CreateMessageInput {
  if (!input || typeof input !== 'object') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid message.');
  }

  const value = input as Record<string, unknown>;
  const body = typeof value.body === 'string' ? value.body.trim() : '';
  const attachments = value.attachments === undefined ? [] : value.attachments;

  if (
    body.length > 4000 ||
    (!body && (!Array.isArray(attachments) || !attachments.length))
  ) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Message must contain text or an attachment.'
    );
  }

  if (!Array.isArray(attachments) || attachments.length > 5) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid attachments.');
  }

  const parsed = attachments.map((item: unknown) => {
    if (!item || typeof item !== 'object') {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid attachment.');
    }

    const a = item as Record<string, unknown>;

    const permittedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
    ];

    if (
      typeof a.storageKey !== 'string' ||
      a.storageKey.length < 12 ||
      a.storageKey.length > 200 ||
      typeof a.mimeType !== 'string' ||
      !permittedTypes.includes(a.mimeType) ||
      typeof a.sizeBytes !== 'number' ||
      !Number.isInteger(a.sizeBytes) ||
      a.sizeBytes < 1 ||
      a.sizeBytes > 5_000_000
    ) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Attachment metadata is not permitted.'
      );
    }

    return {
      storageKey: a.storageKey,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
    };
  });

  return { body, attachments: parsed };
}