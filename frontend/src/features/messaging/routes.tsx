import type { RouteObject } from 'react-router-dom'
import { MessagesPage } from './pages/MessagesPage'
import { ConversationPage } from './pages/ConversationPage'

export const messagingRoutes: RouteObject[] = [
  { path: '/messages', element: <MessagesPage /> },
  { path: '/messages/:conversationId', element: <ConversationPage /> },
]
