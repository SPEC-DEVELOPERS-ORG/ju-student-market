
import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { sendData } from '../../shared/http.js'
import * as service from './service.js'
import {
  campaignAction,
  decisionValue,
  moneyMinor,
  objectBody,
  optionalString,
  positiveInteger,
  requiredString,
} from './validation.js'

export const getApplications: RequestHandler = async (_req, res) => {
  const identity = getIdentity(res)
  sendData(res, await service.getMyApplications(identity.userId))
}

export const postApplication: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const body = objectBody(req.body)

  const result = await service.submitBusinessApplication(identity.userId, {
    name: requiredString(body.name, 'name', 2, 120),
    category: requiredString(body.category, 'category', 2, 80),
    description: optionalString(body.description, 'description', 2000),
    location: optionalString(body.location, 'location', 200),
    evidenceStorageKey: optionalString(
      body.evidenceStorageKey,
      'evidenceStorageKey',
      500,
    ),
  })

  sendData(res, result, 201)
}

export const getPackages: RequestHandler = async (_req, res) => {
  sendData(res, await service.getActivePackages())
}

export const getAdvertisements: RequestHandler = async (_req, res) => {
  const result = await service.getMyAdvertisements(getIdentity(res).userId)
  sendData(res, result)
}

export const postAdvertisement: RequestHandler = async (req, res) => {
  const body = objectBody(req.body)

  const result = await service.createAdvertisement(
    getIdentity(res).userId,
    {
      packageId: requiredString(body.packageId, 'packageId', 1, 100),
      title: requiredString(body.title, 'title', 3, 120),
      content: requiredString(body.content, 'content', 10, 3000),
      mediaStorageKey: optionalString(body.mediaStorageKey, 'mediaStorageKey', 500),
    },
  )

  sendData(res, result, 201)
}

export const patchAdvertisement: RequestHandler = async (req, res) => {
  const body = objectBody(req.body)

  const result = await service.updateAdvertisement(
    getIdentity(res).userId,
    req.params.id,
    {
      title: body.title === undefined
        ? undefined
        : requiredString(body.title, 'title', 3, 120),
      content: body.content === undefined
        ? undefined
        : requiredString(body.content, 'content', 10, 3000),
      packageId: body.packageId === undefined
        ? undefined
        : requiredString(body.packageId, 'packageId', 1, 100),
    },
  )

  sendData(res, result)
}

export const getMetrics: RequestHandler = async (req, res) => {
  const result = await service.getCampaignMetrics(
    getIdentity(res).userId,
    req.params.id,
  )

  sendData(res, result)
}

export const getPublicAdvertisements: RequestHandler = async (_req, res) => {
  sendData(res, await service.getPublicAdvertisements())
}

export const getAdminBusinesses: RequestHandler = async (req, res) => {
  const status = typeof req.query.status === 'string'
    ? req.query.status
    : undefined

  sendData(res, await service.listAdminBusinesses(status))
}

export const patchAdminBusiness: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const body = objectBody(req.body)

  const result = await service.reviewBusiness(
    identity.userId,
    req.params.id,
    decisionValue(body.decision),
    optionalString(body.reason, 'reason', 1000),
  )

  sendData(res, result)
}

export const getAdminPackages: RequestHandler = async (_req, res) => {
  sendData(res, await service.listAdminPackages())
}

export const postAdminPackage: RequestHandler = async (req, res) => {
  const body = objectBody(req.body)

  const placementRules = body.placementRules === undefined
    ? {}
    : objectBody(body.placementRules)

  const result = await service.createAdminPackage({
    name: requiredString(body.name, 'name', 2, 100),
    durationDays: positiveInteger(body.durationDays, 'durationDays', 365),
    priceMinor: moneyMinor(body.priceMinor),
    currency: body.currency === undefined
      ? 'ETB'
      : requiredString(body.currency, 'currency', 3, 3).toUpperCase(),
    placementRules,
  })

  sendData(res, result, 201)
}

export const patchAdminPackage: RequestHandler = async (req, res) => {
  const body = objectBody(req.body)

  const result = await service.updateAdminPackage(req.params.id, {
    name: body.name === undefined
      ? undefined
      : requiredString(body.name, 'name', 2, 100),
    durationDays: body.durationDays === undefined
      ? undefined
      : positiveInteger(body.durationDays, 'durationDays', 365),
    priceMinor: body.priceMinor === undefined
      ? undefined
      : moneyMinor(body.priceMinor),
    currency: body.currency === undefined
      ? undefined
      : requiredString(body.currency, 'currency', 3, 3).toUpperCase(),
    placementRules: body.placementRules === undefined
      ? undefined
      : objectBody(body.placementRules),
    active: typeof body.active === 'boolean' ? body.active : undefined,
  })

  sendData(res, result)
}

export const getAdminAdvertisements: RequestHandler = async (req, res) => {
  const status = typeof req.query.status === 'string'
    ? req.query.status
    : undefined

  sendData(res, await service.listAdminAdvertisements(status))
}

export const patchAdminAdvertisement: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const body = objectBody(req.body)

  const result = await service.moderateAdvertisement(
    identity.userId,
    req.params.id,
    campaignAction(body.action),
    optionalString(body.reason, 'reason', 1000),
  )

  sendData(res, result)
}
