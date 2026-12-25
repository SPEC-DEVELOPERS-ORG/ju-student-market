import type { RouteObject } from 'react-router-dom'

import { ConversationPage } from './pages/ConversationPage'
import { MessagesPage } from './pages/MessagesPage'

export const messagingRoutes: RouteObject[] = [
  {
    path: '/messages',
    element: <MessagesPage />,
  },
  {
    path: '/messages/:conversationId',
    element: <ConversationPage />,
  },
]