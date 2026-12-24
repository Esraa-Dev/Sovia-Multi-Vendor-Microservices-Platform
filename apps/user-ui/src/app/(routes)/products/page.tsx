"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import {
  Search,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  PackageOpen,
  RefreshCw,
  X,
} from "lucide-react";

import ProductCard, {
  type Product,
} from "@/shared/components/cards/product-card";

import axiosInstance from "@/utils/axiosInstance";

const LIMIT = 12;

const COLORS = [
  { name: "Black", value: "#000000" },
  { name: "White", value: "#ffffff" },
  { name: "Red", value: "#ff0000" },
  { name: "Blue", value: "#0000ff" },
  { name: "Green", value: "#008000" },
  { name: "Yellow", value: "#ffff00" },
  { name: "Pink", value: "#ffc0cb" },
  { name: "Gray", value: "#808080" },
];

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

interface ProductsResponse {
  products: Product[];
  pagination?: {
    total: number;
    totalPages: number;
    currentPage: number;
  };
  totalPages?: number;
  total?: number;
}

function ProductsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
      {Array.from({ length: 9 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse overflow-hidden rounded-xl border border-border bg-background"
        >
          <div className="aspect-square bg-surface" />

          <div className="space-y-3 p-4">
            <div className="h-3 w-1/3 rounded bg-border" />
            <div className="h-4 w-3/4 rounded bg-border" />
            <div className="h-4 w-1/2 rounded bg-border" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [showFilters, setShowFilters] = useState(false);

  const searchTerm = searchParams.get("q") || "";

  const selectedCategories = (
    searchParams.get("categories") ||
    searchParams.get("category") ||
    ""
  )
    .split(",")
    .filter(Boolean);

  const selectedColors = (
    searchParams.get("colors") || ""
  )
    .split(",")
    .filter(Boolean);

  const selectedSizes = (
    searchParams.get("sizes") || ""
  )
    .split(",")
    .filter(Boolean);

  const priceRange = searchParams.get("priceRange") || "";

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

    if (key === "categories") {
      params.delete("category");
    }

    if (resetPage) {
      params.delete("page");
    }

    const query = params.toString();

    router.replace(
      query ? `/products?${query}` : "/products",
      { scroll: false },
    );
  };

  const toggleFilter = (
    key: string,
    currentValues: string[],
    value: string,
  ) => {
    const nextValues = currentValues.includes(value)
      ? currentValues.filter((item) => item !== value)
      : [...currentValues, value];

    updateFilters(key, nextValues.join(","));
  };

  const clearFilters = () => {
    const params = new URLSearchParams();

    if (searchTerm) {
      params.set("q", searchTerm);
    }

    router.replace(
      params.size
        ? `/products?${params.toString()}`
        : "/products",
      { scroll: false },
    );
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

  const productsQuery = useQuery<ProductsResponse>({
    queryKey: [
      "website-filtered-products",
      page,
      searchTerm,
      selectedCategories,
      selectedColors,
      selectedSizes,
      priceRange,
    ],

    queryFn: async () => {
      const params = new URLSearchParams();

      params.set("page", String(page));
      params.set("limit", String(LIMIT));

      if (searchTerm) {
        params.set("q", searchTerm);
      }

      if (selectedCategories.length) {
        params.set(
          "categories",
          selectedCategories.join(","),
        );
      }

      if (selectedColors.length) {
        params.set("colors", selectedColors.join(","));
      }

      if (selectedSizes.length) {
        params.set("sizes", selectedSizes.join(","));
      }

      if (priceRange) {
        params.set("priceRange", priceRange);
      }

      const response =
        await axiosInstance.get<ProductsResponse>(
          `/products/get-filtered-products?${params.toString()}`,
        );

      return response.data;
    },

    staleTime: 1000 * 60,
  });

  const products = productsQuery.data?.products ?? [];

  const totalPages = Math.max(
    1,
    productsQuery.data?.pagination?.totalPages ??
      productsQuery.data?.totalPages ??
      1,
  );

  const totalProducts =
    productsQuery.data?.pagination?.total ??
    productsQuery.data?.total ??
    products.length;

  const activeFiltersCount =
    selectedCategories.length +
    selectedColors.length +
    selectedSizes.length +
    Number(Boolean(priceRange));

  return (
    <section className="page-container py-8 sm:py-10">
      {/* Page header */}

      <div className="mb-8 space-y-4 border-b border-border pb-6">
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
            Products
          </span>
        </div>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
            {searchTerm
              ? `Search results for "${searchTerm}"`
              : "Explore All Products"}
          </h1>

          <p className="mt-2 text-sm text-secondary-text">
            Discover products from independent sellers
            across our marketplace.
          </p>
        </div>

        <form
          key={searchTerm}
          onSubmit={(event) => {
            event.preventDefault();

            const data = new FormData(event.currentTarget);

            updateFilters(
              "q",
              String(data.get("search") || "").trim(),
            );
          }}
          className="flex max-w-xl items-center gap-2 rounded-xl border border-border bg-surface p-2 focus-within:border-primary"
        >
          <Search
            size={19}
            className="ml-2 shrink-0 text-muted-text"
          />

          <input
            name="search"
            type="search"
            defaultValue={searchTerm}
            placeholder="Search products..."
            aria-label="Search products"
            className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-primary-text outline-none"
          />

          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:brightness-95"
          >
            Search
          </button>
        </form>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        {/* Mobile filters */}

        <button
          type="button"
          aria-expanded={showFilters}
          onClick={() =>
            setShowFilters((previous) => !previous)
          }
          className="flex items-center justify-between rounded-xl border border-border bg-background p-4 text-sm font-medium text-primary-text lg:hidden"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal size={18} />
            Filters
            {activeFiltersCount > 0 &&
              ` (${activeFiltersCount})`}
          </span>

          {showFilters ? (
            <X size={18} />
          ) : (
            <ChevronRight size={18} />
          )}
        </button>

        {/* Filters sidebar */}

        <aside
          className={`space-y-6 rounded-xl border border-border bg-background p-5 ${
            showFilters ? "block" : "hidden"
          } lg:block`}
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold text-primary-text">
              <SlidersHorizontal size={18} />
              Filters
            </h2>

            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer text-xs font-medium text-primary hover:underline"
            >
              Clear All
            </button>
          </div>

          {/* Categories */}

          <div className="border-t border-border pt-5">
            <h3 className="mb-4 text-sm font-semibold text-primary-text">
              Categories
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
                Retry loading categories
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

          {/* Price range */}

          <div className="border-t border-border pt-5">
            <h3 className="mb-4 text-sm font-semibold text-primary-text">
              Price Range
            </h3>

            <form
              key={priceRange}
              onSubmit={(event) => {
                event.preventDefault();

                const data = new FormData(
                  event.currentTarget,
                );

                const min = Number(data.get("min"));
                const max = Number(data.get("max"));

                if (
                  Number.isFinite(min) &&
                  Number.isFinite(max) &&
                  min >= 0 &&
                  max >= min
                ) {
                  updateFilters(
                    "priceRange",
                    `${min},${max}`,
                  );
                }
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-xs text-secondary-text">
                    Min ($)
                  </span>

                  <input
                    name="min"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    defaultValue={
                      priceRange.split(",")[0] || "0"
                    }
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs text-secondary-text">
                    Max ($)
                  </span>

                  <input
                    name="max"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    defaultValue={
                      priceRange.split(",")[1] || ""
                    }
                    placeholder="Max"
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:brightness-95"
              >
                Apply Price
              </button>
            </form>
          </div>

          {/* Colors */}

          <div className="border-t border-border pt-5">
            <h3 className="mb-4 text-sm font-semibold text-primary-text">
              Colors
            </h3>

            <div className="flex flex-wrap gap-3">
              {COLORS.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  title={color.name}
                  aria-label={color.name}
                  aria-pressed={selectedColors.includes(
                    color.value,
                  )}
                  onClick={() =>
                    toggleFilter(
                      "colors",
                      selectedColors,
                      color.value,
                    )
                  }
                  style={{
                    backgroundColor: color.value,
                  }}
                  className={`size-8 cursor-pointer rounded-full border border-border ${
                    selectedColors.includes(color.value)
                      ? "ring-2 ring-primary ring-offset-2"
                      : ""
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Sizes */}

          <div className="border-t border-border pt-5">
            <h3 className="mb-4 text-sm font-semibold text-primary-text">
              Sizes
            </h3>

            <div className="flex flex-wrap gap-2">
              {SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={selectedSizes.includes(size)}
                  onClick={() =>
                    toggleFilter(
                      "sizes",
                      selectedSizes,
                      size,
                    )
                  }
                  className={`min-w-10 cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium transition ${
                    selectedSizes.includes(size)
                      ? "border-primary bg-primary text-white"
                      : "border-border text-primary-text hover:border-primary"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Products content */}

        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
            <p className="text-sm text-secondary-text">
              {productsQuery.isLoading ? (
                "Loading products..."
              ) : productsQuery.isError ? (
                "Products unavailable"
              ) : (
                <>
                  <span className="font-semibold text-primary-text">
                    {totalProducts}
                  </span>{" "}
                  products found
                </>
              )}
            </p>

            {activeFiltersCount > 0 && (
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {activeFiltersCount} active filters
              </span>
            )}
          </div>

          {/* Selected filters */}

          {activeFiltersCount > 0 && (
            <div className="flex flex-wrap gap-2">
              {[
                {
                  key: "categories",
                  values: selectedCategories,
                },
                {
                  key: "colors",
                  values: selectedColors,
                },
                {
                  key: "sizes",
                  values: selectedSizes,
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
                    className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-xs text-primary-text hover:border-primary"
                  >
                    {COLORS.find(
                      (color) => color.value === value,
                    )?.name || value}

                    <X size={13} />
                  </button>
                )),
              )}

              {priceRange && (
                <button
                  type="button"
                  onClick={() =>
                    updateFilters("priceRange", "")
                  }
                  className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs"
                >
                  ${priceRange.replace(",", " - $")}
                  <X size={13} />
                </button>
              )}
            </div>
          )}

          {productsQuery.isLoading ? (
            <ProductsSkeleton />
          ) : productsQuery.isError ? (
            <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-border bg-surface p-6 text-center">
              <RefreshCw
                size={35}
                className="mb-4 text-primary"
              />

              <h2 className="font-semibold text-primary-text">
                Unable to load products
              </h2>

              <p className="mt-2 text-sm text-secondary-text">
                Please try again.
              </p>

              <button
                type="button"
                onClick={() => productsQuery.refetch()}
                className="mt-5 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white"
              >
                Try Again
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface p-6 text-center">
              <PackageOpen
                size={48}
                strokeWidth={1.4}
                className="mb-4 text-primary"
              />

              <h2 className="text-lg font-semibold text-primary-text">
                No products found
              </h2>

              <p className="mt-2 text-sm text-secondary-text">
                Try another search or change your filters.
              </p>

              <Link
                href="/products"
                className="mt-5 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white"
              >
                Browse All Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                />
              ))}
            </div>
          )}

          {/* Pagination */}

          {!productsQuery.isLoading &&
            !productsQuery.isError &&
            totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-3 border-t border-border pt-6">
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

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="page-container py-10">
          <ProductsSkeleton />
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}