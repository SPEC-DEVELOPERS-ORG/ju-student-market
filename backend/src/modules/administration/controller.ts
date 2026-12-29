import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { sendData } from '../../shared/http.js'
import { getAuditLogs, getDashboard, getReports, getSettings, updateSettings } from './service.js'
import { parseAuditQuery, parseDateRange, parseSettingsUpdate } from './validation.js'

export const dashboard: RequestHandler = async (req, res) => {
  sendData(res, await getDashboard(parseDateRange(req.query)))
}

export const reports: RequestHandler = async (req, res) => {
  sendData(res, await getReports(parseDateRange(req.query)))
}

export const auditLogs: RequestHandler = async (req, res) => {
  sendData(res, await getAuditLogs(parseAuditQuery(req.query)))
}

export const settings: RequestHandler = async (_req, res) => {
  sendData(res, await getSettings())
}

export const patchSettings: RequestHandler = async (req, res) => {
  const actorId = getIdentity(res).userId
  sendData(res, await updateSettings(parseSettingsUpdate(req.body), actorId))
}
