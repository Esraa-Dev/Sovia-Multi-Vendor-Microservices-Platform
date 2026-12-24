import prisma from '@ecommerce/prisma';
import { NextFunction, Request, Response } from 'express';
import { ValidationError } from '@ecommerce/error-handler';
import redis from '@ecommerce/redis';
import { randomUUID } from 'crypto';
import Stripe from 'stripe';
import { sendEmail } from '../utils/sendMail';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2026-08-26.dahlia',
});

const SESSION_TTL = 86400;

type SessionItem = {
  id: string;
  title: string;
  shopId: string;
  quantity: number;
  sale_price: number;
  selectedColor?: string;
  selectedSize?: string;
  selectedOptions: { color?: string; size?: string };
  images: { id: string; url: string }[];
};

type PaymentSession = {
  version: 2;
  userId: string;
  cart: SessionItem[];
  cartData: string;
  totalAmount: number;
  totalCents: number;
  discountAmount: number;
  shippingAddressId: string;
  coupon: string;
  sellerData: { shopId: string; sellerId: string; stripeId: string }[];
  createdAt: string;
};

const readSession = async (sessionId: string): Promise<PaymentSession | null> => {
  const raw = await redis.get(`payment:session:${sessionId}`);
  if (!raw) return null;
  const session = JSON.parse(raw) as PaymentSession;
  return session.version === 2 ? session : null;
};

const isObjectId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

const toCents = (amount: number) => Math.round(amount * 100);

const getSessionId = (value: unknown): string => {
  if (typeof value !== 'string' || !/^[a-f\d-]{36}$/i.test(value)) {
    throw new ValidationError('Invalid payment session ID');
  }
  return value;
};

const validatePaidIntent = (intent: Stripe.PaymentIntent, session: PaymentSession) => {
  if (
    intent.status !== 'succeeded' ||
    intent.amount !== session.totalCents ||
    intent.amount_received !== session.totalCents ||
    intent.currency !== 'usd' ||
    intent.metadata.userId !== session.userId ||
    session.sellerData.length !== 1 ||
    intent.transfer_data?.destination !== session.sellerData[0].stripeId
  ) {
    throw new ValidationError('Payment verification failed');
  }
};

