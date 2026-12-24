
import Image from "next/image";
import Link from "next/link";

import {
  MapPin,
  Star,
  Users,
  ArrowUpRight,
  Store,
  ShoppingBag,
} from "lucide-react";

export interface ShopCardData {
  id: string;
  name: string;
  bio?: string | null;

  avatar?: {
    url: string;
  } | null;

  coverBanner?: string | null;
  address?: string | null;
  rating?: number | null;
  category?: string;
  followers?: number;
  totalSales?: number;

  _count?: {
    followers?: number;
    products?: number;
  };
}

const ShopCard = ({
  shop,
}: {
  shop: ShopCardData;
}) => {
  const followers =
    shop.followers ?? shop._count?.followers;

  const productsCount = shop._count?.products;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-background transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">
      <Link
        href={`/shop/${shop.id}`}
        className="relative block h-40 shrink-0 overflow-hidden bg-surface sm:h-44"
        aria-label={`Visit ${shop.name}`}
      >
        {shop.coverBanner ? (
          <Image
            src={shop.coverBanner}
            alt={`${shop.name} cover`}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="relative flex h-full items-center justify-center overflow-hidden bg-primary/5">
            <div className="absolute size-40 rounded-full border border-primary/10" />

            <div className="absolute size-28 rounded-full border border-primary/20" />

            <Store
              size={48}
              strokeWidth={1.3}
              className="text-primary"
            />
          </div>
        )}
      </Link>

      <div className="relative flex flex-1 flex-col p-5">
        {/* Avatar and rating */}

        <div className="-mt-12 flex items-end justify-between gap-3">
          <Link
            href={`/shop/${shop.id}`}
            className="relative size-18 shrink-0 overflow-hidden rounded-xl border-4 border-background bg-surface shadow-sm"
          >
            {shop.avatar?.url ? (
              <Image
                src={shop.avatar.url}
                alt={shop.name}
                fill
                sizes="72px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-primary/10 text-2xl font-semibold text-primary">
                {shop.name.charAt(0).toUpperCase()}
              </div>
            )}
          </Link>

          {typeof shop.rating === "number" &&
            shop.rating > 0 && (
              <div className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-primary-text">
                <Star
                  size={15}
                  className="fill-primary text-primary"
                />

                {shop.rating.toFixed(1)}
              </div>
            )}
        </div>

        {/* Store name */}

        <div className="mt-4">
          <Link href={`/shop/${shop.id}`}>
            <h3 className="truncate text-lg font-semibold text-primary-text transition-colors hover:text-primary">
              {shop.name}
            </h3>
          </Link>

          {shop.category && (
            <span className="mt-2 inline-flex rounded-md bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary">
              {shop.category}
            </span>
          )}
        </div>

        <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-secondary-text">
          {shop.bio ||
            "Discover products and collections from this independent store."}
        </p>

        {shop.address && (
          <div className="mt-4 flex items-center gap-2 text-xs text-muted-text">
            <MapPin
              size={16}
              className="shrink-0 text-primary"
            />

            <span className="truncate">
              {shop.address}
            </span>
          </div>
        )}

        {/* Store statistics */}

        {(followers !== undefined ||
          productsCount !== undefined ||
          shop.totalSales !== undefined) && (
          <div className="mt-5 flex flex-wrap items-center gap-4">
            {followers !== undefined && (
              <div className="flex items-center gap-1.5 text-xs text-secondary-text">
                <Users
                  size={15}
                  className="text-primary"
                />

                {followers.toLocaleString()} Followers
              </div>
            )}

            {productsCount !== undefined ? (
              <div className="flex items-center gap-1.5 text-xs text-secondary-text">
                <ShoppingBag
                  size={15}
                  className="text-primary"
                />

                {productsCount.toLocaleString()} Products
              </div>
            ) : shop.totalSales !== undefined ? (
              <div className="flex items-center gap-1.5 text-xs text-secondary-text">
                <ShoppingBag
                  size={15}
                  className="text-primary"
                />

                {shop.totalSales.toLocaleString()} Sold
              </div>
            ) : null}
          </div>
        )}

        {/* Visit store */}

        <div className="mt-auto pt-5">
          <Link
            href={`/shop/${shop.id}`}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-3 text-sm font-semibold text-primary-text transition-all hover:border-primary hover:bg-primary hover:text-white"
          >
            Visit Store

            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default ShopCard;
