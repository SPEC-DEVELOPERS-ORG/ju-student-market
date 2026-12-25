import type { RequestHandler } from 'express';

import { getIdentity } from '../../shared/auth.js';
import { ApiError, sendData } from '../../shared/http.js';

import {
  adminPackages,
  adminPromotions,
  createPackage,
  listPackages,
  myPromotions,
  requestPromotion,
  reviewPromotion,
  updatePackage,
} from './service.js';

import {
  id,
  packageInput,
  packagePatchInput,
  promotionAction,
} from './validation.js';

export const getPackages: RequestHandler = async (_req, res) => {
  return sendData(res, await listPackages());
};

export const postPromotion: RequestHandler = async (req, res) => {
  const body = req.body as Record<string, unknown>;

  if (typeof body.packageId !== 'string') {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'A promotion package is required.'
    );
  }

  return sendData(
    res,
    await requestPromotion(
      getIdentity(res).userId,
      id(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id),
      id(body.packageId)
    ),
    201
  );
};

export const getMine: RequestHandler = async (_req, res) => {
  return sendData(
    res,
    await myPromotions(getIdentity(res).userId)
  );
};

export const getAdminPackages: RequestHandler = async (_req, res) => {
  return sendData(res, await adminPackages());
};

export const postAdminPackage: RequestHandler = async (req, res) => {
  return sendData(
    res,
    await createPackage(packageInput(req.body)),
    201
  );
};

export const patchAdminPackage: RequestHandler = async (req, res) => {
  return sendData(
    res,
    await updatePackage(
      id(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id),
      packagePatchInput(req.body)
    )
  );
};

export const getAdminPromotions: RequestHandler = async (_req, res) => {
  return sendData(res, await adminPromotions());
};

export const patchAdminPromotion: RequestHandler = async (req, res) => {
  return sendData(
    res,
    await reviewPromotion(
      id(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id),
      promotionAction(req.body),
      getIdentity(res).userId
    )
  );
};