import { Router } from 'express'
import { requireAuth, requireVerifiedStudent } from '../../shared/auth.js'
import { getConversations, postConversation, getMessages, postMessage, readConversation } from './controller.js'
export const messagingRouter = Router()
messagingRouter.get('/conversations', requireAuth, requireVerifiedStudent, getConversations)
messagingRouter.post('/conversations', requireAuth, requireVerifiedStudent, postConversation)
messagingRouter.get('/conversations/:id/messages', requireAuth, requireVerifiedStudent, getMessages)
messagingRouter.post('/conversations/:id/messages', requireAuth, requireVerifiedStudent, postMessage)
messagingRouter.patch('/conversations/:id/read', requireAuth, requireVerifiedStudent, readConversation)
