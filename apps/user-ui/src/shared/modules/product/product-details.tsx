"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  ChevronRight,
  Heart,
  ShoppingCart,
  Minus,
  Plus,
  Package,
  Store,
  ArrowUpRight,
  Share2,
  ShieldCheck,
  Check,
  Tag,
  Clock,
} from "lucide-react";

import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { useStore } from "@/store";
import { useUser } from "@/hooks/useUser";
import useLocationTracking from "@/hooks/useLocationTracking";
import useDeviceTracking from "@/hooks/useDeviceTracking";

import axiosInstance from "@/utils/axiosInstance";

import Rating from "@/shared/components/rating";

import ProductCard, {
  type Product,
} from "@/shared/components/cards/product-card";

interface ProductDetailsProps {
  productInfo: Product & {
    detailed_description?: string;
    warranty?: string | null;
    video_url?: string | null;
    tags?: string[];
    cashOnDelivery?: boolean;
    custom_specifications?: unknown;
    custom_properties?: unknown;

    shop?: {
      id: string;
      name: string;
      avatar?: {
        url: string;
      } | null;
      rating?: number;
      category?: string;
    };
  };
}

const ProductDetails = ({
  productInfo,
}: ProductDetailsProps) => {
  const product = productInfo;

  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [selectedColor, setSelectedColor] =
    useState("");

  const [selectedSize, setSelectedSize] =
    useState("");

  const [activeTab, setActiveTab] = useState<
    "description" | "specifications"
  >("description");

  const [now, setNow] = useState<number | null>(
    null,
  );

  const { user } = useUser();
  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();

  const cart = useStore((state) => state.cart);
  const wishlist = useStore((state) => state.wishlist);

  const addToCart = useStore((state) => state.addToCart);

  const addToWishlist = useStore(
    (state) => state.addToWishlist,
  );

  const removeFromWishlist = useStore(
    (state) => state.removeFromWishlist,
  );

  const colors = product.colors ?? [];
  const sizes = product.sizes ?? [];
  const images = product.images ?? [];

  const isInWishlist = wishlist.some(
    (item) => item.id === product.id,
  );

  const existingCartItem = cart.find(
    (item) => item.id === product.id,
  );

  const isInCart = Boolean(existingCartItem);

  const isOutOfStock = product.stock <= 0;

  const discountPercentage =
    product.regular_price > product.sale_price &&
    product.regular_price > 0
      ? Math.round(
          ((product.regular_price -
            product.sale_price) /
            product.regular_price) *
            100,
        )
      : 0;

  useEffect(() => {
    setActiveImage(0);
    setQuantity(1);
    setSelectedColor("");
    setSelectedSize("");
    setActiveTab("description");
  }, [product.id]);

  useEffect(() => {
    if (
      !product.starting_date &&
      !product.ending_date
    ) {
      return;
    }

    setNow(Date.now());

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, [product.starting_date, product.ending_date]);

  const isExpired =
    now !== null && product.ending_date
      ? new Date(product.ending_date).getTime() <= now
      : false;

  const isUpcoming =
    now !== null && product.starting_date
      ? new Date(product.starting_date).getTime() > now
      : false;

  const relatedProductsQuery = useQuery<Product[]>({
    queryKey: [
      "related-products",
      product.category,
      product.id,
    ],

    enabled: Boolean(product.category),

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/products/get-filtered-products",
        {
          params: {
            page: 1,
            limit: 5,
            categories: product.category,
          },
        },
      );

      return (
        (response.data?.products ?? []) as Product[]
      )
        .filter((item) => item.id !== product.id)
        .slice(0, 4);
    },

    staleTime: 1000 * 60 * 5,
  });

  const storeProduct = {
    ...product,
    category: product.category ?? "",
    shopId: product.shopId ?? product.shop?.id ?? "",
    colors,
    sizes,
    quantity,
    selectedColor: selectedColor || undefined,
    selectedSize: selectedSize || undefined,
  };

  const handleAddToCart = () => {
    if (isOutOfStock || isExpired || isUpcoming) {
      toast.error("This product is unavailable.");
      return;
    }

    if (isInCart) {
      toast.error("This product is already in your cart.");
      return;
    }

    if (colors.length > 0 && !selectedColor) {
      toast.error("Please select a color.");
      return;
    }

    if (sizes.length > 0 && !selectedSize) {
      toast.error("Please select a size.");
      return;
    }

    if (quantity < 1 || quantity > product.stock) {
      toast.error("Invalid quantity.");
      return;
    }

    addToCart(
      storeProduct,
      user,
      location,
      deviceInfo,
      quantity,
    );

    toast.success("Product added to your cart.");
  };

  const handleWishlist = () => {
    if (isInWishlist) {
      removeFromWishlist(
        product.id,
        user,
        location,
        deviceInfo,
      );

      toast.success("Removed from wishlist.");
    } else {
      addToWishlist(
        storeProduct,
        user,
        location,
        deviceInfo,
      );

      toast.success("Added to wishlist.");
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.title,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(
          window.location.href,
        );

        toast.success("Product link copied.");
      }
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === "AbortError"
      ) {
        return;
      }

      toast.error("Unable to share this product.");
    }
  };

  const specifications =
    product.custom_specifications &&
    typeof product.custom_specifications === "object" &&
    !Array.isArray(product.custom_specifications)
      ? Object.entries(
          product.custom_specifications,
        )
      : [];

  return (
    <section className="page-container space-y-10 py-8 sm:py-10">
      <nav className="flex flex-wrap items-center gap-2 text-sm">
        <Link
          href="/"
          className="text-secondary-text hover:text-primary"
        >
          Home
        </Link>

        <ChevronRight
          size={15}
          className="text-muted-text"
        />

        <Link
          href="/products"
          className="text-secondary-text hover:text-primary"
        >
          Products
        </Link>

        {product.category && (
          <>
            <ChevronRight
              size={15}
              className="text-muted-text"
            />

            <Link
              href={`/products?category=${encodeURIComponent(
                product.category,
              )}`}
              className="text-secondary-text hover:text-primary"
            >
              {product.category}
            </Link>
          </>
        )}

        <ChevronRight
          size={15}
          className="text-muted-text"
        />

        <span className="line-clamp-1 font-medium text-primary-text">
          {product.title}
        </span>
      </nav>

      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="min-w-0 space-y-4">
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface">
            {images[activeImage]?.url ? (
              <Image
                src={images[activeImage].url}
                alt={product.title}
                fill
                priority
                sizes="(max-width: 1023px) 100vw, 50vw"
                className="object-contain p-8"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-text">
                <Package
                  size={80}
                  strokeWidth={1}
                />
              </div>
            )}

            {discountPercentage > 0 && (
              <span className="absolute left-4 top-4 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white">
                -{discountPercentage}%
              </span>
            )}

            <button
              type="button"
              onClick={handleWishlist}
              aria-label="Toggle wishlist"
              aria-pressed={isInWishlist}
              className="absolute right-4 top-4 flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-background shadow-sm hover:text-primary"
            >
              <Heart
                size={21}
                className={
                  isInWishlist
                    ? "fill-primary text-primary"
                    : "text-primary-text"
                }
              />
            </button>
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {images.map((image, index) => (
                <button
                  key={image.id || index}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`View product image ${index + 1}`}
                  aria-pressed={activeImage === index}
                  className={`relative size-20 shrink-0 cursor-pointer overflow-hidden rounded-xl border bg-surface sm:size-24 ${
                    activeImage === index
                      ? "border-primary ring-1 ring-primary"
                      : "border-border hover:border-primary"
                  }`}
                >
                  <Image
                    src={image.url}
                    alt={`${product.title} ${index + 1}`}
                    fill
                    sizes="96px"
                    className="object-contain p-2"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            {product.brand && (
              <span className="text-sm font-medium text-primary">
                {product.brand}
              </span>
            )}

            <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-tight text-primary-text sm:text-3xl lg:text-4xl">
              {product.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Rating
                rating={product.ratings}
                size={18}
              />

              {product.total_sales > 0 && (
                <span className="text-sm text-secondary-text">
                  {product.total_sales.toLocaleString()} sold
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3 border-y border-border py-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-3xl font-bold text-primary sm:text-4xl">
                ${product.sale_price.toFixed(2)}
              </span>

              {product.regular_price >
                product.sale_price && (
                <span className="text-lg text-secondary-text line-through">
                  ${product.regular_price.toFixed(2)}
                </span>
              )}
            </div>

            {discountPercentage > 0 && (
              <p className="flex items-center gap-2 text-sm font-medium text-primary">
                <Tag size={16} />

                Save $
                {(
                  product.regular_price -
                  product.sale_price
                ).toFixed(2)}
              </p>
            )}

            <span
              className={`inline-flex rounded-full px-3 py-1.5 text-xs font-medium ${
                isOutOfStock
                  ? "bg-red-50 text-red-600"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {isOutOfStock
                ? "Out of Stock"
                : `${product.stock} available in stock`}
            </span>

            {(isExpired || isUpcoming) && (
              <div className="flex items-center gap-2 text-sm font-medium text-primary">
                <Clock size={16} />

                {isExpired
                  ? "This offer has ended."
                  : "This offer has not started yet."}
              </div>
            )}
          </div>

          {product.short_description && (
            <p className="whitespace-pre-line text-sm leading-7 text-secondary-text">
              {product.short_description}
            </p>
          )}

          {colors.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-primary-text">
                Select Color

                {selectedColor && (
                  <span className="ml-2 font-normal text-secondary-text">
                    {selectedColor}
                  </span>
                )}
              </h2>

              <div className="flex flex-wrap gap-3">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    title={color}
                    aria-label={`Select color ${color}`}
                    aria-pressed={selectedColor === color}
                    onClick={() =>
                      setSelectedColor(color)
                    }
                    style={{
                      backgroundColor: color,
                    }}
                    className={`flex size-9 cursor-pointer items-center justify-center rounded-full border border-border ${
                      selectedColor === color
                        ? "ring-2 ring-primary ring-offset-2"
                        : ""
                    }`}
                  >
                    {selectedColor === color && (
                      <Check
                        size={17}
                        className="rounded-full bg-background p-0.5 text-primary"
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {sizes.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-primary-text">
                Select Size
              </h2>

              <div className="flex flex-wrap gap-2">
                {sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={selectedSize === size}
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-12 cursor-pointer rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                      selectedSize === size
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-primary-text hover:border-primary"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-primary-text">
              Quantity
            </h2>

            <div className="flex w-fit items-center overflow-hidden rounded-lg border border-border">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() =>
                  setQuantity((previous) =>
                    Math.max(1, previous - 1),
                  )
                }
                className="flex size-11 cursor-pointer items-center justify-center hover:bg-surface disabled:opacity-40"
              >
                <Minus size={17} />
              </button>

              <span className="flex h-11 min-w-12 items-center justify-center border-x border-border text-sm font-semibold text-primary-text">
                {quantity}
              </span>

              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= product.stock}
                onClick={() =>
                  setQuantity((previous) =>
                    Math.min(
                      product.stock,
                      previous + 1,
                    ),
                  )
                }
                className="flex size-11 cursor-pointer items-center justify-center hover:bg-surface disabled:opacity-40"
              >
                <Plus size={17} />
              </button>
            </div>
          </div>

          <div className="flex gap-3">
            {isInCart ? (
              <Link
                href="/cart"
                className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white"
              >
                <Check size={19} />
                View Cart
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={
                  isOutOfStock ||
                  isExpired ||
                  isUpcoming
                }
                className="flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingCart size={19} />

                {isOutOfStock
                  ? "Out of Stock"
                  : isExpired
                    ? "Offer Ended"
                    : isUpcoming
                      ? "Coming Soon"
                      : "Add to Cart"}
              </button>
            )}

            <button
              type="button"
              onClick={handleWishlist}
              aria-label="Toggle wishlist"
              aria-pressed={isInWishlist}
              className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-background hover:border-primary"
            >
              <Heart
                size={20}
                className={
                  isInWishlist
                    ? "fill-primary text-primary"
                    : "text-primary-text"
                }
              />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Share product"
              className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-background hover:border-primary hover:text-primary"
            >
              <Share2 size={19} />
            </button>
          </div>

          {Boolean(
            product.warranty || product.cashOnDelivery,
          ) && (
            <div className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2">
              {product.warranty && (
                <div className="flex items-center gap-3">
                  <ShieldCheck
                    size={22}
                    className="shrink-0 text-primary"
                  />

                  <div>
                    <p className="text-xs font-semibold text-primary-text">
                      Warranty
                    </p>

                    <p className="mt-1 text-xs text-secondary-text">
                      {product.warranty}
                    </p>
                  </div>
                </div>
              )}

              {product.cashOnDelivery && (
                <div className="flex items-center gap-3">
                  <Package
                    size={22}
                    className="shrink-0 text-primary"
                  />

                  <div>
                    <p className="text-xs font-semibold text-primary-text">
                      Cash on Delivery
                    </p>

                    <p className="mt-1 text-xs text-secondary-text">
                      Available for this product
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {product.shop && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-background p-4 sm:p-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border bg-surface">
                  {product.shop.avatar?.url ? (
                    <Image
                      src={product.shop.avatar.url}
                      alt={product.shop.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-primary">
                      <Store size={22} />
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-xs text-secondary-text">
                    Sold by
                  </p>

                  <Link
                    href={`/shop/${product.shop.id}`}
                    className="mt-1 block truncate text-sm font-semibold text-primary-text hover:text-primary"
                  >
                    {product.shop.name}
                  </Link>
                </div>
              </div>

              <Link
                href={`/shop/${product.shop.id}`}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-primary-text hover:border-primary hover:text-primary"
              >
                Visit Store

                <ArrowUpRight size={15} />
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="flex overflow-x-auto border-b border-border">
          {[
            {
              key: "description" as const,
              label: "Description",
            },
            {
              key: "specifications" as const,
              label: "Specifications",
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`shrink-0 cursor-pointer border-b-2 px-5 py-4 text-sm font-medium sm:px-8 ${
                activeTab === tab.key
                  ? "border-primary text-primary"
                  : "border-transparent text-secondary-text hover:text-primary"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5 sm:p-8">
          {activeTab === "description" ? (
            <div>
              <h2 className="mb-4 text-lg font-semibold text-primary-text">
                About This Product
              </h2>

              <p className="whitespace-pre-line text-sm leading-8 text-secondary-text">
                {product.detailed_description ||
                  product.short_description ||
                  "No additional description available."}
              </p>

              {Boolean(product.tags?.length) && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {product.tags?.map((tag) => (
                    <Link
                      key={tag}
                      href={`/products?q=${encodeURIComponent(
                        tag,
                      )}`}
                      className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-secondary-text hover:border-primary hover:text-primary"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <h2 className="mb-5 text-lg font-semibold text-primary-text">
                Product Specifications
              </h2>

              <div className="overflow-hidden rounded-lg border border-border">
                {[
                  ["Brand", product.brand],
                  ["Category", product.category],
                  ["Subcategory", product.subCategory],
                  ["Warranty", product.warranty],
                  ...specifications,
                ]
                  .filter(
                    ([, value]) =>
                      value !== null &&
                      value !== undefined &&
                      value !== "",
                  )
                  .map(([key, value], index) => (
                    <div
                      key={`${String(key)}-${index}`}
                      className="grid grid-cols-[40%_60%] border-b border-border text-sm last:border-b-0"
                    >
                      <div className="break-words bg-surface p-3 font-medium capitalize text-primary-text sm:p-4">
                        {String(key).replaceAll("_", " ")}
                      </div>

                      <div className="break-words p-3 text-secondary-text sm:p-4">
                        {typeof value === "object"
                          ? JSON.stringify(value)
                          : String(value)}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {relatedProductsQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-xl border border-border bg-background"
            >
              <div className="aspect-square bg-surface" />

              <div className="space-y-3 p-4">
                <div className="h-4 rounded bg-border" />

                <div className="h-4 w-1/2 rounded bg-border" />
              </div>
            </div>
          ))}
        </div>
      ) : relatedProductsQuery.data?.length ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-primary-text">
                You May Also Like
              </h2>

              <p className="mt-2 text-sm text-secondary-text">
                Discover similar products from our marketplace.
              </p>
            </div>

            <Link
              href={`/products?category=${encodeURIComponent(
                product.category ?? "",
              )}`}
              className="flex items-center gap-2 text-sm font-medium text-primary"
            >
              View All

              <ArrowUpRight size={17} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            {relatedProductsQuery.data?.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
              />
            ))}
          </div>
        </section>
      ) : null}
    </section>
  );
};

export default ProductDetails;