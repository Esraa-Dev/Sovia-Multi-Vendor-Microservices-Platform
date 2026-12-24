import { Request, Response, NextFunction } from "express";
import prisma from "@ecommerce/prisma";
import { ValidationError } from "@ecommerce/error-handler";
import { Prisma } from "@prisma/client";

export const getAllProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit), 10) || 20));
    const skip = (page - 1) * limit;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const where: Prisma.productsWhereInput = {
      AND: [
        { isDeleted: false },
        {
          OR: [
            { starting_date: null },
            { starting_date: { isSet: false } },
            { ending_date: null },
            { ending_date: { isSet: false } },
          ],
        },
        ...(search ? [{
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { slug: { contains: search, mode: "insensitive" as const } },
            { category: { contains: search, mode: "insensitive" as const } },
            { shop: { is: { name: { contains: search, mode: "insensitive" as const } } } },
          ],
        }] : []),
      ],
    };

    const [products, totalProducts] = await Promise.all([
      prisma.products.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          slug: true,
          sale_price: true,
          stock: true,
          createdAt: true,
          ratings: true,
          category: true,
          images: {
            select: { url: true },
          },
          shop: {
            select: { name: true },
          },
        },
      }),
      prisma.products.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      data: products,
      meta: {
        totalProducts,
        currentPage: page,
        totalPages: Math.ceil(totalProducts / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAllEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit), 10) || 20));
    const skip = (page - 1) * limit;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const where: Prisma.productsWhereInput = {
      starting_date: { isSet: true, not: null },
      ending_date: { isSet: true, not: null },
      AND: [
        { isDeleted: false },
        ...(search ? [{
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { slug: { contains: search, mode: "insensitive" as const } },
            { category: { contains: search, mode: "insensitive" as const } },
            { shop: { is: { name: { contains: search, mode: "insensitive" as const } } } },
          ],
        }] : []),
      ],
    };

    const [events, totalEvents] = await Promise.all([
      prisma.products.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          slug: true,
          sale_price: true,
          stock: true,
          createdAt: true,
          ratings: true,
          category: true,
          starting_date: true,
          ending_date: true,
          images: {
            select: { url: true },
          },
          shop: {
            select: { name: true },
          },
        },
      }),
      prisma.products.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      data: events,
      meta: {
        totalEvents,
        currentPage: page,
        totalPages: Math.ceil(totalEvents / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAllAdmins = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const admins = await prisma.user.findMany({
      where: { role: "admin" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      admins,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateUserRole = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, role } = req.body;

    if (
      !email ||
      !["user", "seller", "admin"].includes(role)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid email and role are required",
      });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { email },
      data: { role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return res.status(200).json({
      success: true,
      updatedUser,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAllCustomizations = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const customizations = await prisma.site_config.findFirst({
      select: {
        categories: true,
        subCategories: true,
        logo: true,
        banner: true,
      },
    });

    return res.status(200).json({
      success: true,
      customizations,
    });
  } catch (error) {
    return next(error);
  }
};


export const getAllUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.max(Number(req.query.limit) || 20, 1);
    const skip = (page - 1) * limit;

    const where = {
      role: "user" as const,
    };

    const [users, totalUsers] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      }),

      prisma.user.count({
        where,
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: users,
      meta: {
        totalUsers,
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAllSellers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.max(Number(req.query.limit) || 20, 1);
    const skip = (page - 1) * limit;

    const [sellers, totalSellers] = await Promise.all([
      prisma.seller.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          shop: {
            select: {
              name: true,
              avatar: {
                select: { url: true },
              },
              address: true,
            },
          },
        },
      }),
      prisma.seller.count(),
    ]);

    return res.status(200).json({
      success: true,
      data: sellers,
      meta: {
        totalSellers,
        currentPage: page,
        totalPages: Math.ceil(totalSellers / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminNotifications = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: {
        receiverId: "admin",
      },
      select: {
        id: true,
        title: true,
        message: true,
        receiverId: true,
        isRead: true,
        redirect_Link: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      notifications,
      unreadCount: notifications.filter((item) => !item.isRead).length,
    });
  } catch (error) {
    return next(error);
  }
};

export const getUserNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new ValidationError("User Not Found");
    }

    const notifications = await prisma.notification.findMany({
      where: {
        receiverId: userId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      notifications,
    });
  } catch (error) {
    return next(error);
  }
};

export const markNotificationAsRead = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const notificationId = req.params.id;
    const userId = req.user?.id;
    const sellerId = req.seller?.id;

    if (!notificationId) {
      throw new ValidationError("Notification ID is required");
    }

    const notification = await prisma.notification.findUnique({
      where: {
        id: notificationId,
      },
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    const isAdmin =
      req.user?.role === "admin" &&
      notification.receiverId === "admin";

    const isUser =
      !!userId &&
      notification.receiverId === userId;

    const isSeller =
      !!sellerId &&
      notification.receiverId === sellerId;

    if (!isAdmin && !isUser && !isSeller) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update this notification",
      });
    }

    const updated = await prisma.notification.update({
      where: {
        id: notificationId,
      },
      data: {
        isRead: true,
      },
    });

    return res.status(200).json({
      success: true,
      notification: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSellerNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;

    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: "Seller not authenticated",
      });
    }

    const notifications = await prisma.notification.findMany({
      where: {
        receiverId: sellerId,
      },
      select: {
        id: true,
        title: true,
        message: true,
        receiverId: true,
        isRead: true,
        redirect_Link: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      notifications,
      unreadCount: notifications.filter(
        (notification) => !notification.isRead,
      ).length,
    });
  } catch (error) {
    console.error("Error fetching seller notifications:", error);
    return next(error);
  }
};

