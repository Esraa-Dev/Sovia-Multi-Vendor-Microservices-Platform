import prisma from '@ecommerce/prisma';
import { NextFunction, Request, Response } from 'express';
import { ValidationError, NotFoundError } from '@ecommerce/error-handler';
import { imagekit } from '../config/imagekit';
import { Prisma } from '@prisma/client';

const regularProductFilter: Prisma.productsWhereInput = {
  isDeleted: false,
  status: 'Active',
  AND: [
    {
      OR: [
        { starting_date: null },
        { starting_date: { isSet: false } },
        { ending_date: null },
        { ending_date: { isSet: false } },
      ],
    },
  ],
};

const getActiveEventFilter = (): Prisma.productsWhereInput => {
  const now = new Date();

  return {
    isDeleted: false,
    status: 'Active',
    starting_date: { lte: now },
    ending_date: { gt: now },
  };
};

export const getCategories = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const config = await prisma.site_config.findFirst();
    if (!config) {
      return next(new NotFoundError('Site configuration not found'));
    }
    return res.status(200).json({
      success: true,
      message: 'Categories fetched successfully',
      categories: config?.categories,
      subCategories: config?.subCategories,
    });
  } catch (error) {
    return next(error);
  }
};

export const createDiscountCodes = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { public_name, discountType, discountValue, discountCode } = req.body;

    if (
      !public_name ||
      !discountType ||
      discountValue === undefined ||
      !discountCode
    ) {
      return next(new ValidationError('Missing required fields!'));
    }

    const sellerId = req.seller?.id;

    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const isDiscountCodeExist = await prisma.discount_codes.findUnique({
      where: { discountCode },
    });

    if (isDiscountCodeExist) {
      return next(
        new ValidationError(
          'Discount code already available please use a different code!',
        ),
      );
    }

    const discount_code = await prisma.discount_codes.create({
      data: {
        public_name,
        discountType,
        discountValue: Number(discountValue),
        discountCode,
        sellerId,
      },
    });

    return res.status(201).json({
      success: true,
      discount_code,
    });
  } catch (error) {
    return next(error);
  }
};

export const getDiscountCodes = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;

    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const discountCodes = await prisma.discount_codes.findMany({
      where: {
        sellerId,
      },
    });

    return res.status(200).json({
      success: true,
      discountCodes,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteDiscountCode = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id;
    const sellerId = req.seller?.id;

    if (!id) {
      return next(new ValidationError('Discount code id is required'));
    }

    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const discountCode = await prisma.discount_codes.findUnique({
      where: { id },
      select: {
        id: true,
        sellerId: true,
      },
    });

    if (!discountCode) {
      return next(new NotFoundError('Discount code not found!'));
    }

    if (discountCode.sellerId !== sellerId) {
      return next(new ValidationError('Unauthorized access!'));
    }

    await prisma.discount_codes.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: 'Discount code successfully deleted',
    });
  } catch (error) {
    return next(error);
  }
};

export const uploadProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { fileName } = req.body;

    if (!fileName) {
      return next(new ValidationError('Image file is required'));
    }

    const response = await imagekit.files.upload({
      file: fileName,
      fileName: `product-${Date.now()}.jpg`,
      folder: '/products',
    });

    return res.status(201).json({
      success: true,
      file_url: response.url,
      fileId: response.fileId,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { fileId } = req.body;

    if (!fileId) {
      return next(new ValidationError('fileId is required'));
    }

    await imagekit.files.delete(fileId);

    return res.status(200).json({
      success: true,
      message: 'Product image successfully deleted',
    });
  } catch (error) {
    return next(error);
  }
};

