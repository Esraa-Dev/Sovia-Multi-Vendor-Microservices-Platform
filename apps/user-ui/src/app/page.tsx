"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import {
  ArrowRight,
  Store,
  LayoutGrid,
  Smartphone,
  Shirt,
  Armchair,
  Dumbbell,
  RefreshCw,
  PackageOpen,
  TrendingUp,
  Tag,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import ProductCard from "@/shared/components/cards/product-card";
import ShopCard from "@/shared/components/cards/shop.card";

import axiosInstance from "@/utils/axiosInstance";
import { useUser } from "@/hooks/useUser";
import Hero from "@/shared/modules/hero";

const categoryIcons: Record<string, LucideIcon> = {
  Electronics: Smartphone,
  Fashion: Shirt,
  "Home & Kitchen": Armchair,
  "Sports & Fitness": Dumbbell,
};

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
};

function SectionHeader({
  eyebrow,
  title,
  description,
  href,
  linkLabel = "View All",
}: SectionHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">
            {eyebrow}
          </p>
        )}

        <h2 className="text-xl font-semibold tracking-tight text-primary-text sm:text-2xl">
          {title}
        </h2>

        {description && (
          <p className="mt-2 text-sm leading-6 text-secondary-text">
            {description}
          </p>
        )}
      </div>

      {href && (
        <Link
          href={href}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary transition hover:underline"
        >
          {linkLabel}
          <ArrowRight size={17} />
        </Link>
      )}
    </div>
  );
}

function LoadingGrid({
  count = 4,
}: {
  count?: number;
}) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-xl border border-border bg-background p-3"
        >
          <div className="aspect-square rounded-lg bg-surface" />

          <div className="mt-4 h-3 w-1/3 rounded bg-border" />

          <div className="mt-3 h-4 w-3/4 rounded bg-border" />

          <div className="mt-3 h-4 w-1/2 rounded bg-border" />

          <div className="mt-4 h-10 rounded-lg bg-surface" />
        </div>
      ))}
    </div>
  );
}

function SectionState({
  error = false,
  onRetry,
  message,
}: {
  error?: boolean;
  onRetry?: () => void;
  message?: string;
}) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-5 py-8 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        {error ? (
          <RefreshCw size={23} />
        ) : (
          <PackageOpen size={24} />
        )}
      </div>

      <p className="text-sm font-medium text-primary-text">
        {message ||
          (error
            ? "Unable to load this section"
            : "Nothing to display yet")}
      </p>

      <p className="mt-2 text-xs text-secondary-text">
        {error
          ? "Please try again in a moment."
          : "Check back later for new arrivals."}
      </p>

      {error && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-primary-text hover:border-primary hover:text-primary"
        >
          <RefreshCw size={15} />
          Try Again
        </button>
      )}
    </div>
  );
}

type Product = React.ComponentProps<
  typeof ProductCard
>["product"];

type Shop = React.ComponentProps<
  typeof ShopCard
>["shop"];

type ProductSectionProps = SectionHeaderProps & {
  products: Product[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

function ProductSection({
  products,
  isLoading,
  isError,
  onRetry,
  ...header
}: ProductSectionProps) {
  return (
    <section>
      <SectionHeader {...header} />

      {isLoading ? (
        <LoadingGrid />
      ) : isError ? (
        <SectionState error onRetry={onRetry} />
      ) : products.length ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
          ))}
        </div>
      ) : (
        <SectionState />
      )}
    </section>
  );
}

