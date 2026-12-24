
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { createPortal } from "react-dom";

import {
  Heart,
  Eye,
  ShoppingCart,
  ShoppingBag,
  Package,
  Clock,
  Check,
} from "lucide-react";

import Rating from "../rating";
import ProductDetailsCard from "./product-details.card";

import { useStore } from "@/store";
import { useUser } from "@/hooks/useUser";
import useLocationTracking from "@/hooks/useLocationTracking";
import useDeviceTracking from "@/hooks/useDeviceTracking";

type ProductImage = {
  id: string;
  url: string;
};

export type Product = {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  detailed_description?: string;
  images: ProductImage[];
  sale_price: number;
  regular_price: number;
  ratings: number;
  stock: number;
  total_sales: number;
  category?: string;
  subCategory?: string;
  shopId?: string;
  colors?: string[];
  sizes?: string[];
  brand?: string | null;
  starting_date?: string | null;
  ending_date?: string | null;
  shop?: {
    id: string;
    name: string;
  };
};

interface ProductCardProps {
  product: Product;
  isEvent?: boolean;
}

const ProductCard = ({
  product,
  isEvent = false,
}: ProductCardProps) => {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  const cart = useStore((state) => state.cart);
  const wishlist = useStore((state) => state.wishlist);

  const addToCart = useStore((state) => state.addToCart);

  const addToWishlist = useStore(
    (state) => state.addToWishlist,
  );

  const removeFromWishlist = useStore(
    (state) => state.removeFromWishlist,
  );

  const { user } = useUser();
  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();

  const isInCart = cart.some(
    (item) => item.id === product.id,
  );

  const isInWishlist = wishlist.some(
    (item) => item.id === product.id,
  );

  const imageUrl = product.images?.[0]?.url;

  const isOutOfStock = product.stock <= 0;

  const isLimitedStock =
    product.stock > 0 && product.stock <= 5;

  const hasOptions =
    Boolean(product.colors?.length) ||
    Boolean(product.sizes?.length);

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

  const eventStart = product.starting_date
    ? new Date(product.starting_date).getTime()
    : null;

  const eventEnd = product.ending_date
    ? new Date(product.ending_date).getTime()
    : null;

  const hasEvent =
    isEvent || Boolean(product.ending_date);

  useEffect(() => {
    if (!hasEvent) return;

    setNow(Date.now());

    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(interval);
  }, [hasEvent]);

  const isExpired =
    hasEvent &&
    now !== null &&
    eventEnd !== null &&
    now >= eventEnd;

  const isUpcoming =
    hasEvent &&
    now !== null &&
    eventStart !== null &&
    now < eventStart;

  const remaining =
    now !== null && eventEnd !== null
      ? Math.max(0, eventEnd - now)
      : null;

  const days =
    remaining !== null
      ? Math.floor(remaining / 86400000)
      : 0;

  const hours =
    remaining !== null
      ? Math.floor((remaining / 3600000) % 24)
      : 0;

  const minutes =
    remaining !== null
      ? Math.floor((remaining / 60000) % 60)
      : 0;

  const seconds =
    remaining !== null
      ? Math.floor((remaining / 1000) % 60)
      : 0;

  const storeProduct = {
    ...product,
    category: product.category ?? "",
    shopId: product.shopId ?? product.shop?.id ?? "",
    colors: product.colors ?? [],
    sizes: product.sizes ?? [],
    quantity: 1,
  };

  const handleWishlist = () => {
    if (isInWishlist) {
      removeFromWishlist(
        product.id,
        user,
        location,
        deviceInfo,
      );

      return;
    }

    addToWishlist(
      storeProduct,
      user,
      location,
      deviceInfo,
    );
  };

  const handleAddToCart = () => {
    if (
      isOutOfStock ||
      isExpired ||
      isUpcoming ||
      isInCart
    ) {
      return;
    }

    if (hasOptions) {
      setOpen(true);
      return;
    }

    addToCart(
      storeProduct,
      user,
      location,
      deviceInfo,
    );
  };

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-background transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">
      {/* Product image */}

      <div className="relative aspect-square overflow-hidden bg-surface">
        <Link
          href={`/product/${product.slug}`}
          aria-label={`View ${product.title}`}
          className="absolute inset-0"
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={product.title}
              fill
              sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
              className="object-contain p-5 transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-text">
              <Package size={48} strokeWidth={1.2} />
            </div>
          )}
        </Link>

        {/* Product badges */}

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-2">
          {discountPercentage > 0 && (
            <span className="rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-white">
              -{discountPercentage}%
            </span>
          )}

          {hasEvent && !isExpired && (
            <span className="rounded-md border border-primary/20 bg-background px-2.5 py-1 text-[11px] font-semibold text-primary">
              SPECIAL OFFER
            </span>
          )}
        </div>

        {/* Action buttons */}

        <div className="absolute right-3 top-3 z-10 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleWishlist}
            aria-pressed={isInWishlist}
            aria-label={
              isInWishlist
                ? "Remove from wishlist"
                : "Add to wishlist"
            }
            title={
              isInWishlist
                ? "Remove from wishlist"
                : "Add to wishlist"
            }
            className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-background shadow-sm transition hover:border-primary hover:text-primary"
          >
            <Heart
              size={17}
              className={
                isInWishlist
                  ? "fill-primary text-primary"
                  : "text-primary-text"
              }
            />
          </button>

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`Quick view ${product.title}`}
            title="Quick View"
            className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-primary-text shadow-sm transition hover:border-primary hover:text-primary"
          >
            <Eye size={17} />
          </button>
        </div>

        {/* Stock status */}

        {isOutOfStock ? (
          <span className="absolute bottom-3 left-3 rounded-md bg-primary-text px-2.5 py-1 text-[11px] font-medium text-white">
            Out of Stock
          </span>
        ) : isLimitedStock ? (
          <span className="absolute bottom-3 left-3 rounded-md border border-primary/30 bg-background px-2.5 py-1 text-[11px] font-medium text-primary">
            Only {product.stock} left
          </span>
        ) : null}
      </div>

      {/* Product information */}

      <div className="flex flex-1 flex-col gap-3 p-3.5 sm:p-4">
        {product.shop?.name ? (
          <Link
            href={`/shop/${product.shop.id}`}
            className="truncate text-xs font-medium text-secondary-text hover:text-primary"
          >
            {product.shop.name}
          </Link>
        ) : (
          <span className="truncate text-xs text-secondary-text">
            {product.category || "Marketplace"}
          </span>
        )}

        <Link href={`/product/${product.slug}`}>
          <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-primary-text transition-colors hover:text-primary sm:text-base">
            {product.title}
          </h3>
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Rating rating={product.ratings} />

          {product.total_sales > 0 && (
            <span className="text-[11px] text-muted-text">
              {product.total_sales.toLocaleString()} sold
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-bold text-primary sm:text-xl">
            ${product.sale_price.toFixed(2)}
          </span>

          {product.regular_price >
            product.sale_price && (
            <span className="text-xs text-secondary-text line-through sm:text-sm">
              ${product.regular_price.toFixed(2)}
            </span>
          )}
        </div>

        {/* Event countdown */}

        {hasEvent && (
          <div className="rounded-lg border border-primary/10 bg-primary/5 p-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
              <Clock size={14} />

              {isExpired
                ? "Offer ended"
                : isUpcoming
                  ? "Coming soon"
                  : "Offer ends in"}
            </div>

            {!isExpired &&
              !isUpcoming &&
              remaining !== null && (
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {[
                    { value: days, label: "Days" },
                    { value: hours, label: "Hrs" },
                    { value: minutes, label: "Min" },
                    { value: seconds, label: "Sec" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-md bg-background px-1 py-1.5 text-center"
                    >
                      <p className="text-xs font-bold tabular-nums text-primary-text sm:text-sm">
                        {String(item.value).padStart(
                          2,
                          "0",
                        )}
                      </p>

                      <p className="text-[9px] text-muted-text">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
              )}
          </div>
        )}

        {/* Add to cart */}

        <div className="mt-auto pt-1">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={
              isOutOfStock ||
              isInCart ||
              isExpired ||
              isUpcoming
            }
            className={`flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-xs font-semibold transition sm:text-sm ${
              isInCart
                ? "border border-primary/20 bg-primary/5 text-primary"
                : "bg-primary text-white hover:brightness-95"
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            {isInCart ? (
              <Check size={16} />
            ) : hasOptions ? (
              <ShoppingBag size={16} />
            ) : (
              <ShoppingCart size={16} />
            )}

            {isOutOfStock
              ? "Out of Stock"
              : isExpired
                ? "Offer Ended"
                : isUpcoming
                  ? "Coming Soon"
                  : isInCart
                    ? "Added to Cart"
                    : hasOptions
                      ? "Select Options"
                      : "Add to Cart"}
          </button>
        </div>
      </div>

      {/* Quick view */}

      {open &&
        createPortal(
          <ProductDetailsCard
            data={product}
            setOpen={setOpen}
          />,
          document.body,
        )}
    </article>
  );
};

export default ProductCard;