export const getAdminPayments = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(
      Math.max(Number(req.query.limit) || 10, 1),
      100
    );

    const search = String(req.query.search || "").trim().toLowerCase();
    const status = String(req.query.status || "all").toLowerCase();

    // Fetch all orders with customer, seller and shop information
    const orders = await prisma.orders.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        shop: {
          select: {
            id: true,
            name: true,
            seller: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Calculate payment information
    const allPayments = orders.map((order) => {
      const grossAmount = Number(order.total || 0);

      // Platform commission: 10%
      const platformFee = Number(
        (grossAmount * 0.1).toFixed(2)
      );

      const sellerNetAmount = Number(
        (grossAmount - platformFee).toFixed(2)
      );

      return {
        id: order.id,
        orderId: order.id,

        buyerId: order.user.id,
        buyerName: order.user.name,
        buyerEmail: order.user.email,

        sellerId: order.shop.seller.id,
        sellerName: order.shop.seller.name,
        sellerEmail: order.shop.seller.email,

        shopId: order.shop.id,
        shopName: order.shop.name,

        method: "Stripe",

        paymentIntentId: order.paymentIntentId,
        stripeSessionId: order.stripeSessionId,

        grossAmount,
        platformFee,
        sellerNetAmount,

        amount: grossAmount,
        currency: "USD",

        status: order.status || "Pending",
        deliveryStatus: order.deliveryStatus,

        createdAt: order.createdAt,
      };
    });

    // Search and status filtering
    const filteredPayments = allPayments.filter((payment) => {
      const matchesSearch =
        !search ||
        [
          payment.orderId,
          payment.buyerName,
          payment.buyerEmail,
          payment.sellerName,
          payment.sellerEmail,
          payment.shopName,
          payment.paymentIntentId,
        ].some((value) =>
          String(value || "").toLowerCase().includes(search)
        );

      const normalizedStatus = String(payment.status).toLowerCase();

      const isPaid = [
        "paid",
        "succeeded",
        "completed",
      ].includes(normalizedStatus);

      const matchesStatus =
        status === "all" ||
        (status === "paid" && isPaid) ||
        (status === "pending" && !isPaid);

      return matchesSearch && matchesStatus;
    });

    // Summary calculations (based on all orders)
    const summary = allPayments.reduce(
      (acc, payment) => {
        const isPaid = [
          "paid",
          "succeeded",
          "completed",
        ].includes(String(payment.status).toLowerCase());

        acc.totalGross += payment.grossAmount;
        acc.totalFees += payment.platformFee;
        acc.totalNet += payment.sellerNetAmount;
        acc.transactionsCount += 1;

        if (isPaid) {
          acc.paidNet += payment.sellerNetAmount;
          acc.paidCount += 1;
        } else {
          acc.pendingNet += payment.sellerNetAmount;
          acc.pendingCount += 1;
        }

        return acc;
      },
      {
        totalGross: 0,
        totalFees: 0,
        totalNet: 0,
        paidNet: 0,
        pendingNet: 0,
        paidCount: 0,
        pendingCount: 0,
        transactionsCount: 0,
      }
    );

    // Pagination
    const totalPayments = filteredPayments.length;
    const totalPages = Math.ceil(totalPayments / limit);
    const skip = (page - 1) * limit;

    const payments = filteredPayments.slice(
      skip,
      skip + limit
    );

    return res.status(200).json({
      success: true,
      payments,
      summary,
      meta: {
        totalPayments,
        currentPage: page,
        totalPages,
        limit,
      },
    });
  } catch (error) {
    return next(error);
  }
};