export const createProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      title,
      description,
      detailed_description,
      warranty,
      custom_specifications,
      slug,
      tags,
      cash_on_delivery,
      brand,
      video_url,
      category,
      colors,
      sizes,
      discountCodes,
      stock,
      sale_price,
      regular_price,
      subCategory,
      customProperties,
      images,
      starting_date,
      ending_date,
      custom_properties,
    } = req.body;

    if (
      !title ||
      !slug ||
      !description ||
      !category ||
      !subCategory ||
      sale_price === undefined ||
      regular_price === undefined ||
      stock === undefined ||
      !tags ||
      !Array.isArray(images)
    ) {
      return next(new ValidationError('Missing required fields!'));
    }

    const regularPrice = Number(regular_price);
    const salePrice = Number(sale_price);
    const stockQuantity = Number(stock);

    if (
      regular_price === null || regular_price === '' ||
      sale_price === null || sale_price === '' ||
      stock === null || stock === '' ||
      !Number.isFinite(regularPrice) || regularPrice <= 0 ||
      !Number.isFinite(salePrice) || salePrice <= 0 ||
      salePrice > regularPrice ||
      !Number.isInteger(stockQuantity) || stockQuantity < 0
    ) {
      return next(new ValidationError('Invalid price or stock'));
    }

    const isEvent = (starting_date != null && starting_date !== '') ||
      (ending_date != null && ending_date !== '');

    let startDate: Date | null = null;
    let endDate: Date | null = null;

    if (isEvent) {
      if (!starting_date || !ending_date) {
        return next(new ValidationError('Both event dates are required'));
      }

      startDate = new Date(starting_date);
      endDate = new Date(ending_date);

      if (
        !Number.isFinite(startDate.getTime()) ||
        !Number.isFinite(endDate.getTime()) ||
        endDate <= startDate ||
        endDate.getTime() <= Date.now()
      ) {
        return next(new ValidationError('Invalid event dates'));
      }

      if (salePrice >= regularPrice) {
        return next(new ValidationError('Event price must be lower than regular price'));
      }
    }

    const cashOnDelivery =
      cash_on_delivery === true || cash_on_delivery === 'yes' ? 'yes' :
      cash_on_delivery === false || cash_on_delivery === 'no' ? 'no' : undefined;

    const normalizedTags = Array.isArray(tags)
      ? tags
      : String(tags)
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean);

    const normalizedImages = images
      .filter((img) => img && img.fileId && img.file_url)
      .map((img) => ({
        file_id: img.fileId,
        url: img.file_url,
      }));

    if (normalizedImages.length === 0) {
      return next(new ValidationError('At least one image is required'));
    }

    const normalizedDiscountCodes = Array.isArray(discountCodes)
      ? discountCodes
      : [];

    const shopId = req.seller?.shop?.id;

    if (!shopId) {
      return next(new NotFoundError('Seller shop not found'));
    }

    const newProduct = await prisma.products.create({
      data: {
        title,
        short_description: description,
        detailed_description: detailed_description || description,
        warranty,
        cashOnDelivery,
        starting_date: startDate,
        ending_date: endDate,
        slug,
        shopId,
        tags: normalizedTags,
        brand,
        video_url,
        category,
        subCategory,
        colors: Array.isArray(colors) ? colors : [],
        sizes: Array.isArray(sizes) ? sizes : [],
        discount_codes: normalizedDiscountCodes,
        stock: stockQuantity,
        sale_price: salePrice,
        regular_price: regularPrice,
        custom_properties: customProperties || custom_properties || {},
        custom_specifications: custom_specifications || {},
        images: {
          create: normalizedImages,
        },
      },
      include: {
        images: true,
      },
    });

    return res.status(201).json({
      success: true,
      newProduct,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return next(new ValidationError('A product or event with this slug already exists'));
    }
    return next(error);
  }
};

export const getShopProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const shopId = req.seller?.shop?.id;

    if (!shopId) {
      return next(new NotFoundError('Seller shop not found'));
    }

    const products = await prisma.products.findMany({
      where: {
        shopId,
        isDeleted: false,
      },
      include: {
        images: true,
      },
    });

    return res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteProduct = async (
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const productId = req.params.productId;
    const shopId = req.seller?.shop?.id;

    if (!productId) {
      return next(new ValidationError('Product id is required'));
    }

    if (!shopId) {
      return next(new NotFoundError('Seller shop not found'));
    }

    const product = await prisma.products.findUnique({
      where: {
        id: productId,
      },
      select: {
        id: true,
        shopId: true,
        isDeleted: true,
      },
    });

    if (!product) {
      return next(new NotFoundError('Product not found'));
    }

    if (product.shopId !== shopId) {
      return next(new ValidationError('Unauthorized action'));
    }

    if (product.isDeleted) {
      return next(new ValidationError('Product is already deleted'));
    }

    const deletedProduct = await prisma.products.update({
      where: {
        id: productId,
      },
      data: {
        isDeleted: true,
        deletedAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    return res.status(200).json({
      success: true,
      message:
        'Product is scheduled for deletion in 24 hours. You can restore it within this time.',
      deletedAt: deletedProduct.deletedAt,
    });
  } catch (error) {
    return next(error);
  }
};

export const restoreProduct = async (
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const productId = req.params.productId;
    const shopId = req.seller?.shop?.id;

    if (!productId) {
      return next(new ValidationError('Product id is required'));
    }

    if (!shopId) {
      return next(new NotFoundError('Seller shop not found'));
    }

    const product = await prisma.products.findUnique({
      where: {
        id: productId,
      },
      select: {
        id: true,
        shopId: true,
        isDeleted: true,
      },
    });

    if (!product) {
      return next(new NotFoundError('Product not found'));
    }

    if (product.shopId !== shopId) {
      return next(new ValidationError('Unauthorized action'));
    }

    if (!product.isDeleted) {
      return next(new ValidationError('Product is not in deleted state'));
    }

    await prisma.products.update({
      where: {
        id: productId,
      },
      data: {
        isDeleted: false,
        deletedAt: null,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Product successfully restored!',
    });
  } catch (error) {
    return next(error);
  }
};

export const getAllProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 12));
    const skip = (page - 1) * limit;
    const type = req.query.type;
    const baseFilter = regularProductFilter;
    const orderBy: Prisma.productsOrderByWithRelationInput =
      type === 'latest'
        ? { createdAt: 'desc' as Prisma.SortOrder }
        : { total_sales: 'desc' as Prisma.SortOrder };
    const [products, total, top10Products] = await Promise.all([
      prisma.products.findMany({
        skip,
        take: limit,
        where: baseFilter,
        orderBy,
        include: {
          images: true,
          shop: true,
        },
      }),
      prisma.products.count({
        where: baseFilter,
      }),
      prisma.products.findMany({
        take: 10,
        where: baseFilter,
        orderBy,
        include: {
          images: true,
          shop: true,
        },
      }),
    ]);

    res.status(200).json({
      products,
      top10By: type === 'latest' ? 'latest' : 'topSales',
      top10Products,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Error fetching all products:', error);
    return next(error);
  }
};

