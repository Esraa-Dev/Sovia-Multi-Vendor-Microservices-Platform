
import { Request, Response, NextFunction } from "express";
import { randomUUID } from "crypto";
import ImageKit from "@imagekit/nodejs";
import prisma from "@ecommerce/prisma";
import redis from "@ecommerce/redis";

import {
  ValidationError,
  NotFoundError,
  AuthError,
} from "@ecommerce/error-handler";

import {
  getUnseenCount,
  clearUnseenCount,
} from "../utils/message.redis";

const PAGE_SIZE = 10;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const isValidId = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[a-f\d]{24}$/i.test(value);

const getPage = (value: unknown) => {
  const page = Number(value);

  return Number.isSafeInteger(page) && page > 0
    ? Math.min(page, 10000)
    : 1;
};

const getImageExtension = (buffer: Buffer) => {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "jpg";
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
      ])
    )
  ) {
    return "png";
  }

  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }

  if (
    buffer.length >= 6 &&
    ["GIF87a", "GIF89a"].includes(
      buffer.toString("ascii", 0, 6)
    )
  ) {
    return "gif";
  }

  return null;
};

export const uploadChatAttachment = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const accountId =
      req.user?.id || req.seller?.id;

    if (!accountId) {
      return next(
        new AuthError("Please login first")
      );
    }

    const { file } = req.body ?? {};

    if (
      typeof file !== "string" ||
      !file.trim()
    ) {
      return next(
        new ValidationError("Image is required")
      );
    }

    const imageMatch = file.match(
      /^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/i
    );

    if (!imageMatch) {
      return next(
        new ValidationError(
          "Invalid or unsupported image format"
        )
      );
    }

    const base64Data = imageMatch[2];

    if (
      base64Data.length >
      Math.ceil(MAX_IMAGE_SIZE / 3) * 4
    ) {
      return next(
        new ValidationError(
          "Image size must not exceed 5 MB"
        )
      );
    }

    const imageBuffer = Buffer.from(
      base64Data,
      "base64"
    );

    if (
      !imageBuffer.length ||
      imageBuffer.length > MAX_IMAGE_SIZE
    ) {
      return next(
        new ValidationError(
          "Invalid image size"
        )
      );
    }

    const extension =
      getImageExtension(imageBuffer);

    const expectedExtension =
      imageMatch[1].toLowerCase() === "jpeg"
        ? "jpg"
        : imageMatch[1].toLowerCase();

    if (
      !extension ||
      extension !== expectedExtension
    ) {
      return next(
        new ValidationError(
          "Invalid image content"
        )
      );
    }

    const privateKey =
      process.env.IMAGEKIT_PRIVATE_KEY;

    if (!privateKey) {
      return res.status(503).json({
        success: false,
        message:
          "Image upload service is unavailable",
      });
    }

    const imagekit = new ImageKit({
      privateKey,
    });

    const uploadedImage =
      await imagekit.files.upload({
        file,
        fileName: `${randomUUID()}.${extension}`,
        folder: "/chat-attachments",
      });

    if (!uploadedImage.url) {
      return res.status(502).json({
        success: false,
        message: "Image upload failed",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Image uploaded successfully",
      url: uploadedImage.url,
      fileId: uploadedImage.fileId,
    });
  } catch (error) {
    console.error(
      "Chat attachment upload error:",
      error
    );

    return res.status(502).json({
      success: false,
      message:
        "Unable to upload image. Please try again.",
    });
  }
};

export const newConversation = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;

    const {
      shopId,
      sellerId: bodySellerId,
    } = req.body ?? {};

    if (!userId) {
      return next(
        new AuthError("Please login first")
      );
    }

    if (!shopId && !bodySellerId) {
      return next(
        new ValidationError(
          "Shop ID or Seller ID is required"
        )
      );
    }

    let sellerId = bodySellerId;

    if (shopId) {
      if (!isValidId(shopId)) {
        return next(
          new ValidationError("Invalid shop ID")
        );
      }

      const shop = await prisma.shop.findUnique({
        where: {
          id: shopId,
        },

        select: {
          sellerId: true,
        },
      });

      if (!shop) {
        return next(
          new NotFoundError("Shop not found")
        );
      }

      sellerId = shop.sellerId;
    }

    if (!isValidId(sellerId)) {
      return next(
        new ValidationError("Invalid seller ID")
      );
    }

    if (userId === sellerId) {
      return next(
        new ValidationError(
          "You cannot create a conversation with yourself"
        )
      );
    }

    const seller = await prisma.seller.findUnique({
      where: {
        id: sellerId,
      },

      select: {
        id: true,
      },
    });

    if (!seller) {
      return next(
        new NotFoundError("Seller not found")
      );
    }

    const existingConversation =
      await prisma.conversationGroup.findFirst({
        where: {
          isGroup: false,

          participantIds: {
            hasEvery: [userId, sellerId],
          },
        },
      });

    if (existingConversation) {
      return res.status(200).json({
        success: true,
        conversation: existingConversation,
        isNew: false,
      });
    }

    const conversation = await prisma.$transaction(
      async (transaction) => {
        const createdConversation =
          await transaction.conversationGroup.create({
            data: {
              isGroup: false,
              creatorId: userId,
              participantIds: [
                userId,
                sellerId,
              ],
            },
          });

        await transaction.participant.createMany({
          data: [
            {
              conversationId:
                createdConversation.id,
              userId,
            },
            {
              conversationId:
                createdConversation.id,
              sellerId,
            },
          ],
        });

        return createdConversation;
      }
    );

    return res.status(201).json({
      success: true,
      conversation,
      isNew: true,
    });
  } catch (error) {
    return next(error);
  }
};

