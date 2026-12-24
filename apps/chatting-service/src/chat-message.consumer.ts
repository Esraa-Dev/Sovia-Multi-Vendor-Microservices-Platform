
import { kafka } from "@ecommerce/utils";
import prisma from "@ecommerce/prisma";
import redis from "@ecommerce/redis";

export interface BufferedMessage {
  conversationId: string;
  senderId: string;
  senderType: string;
  content?: string | null;
  attachments?: string[];
  createdAt: string;
}

const topic = "chat-new-message";
const groupId = "ChatMessageDbWriter";

const isValidId = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[a-f\d]{24}$/i.test(value);

const isValidMessage = (
  value: unknown
): value is BufferedMessage => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const message = value as BufferedMessage;

  if (
    !isValidId(message.conversationId) ||
    !isValidId(message.senderId)
  ) {
    return false;
  }

  if (
    message.senderType !== "user" &&
    message.senderType !== "seller"
  ) {
    return false;
  }

  if (
    message.content != null &&
    typeof message.content !== "string"
  ) {
    return false;
  }

  if (
    message.attachments !== undefined &&
    (!Array.isArray(message.attachments) ||
      message.attachments.length > 5 ||
      !message.attachments.every(
        (url) =>
          typeof url === "string" &&
          /^https:\/\//i.test(url)
      ))
  ) {
    return false;
  }

  const hasContent =
    typeof message.content === "string" &&
    message.content.trim().length > 0;

  const hasAttachments =
    Array.isArray(message.attachments) &&
    message.attachments.length > 0;

  if (!hasContent && !hasAttachments) {
    return false;
  }

  if (
    typeof message.createdAt !== "string" ||
    Number.isNaN(
      new Date(message.createdAt).getTime()
    )
  ) {
    return false;
  }

  return true;
};

async function incrementUnseenCount(
  receiverType: "seller" | "user",
  conversationId: string
) {
  const key =
    `unseen:${receiverType}:${conversationId}`;

  await redis.incr(key);
}

async function saveMessageToDatabase(
  message: BufferedMessage
) {
  const conversation =
    await prisma.conversationGroup.findUnique({
      where: {
        id: message.conversationId,
      },
      select: {
        id: true,
        participantIds: true,
      },
    });

  if (
    !conversation ||
    !conversation.participantIds.includes(
      message.senderId
    )
  ) {
    console.warn("Invalid conversation participant");
    return;
  }

  const participant =
    await prisma.participant.findFirst({
      where: {
        conversationId: message.conversationId,
        ...(message.senderType === "user"
          ? { userId: message.senderId }
          : { sellerId: message.senderId }),
      },
      select: {
        id: true,
      },
    });

  if (!participant) {
    console.warn("Invalid message sender");
    return;
  }

  const createdAt = new Date(message.createdAt);

  await prisma.$transaction(async (transaction) => {
    await transaction.message.create({
      data: {
        conversationId: message.conversationId,
        senderId: message.senderId,
        senderType: message.senderType,
        content: message.content ?? "",
        attachments: message.attachments ?? [],
        createdAt,
      },
    });

    await transaction.conversationGroup.update({
      where: {
        id: message.conversationId,
      },
      data: {
        updatedAt: new Date(),
      },
    });
  });

  const receiverType =
    message.senderType === "user"
      ? "seller"
      : "user";

  try {
    await incrementUnseenCount(
      receiverType,
      message.conversationId
    );
  } catch (error) {
    console.error(
      "Unable to update unread count:",
      error
    );
  }
}

export async function startConsumer() {
  const consumer = kafka.consumer({
    groupId,
  });

  await consumer.connect();

  await consumer.subscribe({
    topic,
    fromBeginning: false,
  });

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;

      let parsed: unknown;

      try {
        parsed = JSON.parse(
          message.value.toString()
        );
      } catch (error) {
        console.error(
          "Invalid Kafka message:",
          error
        );

        return;
      }

      if (!isValidMessage(parsed)) {
        console.warn(
          "Invalid chat message received"
        );

        return;
      }

      await saveMessageToDatabase(parsed);
    },
  });
}