const fulfillOrdersFromSession = async (
  sessionId: string,
  userId: string,
  intent: Stripe.PaymentIntent,
) => {
  const existing = await prisma.orders.findUnique({
    where: { paymentIntentId: intent.id },
    include: { items: true },
  });

  if (existing) {
    if (existing.userId !== userId || existing.stripeSessionId !== sessionId) {
      throw new ValidationError('Payment metadata mismatch');
    }
    return { alreadyCreated: true, purchasedProductIds: existing.items.map((item) => item.productId) };
  }

  const session = await readSession(sessionId);
  if (!session || session.userId !== userId) {
    throw new ValidationError('Payment session expired or invalid. Contact support if already paid.');
  }

  validatePaidIntent(intent, session);

  const { cart, totalAmount, shippingAddressId, coupon, discountAmount } = session;
  const { shopId, sellerId } = session.sellerData[0];

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  if (!user) throw new ValidationError('User not found');

  let alreadyCreated = false;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.orders.create({
        data: {
          userId,
          shopId,
          total: totalAmount,
          shippingAddressId,
          couponCode: coupon || null,
          discountAmount: discountAmount || null,
          paymentIntentId: intent.id,
          stripeSessionId: sessionId,
          status: 'Paid',
          deliveryStatus: 'Ordered',
          items: {
            create: cart.map((item) => ({
              productId: item.id,
              quantity: item.quantity,
              price: item.sale_price,
              selectedOptions: item.selectedOptions,
            })),
          },
        },
      });

      for (const item of cart) {
        const updated = await tx.products.updateMany({
          where: {
            id: item.id,
            shopId,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
            total_sales: { increment: item.quantity },
          },
        });
        if (updated.count !== 1) {
          throw new ValidationError('Stock changed after payment. Contact support for order resolution.');
        }
        await tx.productAnalytics.upsert({
          where: { productId: item.id },
          create: {
            productId: item.id,
            shopId,
            purchases: item.quantity,
            lastViewedAt: new Date(),
          },
          update: { purchases: { increment: item.quantity } },
        });
      }

      const analytics = await tx.userAnalytics.findUnique({ where: { userId } });
      const actions = Array.isArray(analytics?.actions) ? analytics.actions : [];
      const newActions = cart.map((item) => ({
        productId: item.id,
        shopId,
        action: 'purchase',
        timestamp: new Date().toISOString(),
        quantity: item.quantity,
      }));

      if (analytics) {
        await tx.userAnalytics.update({
          where: { userId },
          data: { lastVisited: new Date(), actions: [...actions, ...newActions] },
        });
      } else {
        await tx.userAnalytics.create({
          data: { userId, lastVisited: new Date(), actions: newActions },
        });
      }

      const frontendBaseUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL || '';
      await tx.notification.createMany({
        data: [
          {
            title: 'A new order received',
            message: 'You have received a new order for your shop.',
            creatorId: userId,
            receiverId: sellerId,
            redirect_Link: `${frontendBaseUrl}/seller/orders`,
          },
          {
            title: 'A new order received',
            message: `A new order has been successfully placed by user ${user.name}`,
            creatorId: userId,
            receiverId: 'admin',
            redirect_Link: `${frontendBaseUrl}/admin/orders`,
          },
          {
            title: 'Order confirmed',
            message: 'Your payment has been confirmed and your order has been placed.',
            creatorId: sellerId,
            receiverId: userId,
            redirect_Link: '/profile?active=my+orders',
          },
        ],
      });
    }, { timeout: 20000 });
  } catch (error) {
    const duplicate = await prisma.orders.findUnique({
      where: { paymentIntentId: intent.id },
    });
    if (!duplicate || duplicate.userId !== userId || duplicate.stripeSessionId !== sessionId) {
      throw error;
    }
    alreadyCreated = true;
  }

  if (!alreadyCreated) {
    try {
      await sendEmail(user.email, 'Your shop order confirmation', 'order-confirmation', {
        name: user.name,
        cart,
        totalAmount,
        trackingUrl: `${process.env.CLIENT_URL || ''}/profile?active=my+orders`,
        coupon: { code: coupon || null, discountAmount },
      });
    } catch {
      console.error('Order email could not be sent:', intent.id);
    }
  }

  try {
    await redis.del(`payment:session:${sessionId}`);
  } catch {
    console.error('Unable to remove fulfilled payment session:', sessionId);
  }
  return { alreadyCreated, purchasedProductIds: cart.map((item) => item.id) };
};

export const createPaymentIntent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    if (!userId) throw new ValidationError('User not authenticated');

    const sessionId = getSessionId(req.body.sessionId);
    const session = await readSession(sessionId);

    if (!session || session.userId !== userId || session.sellerData.length !== 1) {
      throw new ValidationError('Payment session expired or invalid');
    }

    const seller = session.sellerData[0];
    if (!seller.stripeId || !Number.isSafeInteger(session.totalCents) || session.totalCents < 50) {
      throw new ValidationError('Online payment is not available for this order');
    }

    const paymentIntent = await stripe.paymentIntents.create(
      {
        amount: session.totalCents,
        currency: 'usd',
        payment_method_types: ['card'],
        application_fee_amount: Math.floor(session.totalCents * 0.1),
        transfer_data: { destination: seller.stripeId },
        metadata: { sessionId, userId },
      },
      { idempotencyKey: `checkout-v2:${sessionId}` },
    );

    if (paymentIntent.status === 'succeeded' || paymentIntent.status === 'processing') {
      return res.status(409).json({ message: 'Payment already submitted. Check your order history before retrying.' });
    }

    if (!paymentIntent.client_secret) {
      throw new ValidationError('Payment initialization failed');
    }

    return res.json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    return next(error);
  }
};

