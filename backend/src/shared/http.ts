import type { ErrorRequestHandler, RequestHandler, Response } from 'express'

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message)
  }
}

export function sendData<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ data })
}

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new ApiError(404, 'NOT_FOUND', 'Resource not found.'))
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }

  if (error instanceof ApiError) {
    res.status(error.status).json({
      error: { code: error.code, message: error.message, fields: error.fields },
    })
    return
  }

  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'The request body is invalid JSON.' },
    })
    return
  }

  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.' },
  })
}