export const getAllEvents = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 12));
    const skip = (page - 1) * limit;
    const type = req.query.type;
    const baseFilter = getActiveEventFilter();
    const orderBy: Prisma.productsOrderByWithRelationInput =
      type === 'latest'
        ? { createdAt: 'desc' as Prisma.SortOrder }
        : { total_sales: 'desc' as Prisma.SortOrder };
    const [products, total, top10Products] = await Promise.all([
      prisma.products.findMany({
        skip,
        take: limit,
        where: baseFilter,
        orderBy,
        include: {
          images: true,
          shop: true,
        },
      }),
      prisma.products.count({
        where: baseFilter,
      }),
      prisma.products.findMany({
        take: 10,
        where: baseFilter,
        orderBy,
        include: {
          images: true,
          shop: true,
        },
      }),
    ]);

    res.status(200).json({
      products,
      top10By: type === 'latest' ? 'latest' : 'topSales',
      top10Products,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const getProductDetails = async (
  req: Request<{
    slug: string;
  }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const slug = req.params.slug;
    const product = await prisma.products.findUnique({
      where: {
        slug,
      },
      include: {
        images: true,
        shop: true,
      },
    });
    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    return next(error);
  }
};

export const getFilteredProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      priceRange = '0,10000',
      categories = req.query.category,
      colors,
      sizes,
      q = '',
      page = '1',
      limit = '12',
    } = req.query;

    const parsedPage = Math.max(1, Number(page) || 1);
    const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 12));

    const parsedPriceRange = String(priceRange)
      .split(',')
      .map(Number);

    const minPrice = parsedPriceRange[0] ?? 0;
    const maxPrice = parsedPriceRange[1] ?? 10000;

    const parseArray = (value: unknown): string[] => {
      if (!value) return [];

      if (Array.isArray(value)) {
        return value.flatMap((item) => String(item).split(','));
      }

      return String(value)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    };

    const categoryList = parseArray(categories);
    const colorList = parseArray(colors);
    const sizeList = parseArray(sizes);

    const searchTerm = String(q).trim();

    const filters: Prisma.productsWhereInput = {
      ...regularProductFilter,
      sale_price: {
        gte: minPrice,
        lte: maxPrice,
      },
    };

    if (categoryList.length > 0) {
      filters.category = {
        in: categoryList,
      };
    }

    if (colorList.length > 0) {
      filters.colors = {
        hasSome: colorList,
      };
    }

    if (sizeList.length > 0) {
      filters.sizes = {
        hasSome: sizeList,
      };
    }

    if (searchTerm) {
      filters.OR = [
        {
          title: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
        {
          short_description: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
        {
          brand: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
      ];
    }

    const skip = (parsedPage - 1) * parsedLimit;

    const [products, total] = await Promise.all([
      prisma.products.findMany({
        where: filters,
        skip,
        take: parsedLimit,
        include: {
          images: true,
          shop: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),

      prisma.products.count({
        where: filters,
      }),
    ]);

    return res.status(200).json({
      success: true,
      products,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getFilteredEvents = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      priceRange = [0, 10000],
      categories = req.query.category ?? [],
      colors = [],
      sizes = [],
      page = 1,
      limit = 12,
    } = req.query;
    const parsedPriceRange =
      typeof priceRange === 'string'
        ? priceRange.split(',').map(Number)
        : [0, 10000];
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const skip = parsedLimit * (parsedPage - 1);
    const filters: Record<string, any> = {
      ...getActiveEventFilter(),
      sale_price: {
        gte: parsedPriceRange[0],
        lte: parsedPriceRange[1],
      },
    };
    if (categories && (categories as string[]).length > 0) {
      filters['category'] = {
        in: Array.isArray(categories)
          ? categories
          : String(categories).split(','),
      };
    }
    if (colors && (colors as string[]).length > 0) {
      filters['colors'] = {
        hasSome: Array.isArray(colors) ? colors : String(colors).split(','),
      };
    }
    if (sizes && (sizes as string[]).length > 0) {
      filters['sizes'] = {
        hasSome: Array.isArray(sizes) ? sizes : String(sizes).split(','),
      };
    }
    const [products, total] = await Promise.all([
      prisma.products.findMany({
        where: filters,
        skip,
        take: parsedLimit,
        include: {
          images: true,
          shop: true,
        },
      }),
      prisma.products.count({
        where: filters,
      }),
    ]);
    const totalPages = Math.ceil(total / parsedLimit);
    res.status(200).json({
      products,
      pagination: {
        total,
        page: parsedPage,
        totalPages,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getFilteredShops = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      categories,
      countries,
      page = "1",
      limit = "12",
    } = req.query;

    const parsedPage = Math.max(
      1,
      parseInt(String(page), 10) || 1,
    );

    const parsedLimit = Math.min(
      100,
      Math.max(1, parseInt(String(limit), 10) || 12),
    );

    const skip = (parsedPage - 1) * parsedLimit;

    const parseArray = (value: unknown): string[] => {
      const values = Array.isArray(value) ? value : [value];

      return values
        .filter((item): item is string => typeof item === "string")
        .flatMap((item) => item.split(","))
        .map((item) => item.trim())
        .filter(Boolean);
    };

    const categoryList = parseArray(categories);
    const countryList = parseArray(countries);

    const filters: Prisma.ShopWhereInput = {};

    // Filter by shop categories
    if (categoryList.length > 0) {
      filters.category = {
        in: categoryList,
      };
    }

    // Filter by seller countries
    if (countryList.length > 0) {
      filters.seller = {
        is: {
          country: {
            in: countryList,
          },
        },
      };
    }

    const [shops, total] = await Promise.all([
      prisma.shop.findMany({
        where: filters,
        skip,
        take: parsedLimit,

        include: {
          seller: {
            select: {
              id: true,
              name: true,
              country: true,
              createdAt: true,
            },
          },

          products: true,
          reviews: true,
          avatar: true,
        },

        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
      }),

      prisma.shop.count({
        where: filters,
      }),
    ]);

    const totalPages = Math.ceil(total / parsedLimit);

    return res.status(200).json({
      success: true,
      shops,
      pagination: {
        total,
        page: parsedPage,
        currentPage: parsedPage,
        limit: parsedLimit,
        totalPages,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const searchProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const query = req.query.q as string;
    if (!query || query.trim() === '') {
      return next(new ValidationError('Search query is required'));
    }
    const products = await prisma.products.findMany({
      where: {
        OR: [
          {
            title: { contains: query, mode: 'insensitive' },
          },
          {
            short_description: { contains: query, mode: 'insensitive' },
          },
        ],
      },
      select: {
        id: true,
        title: true,
        slug: true,
      },
      take: 10,
      orderBy: {
        createdAt: 'desc',
      },
    });
    res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    return next(error);
  }
};

export const topShops = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const topShopSales = await prisma.products.groupBy({
      by: ['shopId'],
      where: {
        isDeleted: false,
        status: 'Active',
      },
      _sum: {
        total_sales: true,
      },
      orderBy: {
        _sum: {
          total_sales: 'desc',
        },
      },
      take: 10,
    });

    const shopIds = topShopSales.map((item) => item.shopId);

    const shops = await prisma.shop.findMany({
      where: {
        id: {
          in: shopIds,
        },
      },
      select: {
        id: true,
        name: true,
        avatar: {
          select: {
            url: true,
          },
        },
        coverBanner: true,
        category: true,
        address: true,
        rating: true,
        bio: true,
      },
    });

    const shopsWithSales = shops
      .map((shop) => {
        const sales = topShopSales.find(
          (item) => item.shopId === shop.id,
        );

        return {
          ...shop,
          totalSales: sales?._sum.total_sales ?? 0,
        };
      })
      .sort((a, b) => b.totalSales - a.totalSales);

    res.status(200).json({
      success: true,
      shops: shopsWithSales,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSellerDetails = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    if (!id) {
      return next(new ValidationError("Shop ID is required"));
    }

    const shop = await prisma.shop.findUnique({
      where: { id },
      include: {
        avatar: true,
        seller: {
          select: {
            id: true,
            name: true,
            country: true,
            createdAt: true,
          },
        },
        products: {
          where: {
            isDeleted: false,
          },
          include: {
            images: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        },
        reviews: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!shop) {
      return next(new NotFoundError("Shop not found"));
    }

    const followersCount = await prisma.followers.count({
      where: {
        shopId: shop.id,
      },
    });

    return res.status(200).json({
      success: true,
      shop,
      followersCount,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSellerProducts = async (
  req: Request<{ shopId: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { shopId } = req.params;
    const page = Math.max(parseInt(String(req.query.page || "1"), 10) || 1, 1);
    const limit = Math.max(
      parseInt(String(req.query.limit || "10"), 10) || 10,
      1
    );
    const skip = (page - 1) * limit;

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    const [products, total] = await Promise.all([
      prisma.products.findMany({
        where: {
          shopId,
          ...regularProductFilter,
        },
        skip,
        take: limit,
        include: {
          images: true,
          shop: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      prisma.products.count({
        where: {
          shopId,
          ...regularProductFilter,
        },
      }),
    ]);

    return res.status(200).json({
      success: true,
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getSellerEvents = async (
  req: Request<{ shopId: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { shopId } = req.params;
    const page = Math.max(parseInt(String(req.query.page || "1"), 10) || 1, 1);
    const limit = Math.max(
      parseInt(String(req.query.limit || "10"), 10) || 10,
      1
    );
    const skip = (page - 1) * limit;

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    const eventFilter = getActiveEventFilter();

    const [products, total] = await Promise.all([
      prisma.products.findMany({
        where: {
          shopId,
          ...eventFilter,
        },
        skip,
        take: limit,
        include: {
          images: true,
          shop: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      prisma.products.count({
        where: {
          shopId,
          ...eventFilter,
        },
      }),
    ]);

    return res.status(200).json({
      success: true,
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const checkIsFollowing = async (
  req: Request<{ shopId: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { shopId } = req.params;
    const userId = (req as Request & { user?: { id?: string } }).user?.id;

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    if (!userId) {
      return res.status(200).json({
        success: true,
        isFollowing: null,
      });
    }

    const record = await prisma.followers.findFirst({
      where: {
        userId,
        shopId,
      },
    });

    return res.status(200).json({
      success: true,
      isFollowing: record,
    });
  } catch (error) {
    return next(error);
  }
};

export const followShop = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { shopId } = req.body as { shopId?: string };
    const userId = (req as Request & { user?: { id?: string } }).user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    const existing = await prisma.followers.findFirst({
      where: { userId, shopId },
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        message: "Already following shop",
        follower: existing,
      });
    }

    const follower = await prisma.followers.create({
      data: {
        userId,
        shopId,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Shop followed successfully",
      follower,
    });
  } catch (error) {
    return next(error);
  }
};

export const unfollowShop = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { shopId } = req.body as { shopId?: string };
    const userId = (req as Request & { user?: { id?: string } }).user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    await prisma.followers.deleteMany({
      where: {
        userId,
        shopId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Shop unfollowed successfully",
    });
  } catch (error) {
    return next(error);
  }
};

// ===== Seller dashboard / shop profile additions =====
// All private operations resolve the shop using the authenticated seller.
// Do not accept a shopId or sellerId from the body for owner operations.
const dashboardObjectId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

const requireDashboardShop = async (req: Request) => {
  const sellerId = req.seller?.id;
  if (!dashboardObjectId(sellerId)) {
    throw new ValidationError('Seller authentication required');
  }
  const shop = await prisma.shop.findUnique({ where: { sellerId } });
  if (!shop) throw new NotFoundError('Seller shop not found');
  return shop;
};

const dashboardProfileSelect = {
  id: true, name: true, bio: true, category: true,
  coverBanner: true, address: true, opening_hours: true,
  website: true, social_links: true, rating: true,
  createdAt: true, updatedAt: true,
  avatar: { select: { id: true, url: true } },
  seller: { select: { id: true, name: true, country: true, createdAt: true } },
  _count: { select: { followers: true, reviews: true } },
} satisfies Prisma.ShopSelect;

const getDashboardProfile = (id: string) =>
  prisma.shop.findUniqueOrThrow({ where: { id }, select: dashboardProfileSelect });

const dashboardRegularFilter = (shopId: string): Prisma.productsWhereInput => ({
  shopId,
  isDeleted: false,
  OR: [
    { starting_date: null },
    { starting_date: { isSet: false } },
    { ending_date: null },
    { ending_date: { isSet: false } },
  ],
});

const dashboardOfferFilter = (shopId: string): Prisma.productsWhereInput => ({
  shopId,
  ...getActiveEventFilter(),
});

export const getMyShopProfile = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { id } = await requireDashboardShop(req);
    const [shop, productsCount, offersCount, average] = await Promise.all([
      getDashboardProfile(id),
      prisma.products.count({ where: dashboardRegularFilter(id) }),
      prisma.products.count({ where: dashboardOfferFilter(id) }),
      prisma.shopReviews.aggregate({ where: { shopId: id }, _avg: { rating: true } }),
    ]);
    return res.status(200).json({
      success: true,
      shop: { ...shop, rating: average._avg.rating ?? shop.rating },
      followersCount: shop._count.followers,
      reviewsCount: shop._count.reviews,
      productsCount,
      offersCount,
    });
  } catch (error) {
    return next(error);
  }
};

const optionalProfileText = (value: unknown, label: string, max: number) => {
  if (value === null) return null;
  if (typeof value !== 'string' || value.trim().length > max) {
    throw new ValidationError('Invalid ' + label);
  }
  return value.trim() || null;
};

const profileUrl = (value: unknown, label: string): string | null => {
  const text = optionalProfileText(value, label, 2048);
  if (!text) return null;
  try {
    const url = new URL(text);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
      throw new Error('Unsupported URL');
    }
    return url.toString();
  } catch {
    throw new ValidationError(label + ' must be an absolute HTTP or HTTPS URL');
  }
};

const profileSocialLinks = (value: unknown): Prisma.InputJsonValue => {
  // Support both existing array format and keyed social link objects.
  if (value === null) return [];
  if (Array.isArray(value)) {
    if (value.length > 10) throw new ValidationError('Maximum 10 social links');
    return value.map((link) => {
      if (!link || typeof link !== 'object') throw new ValidationError('Invalid social link');
      const platform = optionalProfileText(link.platform, 'social platform', 40);
      const url = profileUrl(link.url, 'social URL');
      if (!platform || !url) throw new ValidationError('Social links require platform and url');
      return { platform, url };
    });
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length > 10) throw new ValidationError('Maximum 10 social links');
    return Object.fromEntries(entries.map(([key, url]) => {
      if (!/^[a-z0-9_-]{1,40}$/i.test(key) || ['__proto__','constructor','prototype'].includes(key)) {
        throw new ValidationError('Invalid social platform');
      }
      return [key, profileUrl(url, 'social URL')];
    }));
  }
  throw new ValidationError('Invalid social links');
};

export const updateMyShopProfile = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { id } = await requireDashboardShop(req);
    const body = req.body ?? {};
    const data: Prisma.ShopUpdateInput = {};
    if (body.name !== undefined) {
      const name = optionalProfileText(body.name, 'shop name', 100);
      if (!name) throw new ValidationError('Shop name is required');
      data.name = name;
    }
    if (body.category !== undefined) {
      const category = optionalProfileText(body.category, 'category', 100);
      if (!category) throw new ValidationError('Category is required');
      const config = await prisma.site_config.findFirst({ select: { categories: true } });
      if (config && !config.categories.includes(category)) {
        throw new ValidationError('Choose a valid shop category');
      }
      data.category = category;
    }
    if (body.bio !== undefined) data.bio = optionalProfileText(body.bio, 'bio', 1500);
    if (body.address !== undefined) data.address = optionalProfileText(body.address, 'address', 250);
    if (body.opening_hours !== undefined) data.opening_hours = optionalProfileText(body.opening_hours, 'opening hours', 150);
    if (body.website !== undefined) data.website = profileUrl(body.website, 'website');
    if (body.social_links !== undefined) data.social_links = profileSocialLinks(body.social_links);
    if (!Object.keys(data).length) throw new ValidationError('No supported profile fields provided');
    const shop = await prisma.shop.update({
      where: { id }, data, select: dashboardProfileSelect,
    });
    return res.status(200).json({ success: true, message: 'Shop profile updated', shop });
  } catch (error) {
    return next(error);
  }
};

// Same ImageKit integration as existing product image upload.
// Accept only a base64 data URL, not arbitrary remote URLs.
const dashboardImage = (value: unknown) => {
  if (typeof value !== 'string' || value.length > 7_100_000) {
    throw new ValidationError('Image must be no larger than 5 MB');
  }
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 !== 0) {
    throw new ValidationError('Upload a JPEG, PNG or WebP image');
  }
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length > 5 * 1024 * 1024) throw new ValidationError('Image exceeds 5 MB');
  const signatureOk =
    match[1] === 'jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 :
    match[1] === 'png' ? bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) :
    bytes.subarray(0,4).toString() === 'RIFF' && bytes.subarray(8,12).toString() === 'WEBP';
  if (!signatureOk) throw new ValidationError('Invalid image content');
  return { file: value, ext: match[1] === 'jpeg' ? 'jpg' : match[1] };
};

const changeShopImage =
  (kind: "cover" | "avatar") =>
  async (req: Request, res: Response, next: NextFunction) => {
    let newFileId: string | undefined;
    let committed = false;

    try {
      const { id } = await requireDashboardShop(req);

      const { file, ext } = dashboardImage(req.body?.fileName);

      const uploaded = await imagekit.files.upload({
        file,
        fileName: `shop-${kind}-${id}-${Date.now()}.${ext}`,
        folder: `/shops/${kind}`,
      });

      const { url, fileId } = uploaded;

      newFileId = fileId;

      if (!url || !fileId) {
        throw new Error("Failed to upload image to ImageKit");
      }

      if (kind === "cover") {
        await prisma.shop.update({
          where: {
            id,
          },
          data: {
            coverBanner: url,
          },
        });
      } else {
        await prisma.image.upsert({
          where: {
            shopId: id,
          },
          create: {
            shopId: id,
            url,
            fileId,
          },
          update: {
            url,
            fileId,
          },
        });
      }

      committed = true;

      const shop = await getDashboardProfile(id);

      return res.status(200).json({
        success: true,
        message: `Shop ${kind} updated successfully`,
        shop,
      });
    } catch (error) {
      if (newFileId && !committed) {
        console.error(
          "Shop image upload needs storage audit:",
          newFileId
        );
      }

      return next(error);
    }
  };

export const updateMyShopCover = changeShopImage("cover");

export const updateMyShopAvatar = changeShopImage("avatar");

export const getMyShopContent = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { id } = await requireDashboardShop(req);
    const tab = String(req.query.tab ?? 'products');
    const page = Math.min(10000, Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1));
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit ?? '12'), 10) || 12));
    const skip = (page - 1) * limit;
    if (!['products','offers','reviews'].includes(tab)) {
      throw new ValidationError('Invalid tab');
    }
    if (tab === 'reviews') {
      const where = { shopId: id };
      const [items, total] = await Promise.all([
        prisma.shopReviews.findMany({
          where, orderBy: { createdAt: 'desc' }, skip, take: limit,
          // Resolve users below so imported/deleted customers do not crash the whole screen.
          select: { id: true, userId: true, rating: true, reviews: true, createdAt: true, updatedAt: true },
        }),
        prisma.shopReviews.count({ where }),
      ]);
      const users = await prisma.user.findMany({
        where: { id: { in: [...new Set(items.map(item => item.userId))] } },
        select: { id: true, name: true, avatar: { select: { url: true } } },
      });
      const byId = new Map(users.map(user => [user.id, user]));
      return res.status(200).json({
        success: true, tab, items: items.map(item => ({ ...item, user: byId.get(item.userId) ?? null })),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    }
    const where = tab === 'offers' ? dashboardOfferFilter(id) : dashboardRegularFilter(id);
    const [items, total] = await Promise.all([
      prisma.products.findMany({
        where, orderBy: { createdAt: 'desc' }, skip, take: limit,
        select: {
          id: true, title: true, slug: true, category: true, subCategory: true,
          sale_price: true, regular_price: true, stock: true, ratings: true, status: true,
          total_sales: true, starting_date: true, ending_date: true, createdAt: true,
          images: { select: { id: true, url: true }, take: 1 },
        },
      }),
      prisma.products.count({ where }),
    ]);
    return res.status(200).json({
      success: true, tab, items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return next(error);
  }
};

const normalizeShopDevice = (device: unknown, userAgent = '') => {
  const text = typeof device === 'string' ? device.toLowerCase().trim() : '';
  if (['mobile','phone','smartphone','android','iphone'].includes(text)) return 'Mobile';
  if (['tablet','ipad'].includes(text)) return 'Tablet';
  if (['desktop','laptop','computer','pc'].includes(text)) return 'Desktop';
  if (/ipad|tablet|android(?!.*mobile)/i.test(userAgent)) return 'Tablet';
  if (/mobile|iphone|ipod|android/i.test(userAgent)) return 'Mobile';
  if (/windows|macintosh|linux|cros/i.test(userAgent)) return 'Desktop';
  return 'Unknown';
};

const analyticsLabel = (value: unknown, max = 80) =>
  typeof value === 'string' && value.trim().length <= max ? value.trim() || null : null;

// Replaces the old function: preserve success response for anonymous visitors,
// but never trust a userId supplied by the client to write analytics.
export const trackShopVisit = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { shopId, action, country, city, device } = req.body ?? {};
    if (!dashboardObjectId(shopId)) throw new ValidationError('Valid shop ID required');
    const shop = await prisma.shop.findUnique({ where: { id: shopId }, select: { id: true } });
    if (!shop) throw new NotFoundError('Shop not found');
    const userId = req.role === 'user' ? (req as Request & { user?: { id?: string } }).user?.id : undefined;
    const coarseCountry = analyticsLabel(country);
    const coarseCity = analyticsLabel(city);
    const deviceType = normalizeShopDevice(device, req.get('user-agent') || '');
    const tracked = { userId: userId ?? null, shopId, action: analyticsLabel(action, 50) || 'shop_visit',
      country: coarseCountry, city: coarseCity, device: deviceType };
    if (!dashboardObjectId(userId)) {
      return res.status(200).json({ success: true, tracked, persisted: false });
    }
    // If the authenticated account was deleted, don't write broken references.
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) return res.status(200).json({ success: true, tracked, persisted: false });
    const location = {
      ...(coarseCountry ? { country: coarseCountry } : {}),
      ...(coarseCity ? { city: coarseCity } : {}),
      ...(deviceType !== 'Unknown' ? { device: deviceType } : {}),
    };
    await prisma.uniqueShopVisitors.upsert({
      where: { userId_shopId: { userId, shopId } },
      create: { userId, shopId, ...location, visitedAt: new Date() },
      update: { ...location, visitedAt: new Date() },
    });
    return res.status(200).json({ success: true, tracked, persisted: true });
  } catch (error) {
    return next(error);
  }
};

const dashboardDay = (date: Date) => date.toISOString().slice(0, 10);
const paidDashboardStatus = (status: string) => ['paid','succeeded','completed'].includes(status.toLowerCase());
const roundDashboardMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const distribution = (labels: string[]) => {
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, value]) => ({ name, value, percentage: labels.length ? roundDashboardMoney(100 * value / labels.length) : 0 }));
};

export const getMyShopStatistics = async (
  req: Request, res: Response, next: NextFunction
) => {
  try {
    const { id } = await requireDashboardShop(req);
    const days = Number(req.query.days ?? 30);
    if (![7, 30, 90].includes(days)) throw new ValidationError('days must be 7, 30 or 90');
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days + 1));
    const orderWhere = { shopId: id, createdAt: { gte: start, lte: now } };
    const [orders, visits, totalProducts, followersCount, stockSales] = await Promise.all([
      prisma.orders.findMany({
        where: orderWhere, orderBy: { createdAt: 'desc' },
        select: { id: true, userId: true, total: true, status: true, deliveryStatus: true, createdAt: true },
      }),
      prisma.uniqueShopVisitors.findMany({
        where: { shopId: id, visitedAt: { gte: start, lte: now } },
        select: { userId: true, country: true, device: true },
      }),
      prisma.products.count({ where: { shopId: id, isDeleted: false } }),
      prisma.followers.count({ where: { shopId: id } }),
      prisma.products.aggregate({ where: { shopId: id, isDeleted: false }, _sum: { total_sales: true } }),
    ]);
    const paid = orders.filter(order => paidDashboardStatus(order.status));
    const timeline = new Map<string, { date: string; revenue: number; orders: number }>();
    for (let i = 0; i < days; i++) {
      const day = dashboardDay(new Date(start.getTime() + i * 86400000));
      timeline.set(day, { date: day, revenue: 0, orders: 0 });
    }
    for (const order of orders) {
      const bucket = timeline.get(dashboardDay(order.createdAt));
      if (!bucket) continue;
      bucket.orders++;
      if (paidDashboardStatus(order.status)) bucket.revenue = roundDashboardMoney(bucket.revenue + order.total);
    }
    const recent = orders.slice(0, 10);
    const customers = await prisma.user.findMany({
      where: { id: { in: [...new Set(recent.map(order => order.userId))] } },
      select: { id: true, name: true, avatar: { select: { url: true } } },
    });
    const byId = new Map(customers.map(customer => [customer.id, customer]));
    const totalRevenue = roundDashboardMoney(paid.reduce((sum, order) => sum + order.total, 0));
    return res.status(200).json({
      success: true, currency: 'USD',
      period: { days, from: start, to: now, timezone: 'UTC' },
      summary: {
        totalRevenue, totalOrders: orders.length, paidOrders: paid.length,
        totalVisitors: visits.length, totalProducts, followersCount,
        totalSales: stockSales._sum.total_sales ?? 0,
      },
      revenue: [...timeline.values()],
      deviceUsage: distribution(visits.map(visit => normalizeShopDevice(visit.device))),
      visitorDistribution: distribution(visits.map(visit => visit.country || 'Unknown')),
      recentOrders: recent.map(order => ({
        ...order, customer: byId.get(order.userId) ?? { id: order.userId, name: 'Customer unavailable', avatar: null },
      })),
    });
  } catch (error) {
    return next(error);
  }
};