export const createPaymentSession = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new ValidationError('User not authenticated');
    }

    const { cart, shippingAddressId, coupon } = req.body;

    if (!Array.isArray(cart) || !cart.length || cart.length > 100) {
      throw new ValidationError('Cart is empty or invalid');
    }

    if (!isObjectId(shippingAddressId)) {
      throw new ValidationError('Select a shipping address');
    }

    const address = await prisma.address.findFirst({
      where: {
        id: shippingAddressId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!address) {
      throw new ValidationError('Invalid shipping address');
    }

    const requested = cart.map((item: any) => {
      if (
        !isObjectId(item?.id) ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1
      ) {
        throw new ValidationError('Invalid cart product or quantity');
      }

      return {
        id: item.id as string,
        quantity: item.quantity as number,
        color:
          item.selectedColor ||
          item.selectedOptions?.color,
        size:
          item.selectedSize ||
          item.selectedOptions?.size,
      };
    });

    if (
      new Set(requested.map((item) => item.id)).size !==
      requested.length
    ) {
      throw new ValidationError(
        'Duplicate product entries must be combined before checkout',
      );
    }

    const products = await prisma.products.findMany({
      where: {
        id: {
          in: requested.map((item) => item.id),
        },
        isDeleted: false,
        status: 'Active',
      },
      include: {
        images: {
          select: {
            id: true,
            url: true,
          },
        },
      },
    });

    if (products.length !== requested.length) {
      throw new ValidationError(
        'One or more products are unavailable',
      );
    }

    const shopIds = [
      ...new Set(products.map((product) => product.shopId)),
    ];

    if (shopIds.length !== 1) {
      throw new ValidationError(
        'Please check out one store at a time',
      );
    }

    const shop = await prisma.shop.findUnique({
      where: {
        id: shopIds[0],
      },
      select: {
        id: true,
        sellerId: true,
        seller: {
          select: {
            stripeId: true,
          },
        },
      },
    });

    if (!shop?.seller.stripeId) {
      throw new ValidationError(
        'This store has not connected Stripe',
      );
    }

    const now = new Date();

    const normalized: SessionItem[] = requested
      .map((item) => {
        const product = products.find(
          (p) => p.id === item.id,
        );

        if (!product) {
          throw new ValidationError('Product not found');
        }

        if (product.stock < item.quantity) {
          throw new ValidationError('Insufficient stock');
        }

        if (
          product.starting_date &&
          product.ending_date &&
          (
            product.starting_date > now ||
            product.ending_date <= now
          )
        ) {
          throw new ValidationError(
            'An offer in your cart is no longer active',
          );
        }

        const availableColors = product.colors ?? [];
        const availableSizes = product.sizes ?? [];

        const color =
          availableColors.length > 0 &&
          typeof item.color === 'string'
            ? item.color.trim() || undefined
            : undefined;

        const size =
          availableSizes.length > 0 &&
          typeof item.size === 'string'
            ? item.size.trim() || undefined
            : undefined;

        if (
          color &&
          !availableColors.includes(color)
        ) {
          throw new ValidationError(
            'Invalid color selection',
          );
        }

        if (
          size &&
          !availableSizes.includes(size)
        ) {
          throw new ValidationError(
            'Invalid size selection',
          );
        }

        if (
          !Number.isFinite(product.sale_price) ||
          product.sale_price <= 0
        ) {
          throw new ValidationError(
            'Invalid product price',
          );
        }

        const selectedOptions = {
          ...(color ? { color } : {}),
          ...(size ? { size } : {}),
        };

        return {
          id: product.id,
          title: product.title,
          shopId: product.shopId,
          quantity: item.quantity,
          sale_price: toCents(product.sale_price) / 100,
          selectedOptions,
          selectedColor: color,
          selectedSize: size,
          images: product.images,
        };
      })
      .sort((a, b) => a.id.localeCompare(b.id));

    const subtotalCents = normalized.reduce(
      (sum, item) =>
        sum +
        toCents(item.sale_price) * item.quantity,
      0,
    );

    const couponCode =
      typeof coupon === 'string'
        ? coupon.trim()
        : '';

    let discountCents = 0;

    if (couponCode) {
      const discount =
        await prisma.discount_codes.findUnique({
          where: {
            discountCode: couponCode,
          },
        });

      if (
        !discount ||
        discount.sellerId !== shop.sellerId ||
        !Number.isFinite(discount.discountValue) ||
        discount.discountValue <= 0
      ) {
        throw new ValidationError(
          'Invalid discount code for this store',
        );
      }

      const eligibleCents = normalized.reduce(
        (sum, item) => {
          const product = products.find(
            (p) => p.id === item.id,
          );

          if (
            !product?.discount_codes?.includes(
              discount.id,
            )
          ) {
            return sum;
          }

          return (
            sum +
            toCents(item.sale_price) * item.quantity
          );
        },
        0,
      );

      if (!eligibleCents) {
        throw new ValidationError(
          'Discount code does not apply to these products',
        );
      }

      const type =
        discount.discountType.toLowerCase();

      if (type === 'percentage') {
        if (discount.discountValue > 100) {
          throw new ValidationError(
            'Invalid percentage discount',
          );
        }

        discountCents = Math.round(
          (eligibleCents * discount.discountValue) /
            100,
        );
      } else if (
        ['fixed', 'flat', 'amount'].includes(type)
      ) {
        discountCents = toCents(
          discount.discountValue,
        );
      } else {
        throw new ValidationError(
          'Unsupported discount type',
        );
      }

      discountCents = Math.min(
        eligibleCents,
        discountCents,
      );
    }

    const totalCents =
      subtotalCents - discountCents;

    if (
      !Number.isSafeInteger(totalCents) ||
      totalCents < 50
    ) {
      throw new ValidationError(
        'Order total must be at least $0.50 for card payment',
      );
    }

    const cartData = JSON.stringify(
      normalized.map(
        ({
          id,
          quantity,
          sale_price,
          selectedOptions,
        }) => ({
          id,
          quantity,
          sale_price,
          selectedOptions,
        }),
      ),
    );

    const keys = await redis.keys(
      'payment:session:*',
    );

    for (const key of keys) {
      const candidateId = key.split(':')[2];

      const previous =
        await readSession(candidateId);

      if (
        previous?.userId === userId &&
        previous.cartData === cartData &&
        previous.shippingAddressId ===
          shippingAddressId &&
        previous.coupon === couponCode &&
        previous.totalCents === totalCents &&
        previous.sellerData[0]?.stripeId ===
          shop.seller.stripeId
      ) {
        const completed =
          await prisma.orders.findFirst({
            where: {
              stripeSessionId: candidateId,
            },
          });

        if (!completed) {
          return res.status(200).json({
            sessionId: candidateId,
          });
        }
      }
    }

    const sessionId = randomUUID();

    const session: PaymentSession = {
      version: 2,
      userId,
      cart: normalized,
      cartData,
      totalAmount: totalCents / 100,
      totalCents,
      discountAmount: discountCents / 100,
      shippingAddressId,
      coupon: couponCode,
      sellerData: [
        {
          shopId: shop.id,
          sellerId: shop.sellerId,
          stripeId: shop.seller.stripeId,
        },
      ],
      createdAt: now.toISOString(),
    };

    await redis.setex(
      `payment:session:${sessionId}`,
      SESSION_TTL,
      JSON.stringify(session),
    );

    return res.status(200).json({
      sessionId,
    });
  } catch (error) {
    return next(error);
  }
};

