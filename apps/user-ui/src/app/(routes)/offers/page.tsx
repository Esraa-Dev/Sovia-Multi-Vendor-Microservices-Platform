"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";

import {
  Clock,
  ChevronRight,
  ChevronLeft,
  PackageOpen,
  RefreshCw,
  ArrowRight,
} from "lucide-react";

import ProductCard, {
  type Product,
} from "@/shared/components/cards/product-card";

import axiosInstance from "@/utils/axiosInstance";

const LIMIT = 12;

interface OffersResponse {
  products: Product[];
  total?: number;
  totalPages?: number;
  currentPage?: number;
}

export default function OffersPage() {
  const [page, setPage] = useState(1);

  const [type, setType] = useState<
    "latest" | "topSales"
  >("latest");

  const offersQuery = useQuery<OffersResponse>({
    queryKey: ["website-offers", page, type],

    queryFn: async () => {
      const response =
        await axiosInstance.get<OffersResponse>(
          "/products/get-all-events",
          {
            params: {
              page,
              limit: LIMIT,
              type,
            },
          },
        );

      return response.data;
    },

    staleTime: 1000 * 60,
  });

  const now = Date.now();

  const offers = (
    offersQuery.data?.products ?? []
  ).filter((product) => {
    if (!product.starting_date || !product.ending_date) {
      return false;
    }

    const start = new Date(
      product.starting_date,
    ).getTime();

    const end = new Date(
      product.ending_date,
    ).getTime();

    return (
      start <= now &&
      end > now &&
      product.stock > 0
    );
  });

  const totalPages = Math.max(
    1,
    offersQuery.data?.totalPages ?? 1,
  );

  return (
    <section className="page-container space-y-8 py-8 sm:py-10">
      {/* Breadcrumb */}

      <div className="flex items-center gap-2 text-sm">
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

        <span className="font-medium text-primary-text">
          Special Offers
        </span>
      </div>
              

      {/* Offers hero */}
      <div className="grid overflow-hidden rounded-2xl border border-border bg-[#faf7f3] lg:grid-cols-2">
          <div className="flex flex-col items-start justify-center p-6 sm:p-10 lg:p-12">
           <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-primary" />
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              Marketplace Deals
            </span>
          </div>

            <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-primary-text sm:text-4xl lg:text-5xl">
              More Savings.
              <span className="mt-2 block text-primary">
                More Possibilities.
              </span>
            </h1>

            <p className="mt-5 max-w-md text-sm leading-7 text-secondary-text sm:text-base">
              Discover limited-time offers from independent
              sellers and find great products at special
              prices.
            </p>

            <div className="mt-6 flex items-center gap-2 text-sm font-medium text-primary">
              <Clock size={19} />
              Limited-time offers
            </div>
          </div>

        <div className="relative min-h-[240px] overflow-hidden sm:min-h-[300px] lg:min-h-[380px]">
            <Image
                      src="/special-offers.webp"
                      alt="Special Offers"
                      fill
                      priority
                      sizes="(max-width: 1023px) 100vw, 50vw"
                      className="object-cover object-center"
                    />
        </div>
      </div>

      {/* Offers header */}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-xl font-semibold text-primary-text sm:text-2xl">
            Featured Offers
          </h2>

          <p className="mt-2 text-sm text-secondary-text">
            Explore available deals before they end.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label
            htmlFor="offer-sort"
            className="text-sm text-secondary-text"
          >
            Sort by:
          </label>

          <select
            id="offer-sort"
            value={type}
            onChange={(event) => {
              setType(
                event.target.value === "topSales"
                  ? "topSales"
                  : "latest",
              );

              setPage(1);
            }}
            className="cursor-pointer rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-primary-text outline-none focus:border-primary"
          >
            <option value="latest">Latest Offers</option>
            <option value="topSales">Best Selling</option>
          </select>
        </div>
      </div>

      {/* Offers grid */}

      {offersQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse overflow-hidden rounded-xl border border-border bg-background"
            >
              <div className="aspect-square bg-surface" />

              <div className="space-y-3 p-4">
                <div className="h-3 w-1/3 rounded bg-border" />
                <div className="h-4 w-3/4 rounded bg-border" />
                <div className="h-4 w-1/2 rounded bg-border" />
                <div className="h-8 rounded-lg bg-surface" />
              </div>
            </div>
          ))}
        </div>
      ) : offersQuery.isError ? (
        <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-border bg-surface p-8 text-center">
          <RefreshCw
            size={38}
            className="mb-4 text-primary"
          />

          <h2 className="font-semibold text-primary-text">
            Unable to load offers
          </h2>

          <p className="mt-2 text-sm text-secondary-text">
            Please try again in a moment.
          </p>

          <button
            type="button"
            onClick={() => offersQuery.refetch()}
            className="mt-5 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white"
          >
            Try Again
          </button>
        </div>
      ) : offers.length === 0 ? (
        <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface p-8 text-center">
          <PackageOpen
            size={48}
            strokeWidth={1.4}
            className="mb-4 text-primary"
          />

          <h2 className="text-lg font-semibold text-primary-text">
            No active offers on this page
          </h2>

          <p className="mt-2 text-sm text-secondary-text">
            Explore another page or browse our products.
          </p>

          <Link
            href="/products"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-white"
          >
            Browse Products
            <ArrowRight size={17} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {offers.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isEvent
            />
          ))}
        </div>
      )}

      {/* Pagination */}

      {!offersQuery.isLoading &&
        !offersQuery.isError &&
        totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 border-t border-border pt-6">
            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() =>
                setPage((previous) => previous - 1)
              }
              className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border bg-background hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={19} />
            </button>

            <span className="px-3 text-sm text-secondary-text">
              Page{" "}
              <strong className="text-primary-text">
                {page}
              </strong>{" "}
              of {totalPages}
            </span>

            <button
              type="button"
              aria-label="Next page"
              disabled={page >= totalPages}
              onClick={() =>
                setPage((previous) => previous + 1)
              }
              className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border bg-background hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        )}

      {/* Browse more */}

      <div className="flex flex-col items-start justify-between gap-5 rounded-xl border border-border bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h2 className="text-lg font-semibold text-primary-text">
            Looking for something else?
          </h2>

          <p className="mt-2 text-sm text-secondary-text">
            Explore the full marketplace and discover more
            products from our sellers.
          </p>
        </div>

        <Link
          href="/products"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-background px-5 py-3 text-sm font-medium text-primary-text hover:border-primary hover:text-primary"
        >
          View All Products
          <ArrowRight size={17} />
        </Link>
      </div>
    </section>
  );
}