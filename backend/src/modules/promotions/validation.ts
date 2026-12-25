import type { Prisma } from '../../generated/prisma/client.js';
import { ApiError } from '../../shared/http.js';

const uuid = /^[0-9a-f-]{36}$/i;

export function id(value: string) {
  if (!uuid.test(value)) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Invalid identifier.'
    );
  }

  return value;
}

export function packageInput(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid package.');
  }

  const v = input as Record<string, unknown>;

  const name =
    typeof v.name === 'string' ? v.name.trim() : '';

  const durationDays = Number(v.durationDays);

  const priceMinor =
    typeof v.priceMinor === 'string'
      ? v.priceMinor
      : String(v.priceMinor ?? '');

  if (
    name.length < 3 ||
    name.length > 80 ||
    !Number.isInteger(durationDays) ||
    durationDays < 1 ||
    durationDays > 365 ||
    !/^\d{1,14}$/.test(priceMinor) ||
    BigInt(priceMinor) < 1n
  ) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Provide a valid name, duration and positive price.'
    );
  }

  return {
    name,
    durationDays,
    priceMinor: BigInt(priceMinor),

    currency:
      typeof v.currency === 'string' &&
      /^[A-Z]{3}$/.test(v.currency)
        ? v.currency
        : 'ETB',

    placementRules:
      v.placementRules &&
      typeof v.placementRules === 'object'
        ? (v.placementRules as Prisma.InputJsonValue)
        : {},

    active:
      typeof v.active === 'boolean'
        ? v.active
        : true,
  };
}

export function promotionAction(input: unknown) {
  if (
    !input ||
    typeof input !== 'object' ||
    typeof (input as Record<string, unknown>).action !== 'string'
  ) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'An action is required.'
    );
  }

  const action = (input as { action: string }).action;

  if (!['approve', 'reject', 'pause'].includes(action)) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Unsupported promotion action.'
    );
  }

  return {
    action,

    reason:
      typeof (input as Record<string, unknown>).reason === 'string'
        ? (input as { reason: string }).reason.slice(0, 500)
        : undefined,
  };
}

export function packagePatchInput(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Invalid package update.'
    );
  }

  const v = input as Record<string, unknown>;

  const result: Record<string, unknown> = {};

  if (v.name !== undefined) {
    if (
      typeof v.name !== 'string' ||
      v.name.trim().length < 3 ||
      v.name.trim().length > 80
    ) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Package name must contain 3–80 characters.'
      );
    }

    result.name = v.name.trim();
  }

  if (v.durationDays !== undefined) {
    if (
      typeof v.durationDays !== 'number' ||
      !Number.isInteger(v.durationDays) ||
      v.durationDays < 1 ||
      v.durationDays > 365
    ) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Duration must be 1–365 days.'
      );
    }

    result.durationDays = v.durationDays;
  }

  if (v.priceMinor !== undefined) {
    if (
      !/^\d{1,14}$/.test(String(v.priceMinor)) ||
      BigInt(String(v.priceMinor)) < 1n
    ) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Price must be a positive minor-unit amount.'
      );
    }

    result.priceMinor = BigInt(String(v.priceMinor));
  }

  if (v.currency !== undefined) {
    if (
      typeof v.currency !== 'string' ||
      !/^[A-Z]{3}$/.test(v.currency)
    ) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Currency must be a three-letter code.'
      );
    }

    result.currency = v.currency;
  }

  if (v.active !== undefined) {
    if (typeof v.active !== 'boolean') {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Active must be a boolean.'
      );
    }

    result.active = v.active;
  }

  if (v.placementRules !== undefined) {
    if (
      !v.placementRules ||
      typeof v.placementRules !== 'object' ||
      Array.isArray(v.placementRules)
    ) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Placement rules must be an object.'
      );
    }

    result.placementRules =
      v.placementRules as Prisma.InputJsonValue;
  }

  if (!Object.keys(result).length) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Provide at least one package field to update.'
    );
  }

  return result as Partial<ReturnType<typeof packageInput>>;
}