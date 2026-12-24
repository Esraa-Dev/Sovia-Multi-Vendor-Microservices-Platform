"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import {
  Store,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  RefreshCw,
  ArrowUpRight,
  X,
} from "lucide-react";

import ShopCard, {
  type ShopCardData,
} from "@/shared/components/cards/shop.card";

import { countries } from "@/configs/countries";
import axiosInstance from "@/utils/axiosInstance";

const LIMIT = 12;

interface ShopsResponse {
  shops: ShopCardData[];
  pagination?: {
    total?: number;
    totalPages?: number;
    currentPage?: number;
  };
}

function ShopsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse overflow-hidden rounded-xl border border-border bg-background"
        >
          <div className="h-44 bg-surface" />

          <div className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <div className="size-14 rounded-xl bg-surface" />

              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/3 rounded bg-border" />
                <div className="h-3 w-1/3 rounded bg-border" />
              </div>
            </div>

            <div className="h-3 rounded bg-border" />

            <div className="h-3 w-3/4 rounded bg-border" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ShopsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [showFilters, setShowFilters] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");

  const sellerUrl =
    process.env.NEXT_PUBLIC_BECOME_A_SELLER_URL;

  const selectedCategories = (
    searchParams.get("categories") || ""
  )
    .split(",")
    .filter(Boolean);

  const selectedCountries = (
    searchParams.get("countries") || ""
  )
    .split(",")
    .filter(Boolean);

  const requestedPage = Number(searchParams.get("page"));

  const page =
    Number.isSafeInteger(requestedPage) &&
    requestedPage > 0
      ? requestedPage
      : 1;

  const updateFilters = (
    key: string,
    value: string,
    resetPage = true,
  ) => {
    const params = new URLSearchParams(
      searchParams.toString(),
    );

    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }

    if (resetPage) {
      params.delete("page");
    }

    const query = params.toString();

    router.replace(
      query ? `/shops?${query}` : "/shops",
      { scroll: false },
    );
  };

  const toggleFilter = (
    key: string,
    values: string[],
    value: string,
  ) => {
    const nextValues = values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value];

    updateFilters(key, nextValues.join(","));
  };

  const categoriesQuery = useQuery<string[]>({
    queryKey: ["header-category-names"],

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/products/get-categories",
      );

      return response.data?.categories ?? [];
    },

    staleTime: 1000 * 60 * 10,
  });

  const shopsQuery = useQuery<ShopsResponse>({
    queryKey: [
      "website-filtered-shops",
      page,
      selectedCategories,
      selectedCountries,
    ],

    queryFn: async () => {
      const params = new URLSearchParams();

      params.set("page", String(page));
      params.set("limit", String(LIMIT));

      if (selectedCategories.length) {
        params.set(
          "categories",
          selectedCategories.join(","),
        );
      }

      if (selectedCountries.length) {
        params.set(
          "countries",
          selectedCountries.join(","),
        );
      }

      const response =
        await axiosInstance.get<ShopsResponse>(
          `/products/get-filtered-shops?${params.toString()}`,
        );

      return response.data;
    },

    staleTime: 1000 * 60,
  });

  const filteredCountries = countries.filter((country) =>
    country.toLowerCase().includes(countrySearch.trim().toLowerCase()),
  );

  const shops = shopsQuery.data?.shops ?? [];

  const totalPages = Math.max(
    1,
    shopsQuery.data?.pagination?.totalPages ?? 1,
  );

  const activeFiltersCount =
    selectedCategories.length +
    selectedCountries.length;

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
          Shops
        </span>
      </div>

      {/* Page Hero */}
      <div className="grid overflow-hidden rounded-2xl border border-border bg-[#faf7f3] lg:grid-cols-2">
        <div className="flex flex-col items-start justify-center p-6 sm:p-10 lg:p-12">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-primary" />
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              Our Marketplace
            </span>
          </div>
          <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-primary-text sm:text-4xl lg:text-5xl">
            Discover
            <span className="block text-primary">Our Stores.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-7 text-muted-text sm:text-base">
            Explore independent sellers, discover unique collections,
            and find your favorite stores across our marketplace.
          </p>
          {sellerUrl && (
            <Link
              href={sellerUrl}
              className="group mt-7 inline-flex min-h-12 items-center gap-4 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition-all duration-300 hover:brightness-95"
            >
              Become a Seller
              <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
        <div className="relative min-h-[240px] overflow-hidden sm:min-h-[300px] lg:min-h-[380px]">
          <Image
            src="/discover-stores.webp"
            alt="Modern boutique with fashion and lifestyle products"
            fill
            priority
            sizes="(max-width: 1023px) 100vw, 50vw"
            className="object-cover object-center"
          />
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        {/* Mobile filters */}

        <button
          type="button"
          aria-expanded={showFilters}
          onClick={() =>
            setShowFilters((previous) => !previous)
          }
          className="flex items-center justify-between rounded-xl border border-border bg-background p-4 text-sm font-medium lg:hidden"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal size={18} />
            Filter Stores
            {activeFiltersCount > 0 &&
              ` (${activeFiltersCount})`}
          </span>

          {showFilters ? (
            <X size={18} />
          ) : (
            <ChevronRight size={18} />
          )}
        </button>

        {/* Sidebar */}

        <aside
          className={`space-y-6 rounded-xl border border-border bg-background p-5 ${
            showFilters ? "block" : "hidden"
          } lg:block`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-primary-text">
              Filter Stores
            </h2>

            <button
              type="button"
              onClick={() => {
                setCountrySearch("");

                router.replace("/shops", {
                  scroll: false,
                });
              }}
              className="cursor-pointer text-xs font-medium text-primary hover:underline"
            >
              Clear All
            </button>
          </div>

          {/* Categories */}

          <div className="border-t border-border pt-5">
            <h3 className="mb-4 text-sm font-semibold text-primary-text">
              Store Categories
            </h3>

            {categoriesQuery.isLoading ? (
              <p className="text-sm text-secondary-text">
                Loading categories...
              </p>
            ) : categoriesQuery.isError ? (
              <button
                type="button"
                onClick={() => categoriesQuery.refetch()}
                className="text-sm text-primary hover:underline"
              >
                Retry categories
              </button>
            ) : (
              <div className="max-h-64 space-y-3 overflow-y-auto">
                {(categoriesQuery.data ?? []).map(
                  (category) => (
                    <label
                      key={category}
                      className="flex cursor-pointer items-center gap-3 text-sm text-secondary-text"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(
                          category,
                        )}
                        onChange={() =>
                          toggleFilter(
                            "categories",
                            selectedCategories,
                            category,
                          )
                        }
                        className="size-4 accent-primary"
                      />

                      {category}
                    </label>
                  ),
                )}
              </div>
            )}
          </div>

          {/* Countries */}

          <div className="border-t border-border pt-5">
            <h3 className="mb-4 text-sm font-semibold text-primary-text">
              Countries
            </h3>

            <input
              type="search"
              value={countrySearch}
              onChange={(event) =>
                setCountrySearch(event.target.value)
              }
              placeholder="Search country..."
              aria-label="Search countries"
              className="mb-4 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-primary"
            />

            <div className="max-h-64 space-y-3 overflow-y-auto">
              {filteredCountries.map((country) => (
                <label
                  key={country}
                  className="flex cursor-pointer items-center gap-3 text-sm text-secondary-text"
                >
                  <input
                    type="checkbox"
                    checked={selectedCountries.includes(
                      country,
                    )}
                    onChange={() =>
                      toggleFilter(
                        "countries",
                        selectedCountries,
                        country,
                      )
                    }
                    className="size-4 accent-primary"
                  />

                  {country}
                </label>
              ))}

              {filteredCountries.length === 0 && (
                <p className="text-xs text-secondary-text">
                  No matching countries.
                </p>
              )}
            </div>
          </div>
        </aside>

        {/* Stores content */}

        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center gap-2">
              <Store size={18} className="text-primary" />

              <span className="text-sm font-medium text-primary-text">
                {shopsQuery.isLoading
                  ? "Loading stores..."
                  : shopsQuery.isError
                    ? "Stores unavailable"
                    : shopsQuery.data?.pagination?.total !==
                        undefined
                      ? `${shopsQuery.data.pagination.total} stores found`
                      : `${shops.length} stores on this page`}
              </span>
            </div>

            {activeFiltersCount > 0 && (
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {activeFiltersCount} active filters
              </span>
            )}
          </div>

          {/* Active filters */}

          {activeFiltersCount > 0 && (
            <div className="flex flex-wrap gap-2">
              {[
                {
                  key: "categories",
                  values: selectedCategories,
                },
                {
                  key: "countries",
                  values: selectedCountries,
                },
              ].map((filter) =>
                filter.values.map((value) => (
                  <button
                    key={`${filter.key}-${value}`}
                    type="button"
                    onClick={() =>
                      toggleFilter(
                        filter.key,
                        filter.values,
                        value,
                      )
                    }
                    className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs text-primary-text hover:border-primary"
                  >
                    {value}
                    <X size={13} />
                  </button>
                )),
              )}
            </div>
          )}

          {/* Stores grid */}

          {shopsQuery.isLoading ? (
            <ShopsSkeleton />
          ) : shopsQuery.isError ? (
            <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-border bg-surface p-8 text-center">
              <RefreshCw
                size={38}
                className="mb-4 text-primary"
              />

              <h2 className="font-semibold text-primary-text">
                Unable to load stores
              </h2>

              <p className="mt-2 text-sm text-secondary-text">
                Please try again.
              </p>

              <button
                type="button"
                onClick={() => shopsQuery.refetch()}
                className="mt-5 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white"
              >
                Try Again
              </button>
            </div>
          ) : shops.length === 0 ? (
            <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface p-8 text-center">
              <Store
                size={48}
                strokeWidth={1.4}
                className="mb-4 text-primary"
              />

              <h2 className="text-lg font-semibold text-primary-text">
                No stores found
              </h2>

              <p className="mt-2 text-sm text-secondary-text">
                Try changing your selected filters.
              </p>

              <Link
                href="/shops"
                className="mt-5 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white"
              >
                Explore All Stores
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {shops.map((shop) => (
                <ShopCard
                  key={shop.id}
                  shop={shop}
                />
              ))}
            </div>
          )}

          {/* Pagination */}

          {!shopsQuery.isLoading &&
            !shopsQuery.isError &&
            totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 border-t border-border pt-6">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() =>
                    updateFilters(
                      "page",
                      String(page - 1),
                      false,
                    )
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
                    updateFilters(
                      "page",
                      String(page + 1),
                      false,
                    )
                  }
                  className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border bg-background hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={19} />
                </button>
              </div>
            )}
        </div>
      </div>
    </section>
  );
}

export default function ShopsPage() {
  return (
    <Suspense
      fallback={
        <div className="page-container py-10">
          <ShopsSkeleton />
        </div>
      }
    >
      <ShopsContent />
    </Suspense>
  );
}