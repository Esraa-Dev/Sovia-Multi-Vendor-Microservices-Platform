import {
  NextFunction,
  Request,
  Response,
} from "express";

import prisma from "@ecommerce/prisma";
import { AuthError } from "@ecommerce/error-handler";
import { recommendProducts } from "../services/recommendation.service";

const LIMIT = 10;
const MINIMUM_ACTIONS = 50;
const CACHE_DURATION = 3 * 60 * 60 * 1000;

const availableProducts = {
  isDeleted: false,
  status: "Active" as const,
  stock: { gt: 0 },
};

const include = {
  images: true,
  shop: true,
};

const getPopularProducts = async (
  excludedIds: string[] = [],
  limit = LIMIT,
) => {
  if (limit <= 0) return [];

  return prisma.products.findMany({
    where: {
      ...availableProducts,
      id: {
        notIn: excludedIds,
      },
    },

    include,

    orderBy: [
      { total_sales: "desc" },
      { createdAt: "desc" },
    ],

    take: limit,
  });
};

export const getRecommendedProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return next(new AuthError("Unauthorized"));
    }

    const analytics = await prisma.userAnalytics.findUnique({
      where: { userId },
      select: {
        actions: true,
        recommendations: true,
        lastTrained: true,
      },
    });

    const actions = Array.isArray(analytics?.actions)
      ? analytics.actions
      : [];

    if (!analytics || actions.length < MINIMUM_ACTIONS) {
      return res.json({
        success: true,
        strategy: "popular-products",
        recommendations: await getPopularProducts(),
      });
    }

    const cachedIds = Array.isArray(analytics.recommendations)
      ? analytics.recommendations.filter(
          (id): id is string =>
            typeof id === "string" &&
            /^[a-f\d]{24}$/i.test(id),
        )
      : [];

    const lastTrained = analytics.lastTrained
      ? new Date(analytics.lastTrained).getTime()
      : 0;

    const cacheValid =
      cachedIds.length > 0 &&
      Date.now() - lastTrained < CACHE_DURATION;

    let ids = cachedIds;
    let strategy = "cached-personalized";

    if (!cacheValid) {
      try {
        ids = await recommendProducts(userId);
        strategy = "personalized";

        await prisma.userAnalytics.update({
          where: { userId },
          data: {
            recommendations: ids,
            lastTrained: new Date(),
          },
        });
      } catch (error) {
        console.error("Recommendation training failed:", error);
        strategy = "fallback";
      }
    }

    ids = [...new Set(ids)].slice(0, LIMIT);

    const products = ids.length
      ? await prisma.products.findMany({
          where: {
            ...availableProducts,
            id: { in: ids },
          },
          include,
        })
      : [];

    const productMap = new Map(
      products.map((product) => [product.id, product]),
    );

    const rankedProducts = ids.flatMap((id) => {
      const product = productMap.get(id);
      return product ? [product] : [];
    });

    const fallbackProducts = await getPopularProducts(
      rankedProducts.map((product) => product.id),
      LIMIT - rankedProducts.length,
    );

    return res.json({
      success: true,
      strategy: rankedProducts.length
        ? strategy
        : "popular-products",

      recommendations: [
        ...rankedProducts,
        ...fallbackProducts,
      ],
    });
  } catch (error) {
    return next(error);
  }
};