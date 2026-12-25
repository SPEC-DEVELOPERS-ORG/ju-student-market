
import type { Prisma } from '../../generated/prisma/client.js';

import { getDb } from '../../shared/db.js';
import { ApiError } from '../../shared/http.js';

import { createNotification } from '../notifications/service.js';

import type {
  CreateConversationInput,
  CreateMessageInput,
} from './validation.js';

const participantSelect = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  lastReadAt: true,
} as const;

const conversationInclude = {
  participants: {
    select: participantSelect,
  },
  product: {
    select: {
      id: true,
      title: true,
      status: true,
    },
  },
  order: {
    select: {
      id: true,
      status: true,
      item: {
        select: {
          titleSnapshot: true,
        },
      },
    },
  },
  messages: {
    orderBy: {
      createdAt: 'desc',
    },
    take: 1,
    select: {
      id: true,
      body: true,
      senderId: true,
      createdAt: true,
    },
  },
} as const;

function formatParticipants<
  T extends {
    participants: Array<{
      user: {
        id: string;
        name: string;
        email: string;
      };
      lastReadAt: Date | null;
    }>;
  },
>(conversation: T) {
  return {
    ...conversation,
    participants: conversation.participants.map(
      ({ user, lastReadAt }) => ({
        ...user,
        lastReadAt,
      }),
    ),
  };
}

export async function listConversations(userId: string) {
  const db = getDb();

  const rows = await db.conversation.findMany({
    where: {
      participants: {
        some: { userId },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    include: conversationInclude,
  });

  return Promise.all(
    rows.map(async (row) => {
      const currentParticipant = row.participants.find(
        (participant) => participant.user.id === userId,
      );

      const unreadCount = await db.message.count({
        where: {
          conversationId: row.id,
          senderId: {
            not: userId,
          },
          createdAt: {
            gt: currentParticipant?.lastReadAt ?? new Date(0),
          },
        },
      });

      const { messages, ...conversation } = row;

      return {
        ...formatParticipants(conversation),
        latestMessage: messages[0] ?? null,
        unreadCount,
      };
    }),
  );
}

export async function createConversation(
  userId: string,
  input: CreateConversationInput,
) {
  const db = getDb();

  let otherId: string;

  if (input.orderId) {
    const order = await db.order.findUnique({
      where: {
        id: input.orderId,
      },
    });

    if (
      !order ||
      (order.buyerId !== userId && order.sellerId !== userId)
    ) {
      throw new ApiError(
        404,
        'CONTEXT_NOT_FOUND',
        'Eligible product or order context not found.',
      );
    }

    otherId =
      order.buyerId === userId
        ? order.sellerId
        : order.buyerId;
  } else {
    if (!input.productId) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'A product or order context is required.',
      );
    }

    const product = await db.product.findUnique({
      where: {
        id: input.productId,
      },
      select: {
        id: true,
        sellerId: true,
        status: true,
      },
    });

    if (
      !product ||
      product.status !== 'PUBLISHED' ||
      product.sellerId === userId
    ) {
      throw new ApiError(
        404,
        'PRODUCT_NOT_AVAILABLE',
        'Product is not available for messaging.',
      );
    }

    otherId = product.sellerId;

    if (
      input.participantId &&
      input.participantId !== otherId
    ) {
      throw new ApiError(
        400,
        'INVALID_PARTICIPANT',
        'Participant does not own this product.',
      );
    }
  }

  const existing = await db.conversation.findFirst({
    where: {
      productId: input.productId,
      orderId: input.orderId,
      AND: [
        {
          participants: {
            some: { userId },
          },
        },
        {
          participants: {
            some: { userId: otherId },
          },
        },
      ],
    },
    include: conversationInclude,
  });

  if (existing) {
    const { messages, ...conversation } = existing;

    return {
      ...formatParticipants(conversation),
      latestMessage: messages[0] ?? null,
    };
  }

  const conversation = await db.conversation.create({
    data: {
      productId: input.productId,
      orderId: input.orderId,
      participants: {
        create: [
          { userId },
          { userId: otherId },
        ],
      },
    },
    include: conversationInclude,
  });

  const { messages, ...conversationData } = conversation;

  return {
    ...formatParticipants(conversationData),
    latestMessage: messages[0] ?? null,
  };
}

export async function listMessages(
  conversationId: string,
  userId: string,
) {
  await requireParticipant(conversationId, userId);

  return getDb().message.findMany({
    where: {
      conversationId,
    },
    orderBy: [
      { createdAt: 'asc' },
      { id: 'asc' },
    ],
    include: {
      sender: {
        select: {
          id: true,
          name: true,
        },
      },
      attachments: {
        select: {
          id: true,
          mimeType: true,
          sizeBytes: true,
          createdAt: true,
        },
      },
    },
  });
}

async function requireParticipant(
  conversationId: string,
  userId: string,
) {
  const participant =
    await getDb().conversationParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId,
        },
      },
    });

  if (!participant) {
    throw new ApiError(
      404,
      'CONVERSATION_NOT_FOUND',
      'Conversation not found.',
    );
  }

  return participant;
}

export async function sendMessage(
  conversationId: string,
  userId: string,
  input: CreateMessageInput,
) {
  await requireParticipant(conversationId, userId);

  if (
    (input.attachments ?? []).some(
      (attachment) =>
        !attachment.storageKey.startsWith(
          `message-uploads/${userId}/`,
        ),
    )
  ) {
    throw new ApiError(
      403,
      'ATTACHMENT_ACCESS_DENIED',
      'Attachment does not belong to the authenticated student.',
    );
  }

  return getDb().$transaction(async (tx: Prisma.TransactionClient) => {
    const message = await tx.message.create({
      data: {
        conversationId,
        senderId: userId,
        body: input.body,
        attachments: {
          create: (input.attachments ?? []).map((attachment) => ({
            storageKey: attachment.storageKey,
            mimeType: attachment.mimeType,
            sizeBytes: BigInt(attachment.sizeBytes),
          })),
        },
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
          },
        },
        attachments: {
          select: {
            id: true,
            mimeType: true,
            sizeBytes: true,
            createdAt: true,
          },
        },
      },
    });

    const others = await tx.conversationParticipant.findMany({
      where: {
        conversationId,
        userId: {
          not: userId,
        },
      },
      select: {
        userId: true,
      },
    });

    for (const participant of others) {
      await createNotification(
        participant.userId,
        'MESSAGE',
        {
          conversationId,
          messageId: message.id,
        },
        tx,
      );
    }

    return message;
  });
}

export async function markConversationRead(
  conversationId: string,
  userId: string,
) {
  await requireParticipant(conversationId, userId);

  await getDb().conversationParticipant.update({
    where: {
      conversationId_userId: {
        conversationId,
        userId,
      },
    },
    data: {
      lastReadAt: new Date(),
    },
  });

  return {
    conversationId,
    read: true,
  };
}