export const getUserConversations = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return next(
        new AuthError("Please login first")
      );
    }

    const conversations =
      await prisma.conversationGroup.findMany({
        where: {
          participantIds: {
            has: userId,
          },
        },

        orderBy: {
          updatedAt: "desc",
        },
      });

    const responseData = await Promise.all(
      conversations.map(async (conversation) => {
        const sellerParticipant =
          await prisma.participant.findFirst({
            where: {
              conversationId: conversation.id,

              sellerId: {
                not: null,
              },
            },

            select: {
              sellerId: true,
            },
          });

        const sellerId =
          sellerParticipant?.sellerId;

        const [
          seller,
          message,
          onlineStatus,
          unreadCount,
        ] = await Promise.all([
          sellerId
            ? prisma.seller.findUnique({
                where: {
                  id: sellerId,
                },

                select: {
                  id: true,
                  name: true,

                  shop: {
                    select: {
                      name: true,
                      avatar: true,
                    },
                  },
                },
              })
            : Promise.resolve(null),

          prisma.message.findFirst({
            where: {
              conversationId: conversation.id,
            },

            orderBy: {
              createdAt: "desc",
            },
          }),

          sellerId
            ? redis.get(
                `online_seller_${sellerId}`
              )
            : Promise.resolve(null),

          getUnseenCount(
            "user",
            conversation.id
          ),
        ]);

        return {
          conversationId: conversation.id,
          sellerId: seller?.id ?? sellerId,
          name:
            seller?.shop?.name ??
            seller?.name ??
            "Seller",

          isOnline: Boolean(onlineStatus),

          avatar:
            seller?.shop?.avatar ?? null,

          lastMessage: message
            ? {
                ...message,
                attachments:
                  message.attachments ?? [],
              }
            : null,

          lastMessageAt:
            message?.createdAt ?? null,

          unreadCount:
            Number(unreadCount) || 0,
        };
      })
    );

    return res.status(200).json({
      success: true,
      conversations: responseData,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSellerConversations = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const sellerId = req.seller?.id;

    if (!sellerId) {
      return next(
        new AuthError("Please login first")
      );
    }

    const conversations =
      await prisma.conversationGroup.findMany({
        where: {
          participantIds: {
            has: sellerId,
          },
        },

        orderBy: {
          updatedAt: "desc",
        },
      });

    const responseData = await Promise.all(
      conversations.map(async (conversation) => {
        const userParticipant =
          await prisma.participant.findFirst({
            where: {
              conversationId: conversation.id,

              userId: {
                not: null,
              },
            },

            select: {
              userId: true,
            },
          });

        const userId =
          userParticipant?.userId;

        const [
          user,
          message,
          onlineStatus,
          unreadCount,
        ] = await Promise.all([
          userId
            ? prisma.user.findUnique({
                where: {
                  id: userId,
                },

                select: {
                  id: true,
                  name: true,
                  avatar: true,
                },
              })
            : Promise.resolve(null),

          prisma.message.findFirst({
            where: {
              conversationId: conversation.id,
            },

            orderBy: {
              createdAt: "desc",
            },
          }),

          userId
            ? redis.get(
                `online_user_${userId}`
              )
            : Promise.resolve(null),

          getUnseenCount(
            "seller",
            conversation.id
          ),
        ]);

        return {
          id: conversation.id,
          conversationId: conversation.id,
          userId: user?.id ?? userId,
          name: user?.name ?? "Customer",
          avatar: user?.avatar ?? null,

          isOnline: Boolean(onlineStatus),

          lastMessage: message
            ? {
                ...message,
                attachments:
                  message.attachments ?? [],
              }
            : null,

          lastMessageAt:
            message?.createdAt ?? null,

          unreadCount:
            Number(unreadCount) || 0,
        };
      })
    );

    return res.status(200).json({
      success: true,
      conversations: responseData,
    });
  } catch (error) {
    return next(error);
  }
};

