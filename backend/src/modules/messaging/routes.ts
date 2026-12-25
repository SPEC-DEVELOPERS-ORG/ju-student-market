// @ts-ignore: Express types are resolved by the installed backend runtime dependencies.
import { Router, type RequestHandler } from 'express'
import { requireAuth, requireVerifiedStudent } from '../../shared/auth.js'
import { getConversations, postConversation, getMessages, postMessage, readConversation } from './controller.js'

export const messagingRouter = Router()

const expressHandler = (handler: unknown) => handler as RequestHandler

messagingRouter.get('/conversations', expressHandler(requireAuth), expressHandler(requireVerifiedStudent), expressHandler(getConversations))
messagingRouter.post('/conversations', expressHandler(requireAuth), expressHandler(requireVerifiedStudent), expressHandler(postConversation))
messagingRouter.get('/conversations/:id/messages', expressHandler(requireAuth), expressHandler(requireVerifiedStudent), expressHandler(getMessages))
messagingRouter.post('/conversations/:id/messages', expressHandler(requireAuth), expressHandler(requireVerifiedStudent), expressHandler(postMessage))
messagingRouter.patch('/conversations/:id/read', expressHandler(requireAuth), expressHandler(requireVerifiedStudent), expressHandler(readConversation))
