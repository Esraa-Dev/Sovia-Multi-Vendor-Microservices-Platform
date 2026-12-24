
"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Store,
  MapPin,
  Users,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";

interface Seller {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  shop: {
    name: string;
    avatar: {
      url: string;
    } | null;
    address: string | null;
  } | null;
}

interface SellersResponse {
  success: boolean;
  data: Seller[];
  meta: {
    totalSellers: number;
    currentPage: number;
    totalPages: number;
  };
}

type SortKey =
  | "name"
  | "email"
  | "shop"
  | "address"
  | "createdAt";

const columns: {
  key: SortKey;
  label: string;
}[] = [
  {
    key: "name",
    label: "Seller",
  },
  {
    key: "email",
    label: "Email",
  },
  {
    key: "shop",
    label: "Shop Name",
  },
  {
    key: "address",
    label: "Address",
  },
  {
    key: "createdAt",
    label: "Joined",
  },
];

const formatDate = (value: string) => {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const getSortValue = (
  seller: Seller,
  key: SortKey
) => {
  switch (key) {
    case "shop":
      return seller.shop?.name ?? "";

    case "address":
      return seller.shop?.address ?? "";

    default:
      return seller[key] ?? "";
  }
};

export default function SellersPage() {
  const [page, setPage] = useState(1);

  const [sortKey, setSortKey] =
    useState<SortKey>("createdAt");

  const [sortDirection, setSortDirection] =
    useState<"asc" | "desc">("desc");

  const limit = 10;

  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery<SellersResponse>({
    queryKey: [
      "all-sellers",
      page,
      limit,
    ],

    queryFn: async ({ signal }) => {
      const response =
        await axiosInstance.get<SellersResponse>(
          "/admin/get-all-sellers",
          {
            signal,
            params: {
              page,
              limit,
            },
          }
        );

      return response.data;
    },

    staleTime: 120000,
    retry: 1,
  });

  const sellers = useMemo(
    () => data?.data ?? [],
    [data]
  );

  const totalPages = Math.max(
    data?.meta?.totalPages ?? 1,
    1
  );

  const totalSellers =
    data?.meta?.totalSellers ?? 0;

  const sortedSellers = useMemo(() => {
    return [...sellers].sort((a, b) => {
      let comparison = 0;

      if (sortKey === "createdAt") {
        const first =
          new Date(a.createdAt).getTime() || 0;

        const second =
          new Date(b.createdAt).getTime() || 0;

        comparison = first - second;
      } else {
        comparison = String(
          getSortValue(a, sortKey)
        ).localeCompare(
          String(getSortValue(b, sortKey)),
          undefined,
          {
            sensitivity: "base",
            numeric: true,
          }
        );
      }

      return sortDirection === "asc"
        ? comparison
        : -comparison;
    });
  }, [
    sellers,
    sortKey,
    sortDirection,
  ]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((current) =>
        current === "asc" ? "desc" : "asc"
      );
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const shopsOnPage = sellers.filter(
    (seller) => Boolean(seller.shop)
  ).length;

  return (
    <section className="w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary-text">
            All Sellers
          </h1>

          <p className="mt-1 text-sm text-secondary-text">
            View registered sellers and manage
            marketplace information.
          </p>
        </div>

        <button
          type="button"
          disabled={isFetching}
          onClick={() => refetch()}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-primary-text transition hover:bg-surface disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={
              isFetching ? "animate-spin" : ""
            }
          />

          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-background p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-secondary-text">
              Total Sellers
            </p>

            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Users size={20} />
            </div>
          </div>

          <h2 className="mt-3 text-2xl font-semibold text-primary-text">
            {isLoading
              ? "..."
              : isError
                ? "—"
                : totalSellers.toLocaleString()}
          </h2>

          <p className="mt-2 text-xs text-muted-text">
            Registered marketplace sellers
          </p>
        </div>

        <div className="rounded-xl border border-border bg-background p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-secondary-text">
              Shops on This Page
            </p>

            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Store size={20} />
            </div>
          </div>

          <h2 className="mt-3 text-2xl font-semibold text-primary-text">
            {isLoading
              ? "..."
              : isError
                ? "—"
                : shopsOnPage}
          </h2>

          <p className="mt-2 text-xs text-muted-text">
            Sellers with a registered shop
          </p>
        </div>

        <div className="rounded-xl border border-border bg-background p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-secondary-text">
              Without a Shop
            </p>

            <div className="flex size-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Store size={20} />
            </div>
          </div>

          <h2 className="mt-3 text-2xl font-semibold text-primary-text">
            {isLoading
              ? "..."
              : isError
                ? "—"
                : sellers.length - shopsOnPage}
          </h2>

          <p className="mt-2 text-xs text-muted-text">
            Sellers on the current page
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
        <div className="border-b border-border p-5">
          <h2 className="text-base font-semibold text-primary-text">
            Sellers Directory
          </h2>

          <p className="mt-1 text-xs text-secondary-text">
            Registered seller accounts and shop
            details. Sorting applies to the
            current page.
          </p>
        </div>

        {isLoading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <Loader2
              size={28}
              className="animate-spin text-primary"
            />

            <p className="text-sm text-secondary-text">
              Loading sellers...
            </p>
          </div>
        ) : isError ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
            <AlertCircle
              size={30}
              className="text-red-500"
            />

            <p className="text-sm text-secondary-text">
              Failed to load sellers.
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
            >
              Try Again
            </button>
          </div>
        ) : sortedSellers.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-xl bg-surface text-muted-text">
              <Store size={28} />
            </div>

            <p className="font-medium text-primary-text">
              No sellers found
            </p>

            <p className="text-sm text-secondary-text">
              Registered sellers will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-border bg-surface">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={
                        sortKey === column.key
                          ? sortDirection === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className="px-5 py-4 text-xs font-semibold text-secondary-text"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          handleSort(column.key)
                        }
                        className="flex items-center gap-2 whitespace-nowrap transition hover:text-primary"
                      >
                        {column.label}

                        {sortKey === column.key ? (
                          sortDirection === "asc" ? (
                            <ArrowUp
                              size={14}
                              className="text-primary"
                            />
                          ) : (
                            <ArrowDown
                              size={14}
                              className="text-primary"
                            />
                          )
                        ) : (
                          <ArrowUpDown
                            size={14}
                            className="text-muted-text"
                          />
                        )}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {sortedSellers.map((seller) => (
                  <tr
                    key={seller.id}
                    className="transition hover:bg-surface/60"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface">
                          {seller.shop?.avatar?.url ? (
                            <img
                              src={
                                seller.shop.avatar.url
                              }
                              alt={
                                seller.shop.name ||
                                seller.name
                              }
                              loading="lazy"
                              className="size-full object-cover"
                            />
                          ) : (
                            <span className="text-sm font-semibold text-primary">
                              {seller.name
                                ?.trim()
                                .charAt(0)
                                .toUpperCase() ||
                                "S"}
                            </span>
                          )}
                        </div>

                        <div>
                          <p className="font-medium text-primary-text">
                            {seller.name || "—"}
                          </p>

                          <p className="mt-1 font-mono text-[10px] text-muted-text">
                            #{seller.id
                              .slice(-8)
                              .toUpperCase()}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-secondary-text">
                      {seller.email || "—"}
                    </td>

                    <td className="px-5 py-4">
                      {seller.shop ? (
                        <div className="flex items-center gap-2 font-medium text-primary-text">
                          <Store
                            size={16}
                            className="shrink-0 text-primary"
                          />

                          {seller.shop.name || "—"}
                        </div>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                          No Shop
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-secondary-text">
                        {seller.shop?.address && (
                          <MapPin
                            size={15}
                            className="shrink-0 text-muted-text"
                          />
                        )}

                        <span>
                          {seller.shop?.address ||
                            "Not provided"}
                        </span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-secondary-text">
                      {formatDate(
                        seller.createdAt
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && !isError && (
          <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-secondary-text">
              Showing {sellers.length} of{" "}
              {totalSellers} sellers
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous page"
                disabled={
                  page <= 1 || isFetching
                }
                onClick={() =>
                  setPage((current) =>
                    Math.max(1, current - 1)
                  )
                }
                className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              <span className="px-3 text-sm font-medium text-primary-text">
                {data?.meta?.currentPage ?? page}
                {" / "}
                {totalPages}
              </span>

              <button
                type="button"
                aria-label="Next page"
                disabled={
                  page >= totalPages ||
                  isFetching
                }
                onClick={() =>
                  setPage((current) =>
                    Math.min(
                      totalPages,
                      current + 1
                    )
                  )
                }
                className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