export const fetchMessages = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;

    const conversationId =
      req.params.conversationId;

    const page = getPage(req.query.page);

    if (!userId) {
      return next(
        new AuthError("Please login first")
      );
    }

    if (!isValidId(conversationId)) {
      return next(
        new ValidationError(
          "Invalid conversation ID"
        )
      );
    }

    const conversation =
      await prisma.conversationGroup.findUnique({
        where: {
          id: conversationId,
        },
      });

    if (!conversation) {
      return next(
        new NotFoundError(
          "Conversation not found"
        )
      );
    }

    if (
      !conversation.participantIds.includes(
        userId
      )
    ) {
      return next(
        new AuthError(
          "Access denied to this conversation"
        )
      );
    }

    const userParticipant =
      await prisma.participant.findFirst({
        where: {
          conversationId,
          userId,
        },

        select: {
          id: true,
        },
      });

    if (!userParticipant) {
      return next(
        new AuthError(
          "Access denied to this conversation"
        )
      );
    }

    const sellerParticipant =
      await prisma.participant.findFirst({
        where: {
          conversationId,

          sellerId: {
            not: null,
          },
        },

        select: {
          sellerId: true,
        },
      });

    const sellerId =
      sellerParticipant?.sellerId;

    const [
      seller,
      onlineStatus,
      messageRecords,
    ] = await Promise.all([
      sellerId
        ? prisma.seller.findUnique({
            where: {
              id: sellerId,
            },

            select: {
              id: true,
              name: true,

              shop: {
                select: {
                  name: true,
                  avatar: true,
                },
              },
            },
          })
        : Promise.resolve(null),

      sellerId
        ? redis.get(
            `online_seller_${sellerId}`
          )
        : Promise.resolve(null),

      prisma.message.findMany({
        where: {
          conversationId,
        },

        orderBy: [
          {
            createdAt: "desc",
          },
          {
            id: "desc",
          },
        ],

        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE + 1,
      }),
    ]);

    const hasMore =
      messageRecords.length > PAGE_SIZE;

    const messages =
      messageRecords.slice(0, PAGE_SIZE);

    if (page === 1) {
      await clearUnseenCount(
        "user",
        conversationId
      );
    }

    return res.status(200).json({
      success: true,

      messages: messages.map((message) => ({
        ...message,
        attachments:
          message.attachments ?? [],
      })),

      sellerId:
        seller?.id ?? sellerId,

      name:
        seller?.shop?.name ??
        seller?.name ??
        "Seller",

      avatar:
        seller?.shop?.avatar ?? null,

      isOnline: Boolean(onlineStatus),

      currentPage: page,
      hasMore,
    });
  } catch (error) {
    return next(error);
  }
};

export const fetchSellerMessages = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const sellerId = req.seller?.id;

    const conversationId =
      req.params.conversationId;

    const page = getPage(req.query.page);

    if (!sellerId) {
      return next(
        new AuthError("Please login first")
      );
    }

    if (!isValidId(conversationId)) {
      return next(
        new ValidationError(
          "Invalid conversation ID"
        )
      );
    }

    const conversation =
      await prisma.conversationGroup.findUnique({
        where: {
          id: conversationId,
        },
      });

    if (!conversation) {
      return next(
        new NotFoundError(
          "Conversation not found"
        )
      );
    }

    if (
      !conversation.participantIds.includes(
        sellerId
      )
    ) {
      return next(
        new AuthError(
          "Access denied to this conversation"
        )
      );
    }

    const sellerParticipant =
      await prisma.participant.findFirst({
        where: {
          conversationId,
          sellerId,
        },

        select: {
          id: true,
        },
      });

    if (!sellerParticipant) {
      return next(
        new AuthError(
          "Access denied to this conversation"
        )
      );
    }

    const userParticipant =
      await prisma.participant.findFirst({
        where: {
          conversationId,

          userId: {
            not: null,
          },
        },

        select: {
          userId: true,
        },
      });

    const userId =
      userParticipant?.userId;

    const [
      user,
      onlineStatus,
      messageRecords,
    ] = await Promise.all([
      userId
        ? prisma.user.findUnique({
            where: {
              id: userId,
            },

            select: {
              id: true,
              name: true,
              avatar: true,
            },
          })
        : Promise.resolve(null),

      userId
        ? redis.get(
            `online_user_${userId}`
          )
        : Promise.resolve(null),

      prisma.message.findMany({
        where: {
          conversationId,
        },

        orderBy: [
          {
            createdAt: "desc",
          },
          {
            id: "desc",
          },
        ],

        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE + 1,
      }),
    ]);

    const hasMore =
      messageRecords.length > PAGE_SIZE;

    const messages =
      messageRecords.slice(0, PAGE_SIZE);

    if (page === 1) {
      await clearUnseenCount(
        "seller",
        conversationId
      );
    }

    return res.status(200).json({
      success: true,

      messages: messages.map((message) => ({
        ...message,
        attachments:
          message.attachments ?? [],
      })),

      userId:
        user?.id ?? userId,

      name:
        user?.name ?? "Customer",

      avatar:
        user?.avatar ?? null,

      isOnline: Boolean(onlineStatus),

      currentPage: page,
      hasMore,
    });
  } catch (error) {
    return next(error);
  }
};