export const createOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const signature = req.headers['stripe-signature'];
    if (!signature || Array.isArray(signature)) return res.status(400).json({ message: 'Missing Stripe signature' });

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.body as Buffer, signature, process.env.STRIPE_WEBHOOK_SECRET!);
    } catch {
      return res.status(400).json({ message: 'Invalid Stripe signature' });
    }

    if (event.type !== 'payment_intent.succeeded') return res.json({ received: true });

    const intent = event.data.object as Stripe.PaymentIntent;
    const { sessionId, userId } = intent.metadata;
    if (!sessionId || !userId) return res.status(400).json({ message: 'Missing payment metadata' });

    await fulfillOrdersFromSession(sessionId, userId, intent);
    return res.json({ received: true });
  } catch (error) {
    return next(error);
  }
};

export const confirmOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    if (!userId) throw new ValidationError('User not authenticated');

    const sessionId = getSessionId(req.body.sessionId);
    const { paymentIntentId } = req.body;
    if (typeof paymentIntentId !== 'string' || !paymentIntentId.startsWith('pi_')) {
      throw new ValidationError('Invalid payment intent');
    }

    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.metadata.sessionId !== sessionId || intent.metadata.userId !== userId) {
      return res.status(403).json({ success: false, message: 'Payment metadata mismatch' });
    }
    if (intent.status === 'processing') return res.status(202).json({ status: 'processing' });
    if (intent.status !== 'succeeded') return res.status(400).json({ success: false, message: 'Payment has not succeeded' });

    const result = await fulfillOrdersFromSession(sessionId, userId, intent);
    return res.json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
};