export default function HomePage() {
  const { user } = useUser();

  const sellerUrl =
    process.env.NEXT_PUBLIC_BECOME_A_SELLER_URL;

  const layoutQuery = useQuery({
    queryKey: ["home-layout-data"],

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/get-layout-data",
      );

      return response.data?.layout ?? null;
    },

    staleTime: 1000 * 60 * 10,
  });

  const trendingQuery = useQuery<Product[]>({
    queryKey: ["home-trending-products"],

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/products/get-all-products",
        {
          params: {
            page: 1,
            limit: 8,
            type: "topSales",
          },
        },
      );

      return response.data?.products ?? [];
    },

    staleTime: 1000 * 60 * 5,
  });

  const latestQuery = useQuery<Product[]>({
    queryKey: ["home-latest-products"],

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/products/get-all-products",
        {
          params: {
            page: 1,
            limit: 8,
            type: "latest",
          },
        },
      );

      return response.data?.products ?? [];
    },

    staleTime: 1000 * 60 * 5,
  });

  const offersQuery = useQuery<Product[]>({
    queryKey: ["home-special-offers"],

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/products/get-all-events",
        {
          params: {
            page: 1,
            limit: 4,
            type: "latest",
          },
        },
      );

      return response.data?.products ?? [];
    },

    staleTime: 1000 * 60 * 3,
  });

  const shopsQuery = useQuery<Shop[]>({
    queryKey: ["home-top-shops"],

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/products/top-shops",
      );

      return response.data?.shops ?? [];
    },

    staleTime: 1000 * 60 * 5,
  });

  const recommendationQuery = useQuery<Product[]>({
    queryKey: ["recommended-products", user?.id],

    enabled: Boolean(user?.id),

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/recommendation/get-recommendation-products",
      );

      return response.data?.recommendations ?? [];
    },

    staleTime: 1000 * 60 * 10,
    retry: 1,
  });

  const layout = layoutQuery.data;

  const categories: string[] = Array.isArray(
    layout?.categories,
  )
    ? layout.categories
    : [];


  return (
    <div className="page-container space-y-14 py-6 sm:space-y-16 sm:py-8">
      {/* Hero section */}
<Hero/>
      {/* <section className="relative overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="grid min-h-[380px] items-center lg:grid-cols-2">
          <div className="relative z-10 px-6 py-10 sm:px-10 lg:px-14">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-2 text-xs font-medium text-primary">
              <Sparkles size={14} />
              Discover Your Marketplace
            </div>

            <h1 className="mt-6 max-w-xl text-3xl font-semibold leading-tight tracking-tight text-primary-text sm:text-4xl lg:text-5xl">
              Everything You Love.
              <span className="mt-2 block text-primary">
                All in One Place.
              </span>
            </h1>

            <p className="mt-5 max-w-md text-sm leading-7 text-secondary-text sm:text-base">
              Discover unique products from independent
              sellers, explore new collections, and find
              special offers across your favorite categories.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-white transition hover:brightness-95"
              >
                Shop Now
                <ArrowRight size={18} />
              </Link>

              <Link
                href="/shops"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-border bg-background px-6 text-sm font-medium text-primary-text transition hover:border-primary hover:text-primary"
              >
                <Store size={18} />
                Explore Stores
              </Link>
            </div>
          </div>

          <div className="relative min-h-64 overflow-hidden lg:h-full">
            {banner ? (
              <Image
                src={banner}
                alt="Marketplace featured collection"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            ) : (
              <div className="relative flex h-full min-h-64 items-center justify-center overflow-hidden bg-primary/5">
                <div className="absolute size-72 rounded-full border border-primary/10" />

                <div className="absolute size-56 rounded-full border border-primary/15" />

                <div className="relative flex size-40 rotate-6 items-center justify-center rounded-3xl border border-primary/10 bg-background text-primary shadow-sm">
                  <ShoppingBag
                    size={80}
                    strokeWidth={1.2}
                  />
                </div>

                <div className="absolute right-[15%] top-[20%] flex size-14 -rotate-12 items-center justify-center rounded-xl bg-background text-primary shadow-sm">
                  <Tag size={25} />
                </div>

                <div className="absolute bottom-[15%] left-[15%] flex size-14 rotate-12 items-center justify-center rounded-xl bg-background text-primary shadow-sm">
                  <Store size={25} />
                </div>
              </div>
            )}
          </div>
        </div>
      </section> */}

      {/* Categories */}

      <section>
        <SectionHeader
          eyebrow="Explore"
          title="Shop by Category"
          description="Find what you are looking for."
          href="/products"
        />

        {layoutQuery.isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-36 animate-pulse rounded-xl border border-border bg-surface"
              />
            ))}
          </div>
        ) : layoutQuery.isError ? (
          <SectionState
            error
            onRetry={() => layoutQuery.refetch()}
          />
        ) : categories.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {categories.slice(0, 12).map((category) => {
              const Icon =
                categoryIcons[category] || LayoutGrid;

              return (
                <Link
                  key={category}
                  href={`/products?category=${encodeURIComponent(category)}`}
                  className="group flex min-h-36 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-background p-4 text-center transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-sm"
                >
                  <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-white">
                    <Icon size={28} strokeWidth={1.6} />
                  </div>

                  <h3 className="text-sm font-medium text-primary-text">
                    {category}
                  </h3>
                </Link>
              );
            })}
          </div>
        ) : (
          <SectionState message="No categories available" />
        )}
      </section>

      {/* Trending products */}

      <ProductSection
        eyebrow="Customer Favorites"
        title="Trending Products"
        description="Explore our most popular products."
        href="/products"
        products={trendingQuery.data ?? []}
        isLoading={trendingQuery.isLoading}
        isError={trendingQuery.isError}
        onRetry={() => trendingQuery.refetch()}
      />

      {/* Promotional section */}

      <section className="relative overflow-hidden rounded-2xl border border-primary/10 bg-primary/5 px-6 py-10 sm:px-10">
        <div className="relative z-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
              <TrendingUp size={17} />
              Discover More
            </p>

            <h2 className="mt-3 text-2xl font-semibold text-primary-text sm:text-3xl">
              Great Finds. Better Deals.
            </h2>

            <p className="mt-3 max-w-lg text-sm leading-6 text-secondary-text">
              Explore special offers and discover exciting
              products from stores across our marketplace.
            </p>
          </div>

          <Link
            href="/offers"
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-white transition hover:brightness-95"
          >
            Explore Offers
            <ArrowRight size={18} />
          </Link>
        </div>

        <Tag
          size={190}
          strokeWidth={0.8}
          className="pointer-events-none absolute -bottom-12 right-24 rotate-12 text-primary/10"
        />
      </section>

      {/* Special offers */}

      <ProductSection
        eyebrow="Special Deals"
        title="Featured Offers"
        description="Discover promotional products from our sellers."
        href="/offers"
        products={offersQuery.data ?? []}
        isLoading={offersQuery.isLoading}
        isError={offersQuery.isError}
        onRetry={() => offersQuery.refetch()}
      />

      {/* Latest products */}

      <ProductSection
        eyebrow="Just Arrived"
        title="Latest Products"
        description="Discover the newest additions to our marketplace."
        href="/products"
        products={latestQuery.data ?? []}
        isLoading={latestQuery.isLoading}
        isError={latestQuery.isError}
        onRetry={() => latestQuery.refetch()}
      />

      {/* Personalized recommendations */}

      {user?.id && (
        <ProductSection
          eyebrow="Selected for You"
          title="Recommended Products"
          description="Discover products you may be interested in."
          href="/products"
          products={recommendationQuery.data ?? []}
          isLoading={recommendationQuery.isLoading}
          isError={recommendationQuery.isError}
          onRetry={() => recommendationQuery.refetch()}
        />
      )}

      {/* Top shops */}

      <section>
        <SectionHeader
          eyebrow="Our Marketplace"
          title="Top Stores"
          description="Discover popular independent sellers."
          href="/shops"
          linkLabel="Explore All Stores"
        />

        {shopsQuery.isLoading ? (
          <LoadingGrid />
        ) : shopsQuery.isError ? (
          <SectionState
            error
            onRetry={() => shopsQuery.refetch()}
          />
        ) : shopsQuery.data?.length ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {shopsQuery.data.slice(0, 8).map((shop) => (
              <ShopCard key={shop.id} shop={shop} />
            ))}
          </div>
        ) : (
          <SectionState message="No stores available yet" />
        )}
      </section>

      {/* Become a seller */}

      {sellerUrl && (
        <section className="rounded-2xl border border-border bg-surface p-6 sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Store size={32} strokeWidth={1.6} />
              </div>

              <div>
                <h2 className="text-xl font-semibold text-primary-text sm:text-2xl">
                  Grow Your Business With Us
                </h2>

                <p className="mt-2 max-w-xl text-sm leading-6 text-secondary-text">
                  Create your own store, showcase your products,
                  and reach customers through our marketplace.
                </p>
              </div>
            </div>

            <Link
              href={sellerUrl}
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-white transition hover:brightness-95"
            >
              Become a Seller
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}