export const verifyPaymentSession = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    if (!userId) throw new ValidationError('User not authenticated');

    const sessionId = getSessionId(req.query.sessionId);
    const session = await readSession(sessionId);
    if (!session || session.userId !== userId) {
      return res.status(404).json({ success: false, message: 'Payment session expired or invalid' });
    }
    return res.json({ success: true, data: {
      cart: session.cart,
      totalAmount: session.totalAmount,
      coupon: session.coupon,
      sellerData: session.sellerData.map(({ shopId, stripeId }) => ({ shopId, stripeId: Boolean(stripeId) })),
    } });
  } catch (error) {
    return next(error);
  }
};

export const getSellerOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;

    if (!sellerId) {
      throw new ValidationError('Seller Not Found');
    }

    const sellerShop = await prisma.shop.findUnique({
      where: {
        sellerId,
      },
    });

    if (!sellerShop) {
      throw new ValidationError('Shop not found for this seller');
    }

    const orders = await prisma.orders.findMany({
      where: {
        shopId: sellerShop.id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    return next(error);
  }
};


export const getOrderDetails = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id as string;
    const isAdmin = req.user?.role === "admin";
    const sellerId = req.seller?.id;

    if (!isAdmin && !sellerId) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin or seller only.",
      });
    }

    if (!orderId || !/^[a-f\d]{24}$/i.test(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    let shopId: string | undefined;

    if (!isAdmin && sellerId) {
      const sellerShop = await prisma.shop.findUnique({
        where: { sellerId },
        select: { id: true },
      });

      if (!sellerShop) {
        return res.status(404).json({
          success: false,
          message: "Shop not found",
        });
      }

      shopId = sellerShop.id;
    }

    const order = await prisma.orders.findFirst({
      where: {
        id: orderId,
        ...(!isAdmin ? { shopId } : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        shop: {
          select: {
            id: true,
            name: true,
          },
        },
        items: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const [shippingAddress, coupon, products] =
      await Promise.all([
        order.shippingAddressId
          ? prisma.address.findFirst({
              where: {
                id: order.shippingAddressId,
                userId: order.userId,
              },
            })
          : Promise.resolve(null),

        order.couponCode
          ? prisma.discount_codes.findUnique({
              where: {
                discountCode: order.couponCode,
              },
            })
          : Promise.resolve(null),

        prisma.products.findMany({
          where: {
            id: {
              in: order.items.map((item) => item.productId),
            },
            shopId: order.shopId,
          },
          select: {
            id: true,
            title: true,
            images: true,
          },
        }),
      ]);

    const productMap = new Map(
      products.map((product) => [product.id, product])
    );

    const items = order.items.map((item) => ({
      ...item,
      product: productMap.get(item.productId) ?? null,
    }));

    return res.status(200).json({
      success: true,
      order: {
        ...order,
        items,
        shippingAddress,
        couponCode: coupon,
      },
    });
  } catch (error) {
    return next(error);
  }
};


export const getUserOrders = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new ValidationError('User Not Found');
    }

    const orders = await prisma.orders.findMany({
      where: {
        userId,
      },
      include: {
        items: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminOrders = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const orders = await prisma.orders.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        shop: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    console.log(error)
    return next(error);
  }
};

export const sellerNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;

    if (!sellerId) {
      throw new ValidationError('Seller Not Found');
    }

    const notifications = await prisma.notification.findMany({
      where: {
        receiverId: sellerId,
      },
      orderBy: {
        createdAt: 'desc',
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


export const updateOrderDeliveryStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;
    const orderId = req.params.id as string;
    const { deliveryStatus } = req.body;

    if (!sellerId) {
      throw new ValidationError('Seller not found');
    }

    const allowedStatuses = [
      'Ordered',
      'Packed',
      'Shipped',
      'Out for Delivery',
      'Delivered',
    ];

    if (!allowedStatuses.includes(deliveryStatus)) {
      throw new ValidationError('Invalid delivery status');
    }

    const sellerShop = await prisma.shop.findUnique({
      where: { sellerId },
      select: { id: true },
    });

    if (!sellerShop) {
      throw new ValidationError('Shop not found for this seller');
    }

    const order = await prisma.orders.findFirst({
      where: {
        id: orderId,
        shopId: sellerShop.id,
      },
    });

    if (!order) {
      throw new ValidationError('Order not found');
    }

    const currentIndex = allowedStatuses.indexOf(order.deliveryStatus);
    const newIndex = allowedStatuses.indexOf(deliveryStatus);

    if (newIndex !== currentIndex + 1) {
      throw new ValidationError(
        'You can only move the order to the next delivery status',
      );
    }

    const updatedOrder = await prisma.orders.update({
      where: { id: orderId },
      data: {
        deliveryStatus,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Delivery status updated successfully',
      order: updatedOrder,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSellerPayments = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;

    if (!sellerId) {
      throw new ValidationError('Seller Not Found');
    }

    const sellerShop = await prisma.shop.findUnique({
      where: { sellerId },
      select: { id: true, name: true },
    });

    if (!sellerShop) {
      throw new ValidationError('Shop not found for this seller');
    }

    const orders = await prisma.orders.findMany({
      where: { shopId: sellerShop.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const platformFeeRate = 0.1;

    const payments = orders.map((order) => {
      const grossAmount = Number(order.total ?? 0);
      const platformFee = Number((grossAmount * platformFeeRate).toFixed(2));
      const sellerNetAmount = Number((grossAmount - platformFee).toFixed(2));

      return {
        id: order.id,
        orderId: order.id,
        buyerName: order.user?.name ?? 'Guest',
        buyerEmail: order.user?.email ?? null,
        method: 'Stripe',
        paymentIntentId: order.paymentIntentId ?? null,
        stripeSessionId: order.stripeSessionId ?? null,
        grossAmount,
        platformFee,
        sellerNetAmount,
        amount: sellerNetAmount,
        status: order.status ?? 'Pending',
        deliveryStatus: order.deliveryStatus ?? 'Ordered',
        createdAt: order.createdAt,
      };
    });

    const summary = payments.reduce(
      (acc, payment) => {
        const status = String(payment.status).toLowerCase();
        const isPaid =
          status === 'paid' ||
          status === 'succeeded' ||
          status === 'completed';

        acc.totalGross += payment.grossAmount;
        acc.totalFees += payment.platformFee;
        acc.totalNet += payment.sellerNetAmount;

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
        transactionsCount: payments.length,
      },
    );

    return res.status(200).json({
      success: true,
      summary,
      payments,
    });
  } catch (error) {
    return next(error);
  }
};