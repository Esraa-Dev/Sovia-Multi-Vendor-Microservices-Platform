
"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import axiosInstance from "@/utils/axiosInstance";

import {
  Search,
  CreditCard,
  TrendingUp,
  Wallet,
  Clock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Receipt,
  Loader2,
  AlertCircle,
} from "lucide-react";

type Payment = {
  id: string;
  orderId: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  sellerId: string;
  sellerName: string;
  sellerEmail: string;
  shopId: string;
  shopName: string;
  method: string;
  paymentIntentId: string | null;
  stripeSessionId: string | null;
  grossAmount: number;
  platformFee: number;
  sellerNetAmount: number;
  amount: number;
  currency: string;
  status: string;
  deliveryStatus: string;
  createdAt: string;
};

type PaymentResponse = {
  success: boolean;
  payments: Payment[];
  summary: {
    totalGross: number;
    totalFees: number;
    totalNet: number;
    paidNet: number;
    pendingNet: number;
    paidCount: number;
    pendingCount: number;
    transactionsCount: number;
  };
  meta: {
    totalPayments: number;
    currentPage: number;
    totalPages: number;
    limit: number;
  };
};

const formatCurrency = (
  amount?: number,
  currency = "USD"
) => {
  if (
    amount === undefined ||
    amount === null ||
    !Number.isFinite(Number(amount))
  ) {
    return "—";
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(Number(amount));
  } catch {
    return `${Number(amount).toFixed(2)} ${currency}`;
  }
};

const formatDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatus = (status?: string) => {
  const normalized = String(
    status ?? ""
  ).toLowerCase();

  if (
    ["paid", "succeeded", "completed"].includes(
      normalized
    )
  ) {
    return {
      label: "Paid",
      className:
        "bg-emerald-50 text-emerald-700",
    };
  }

  if (
    ["failed", "cancelled", "canceled"].includes(
      normalized
    )
  ) {
    return {
      label: status ?? "Failed",
      className:
        "bg-red-50 text-red-600",
    };
  }

  if (normalized === "refunded") {
    return {
      label: "Refunded",
      className:
        "bg-blue-50 text-blue-700",
    };
  }

  if (
    ["pending", "processing", "unpaid"].includes(
      normalized
    )
  ) {
    return {
      label: status ?? "Pending",
      className:
        "bg-amber-50 text-amber-700",
    };
  }

  return {
    label: status || "Unknown",
    className:
      "bg-surface text-secondary-text",
  };
};

export default function AdminPaymentsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const limit = 10;

  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery<PaymentResponse>({
    queryKey: [
      "admin-payments",
      page,
      search,
      status,
    ],

    queryFn: async ({ signal }) => {
      const response =
        await axiosInstance.get<PaymentResponse>(
          "/admin/get-admin-payments",
          {
            signal,
            params: {
              page,
              limit,
              search: search.trim(),
              status,
            },
          }
        );

      return response.data;
    },

    staleTime: 30000,
    retry: 1,
  });

  const summary = data?.summary;
  const payments = data?.payments ?? [];

  const totalPages = Math.max(
    data?.meta?.totalPages ?? 1,
    1
  );

  const totalPayments =
    data?.meta?.totalPayments ?? 0;

  const stats = [
    {
      title: "Total Revenue",
      value: formatCurrency(
        summary?.totalGross
      ),
      description:
        "Total transaction value",
      icon: TrendingUp,
    },
    {
      title: "Platform Fees",
      value: formatCurrency(
        summary?.totalFees
      ),
      description:
        "Platform commission",
      icon: Wallet,
    },
    {
      title: "Seller Net Amount",
      value: formatCurrency(
        summary?.totalNet
      ),
      description:
        "Net seller earnings",
      icon: CreditCard,
    },
    {
      title: "Pending Payments",
      value: formatCurrency(
        summary?.pendingNet
      ),
      description:
        `${summary?.pendingCount ?? 0} pending transactions`,
      icon: Clock,
    },
  ];

  const transactionStats = [
    {
      title: "Total Transactions",
      value: summary?.transactionsCount,
      color: "text-primary-text",
    },
    {
      title: "Paid Transactions",
      value: summary?.paidCount,
      color: "text-emerald-700",
    },
    {
      title: "Pending Transactions",
      value: summary?.pendingCount,
      color: "text-amber-700",
    },
  ];

  return (
    <section className="w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary-text">
            Payments & Transactions
          </h1>

          <p className="mt-1 text-sm text-secondary-text">
            Monitor platform revenue, seller
            payments and transactions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-xl border border-border bg-background p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-secondary-text">
                  {stat.title}
                </p>

                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon size={20} />
                </div>
              </div>

              <h2 className="mt-3 break-words text-2xl font-semibold tracking-tight text-primary-text">
                {isLoading
                  ? "..."
                  : stat.value}
              </h2>

              <p className="mt-2 text-xs text-muted-text">
                {stat.description}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {transactionStats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-xl border border-border bg-background p-5 shadow-sm"
          >
            <p className="text-sm text-secondary-text">
              {stat.title}
            </p>

            <p
              className={`mt-2 text-2xl font-semibold ${stat.color}`}
            >
              {isLoading
                ? "..."
                : stat.value?.toLocaleString() ??
                  "—"}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-primary-text">
              Payment History
            </h2>

            <p className="mt-1 text-xs text-secondary-text">
              View and filter payment records.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-text"
              />

              <input
                type="search"
                aria-label="Search transactions"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search transactions..."
                className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-primary-text outline-none transition focus:border-primary sm:w-64"
              />
            </div>

            <select
              aria-label="Payment status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-primary-text outline-none focus:border-primary"
            >
              <option value="all">
                All Status
              </option>

              <option value="paid">
                Paid
              </option>

              <option value="pending">
                Pending
              </option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <Loader2
              size={28}
              className="animate-spin text-primary"
            />

            <p className="text-sm text-secondary-text">
              Loading transactions...
            </p>
          </div>
        ) : isError ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
            <AlertCircle
              size={30}
              className="text-red-500"
            />

            <p className="text-sm text-secondary-text">
              Failed to load payment transactions.
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
            >
              Try Again
            </button>
          </div>
        ) : payments.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-xl bg-surface text-muted-text">
              <Receipt size={28} />
            </div>

            <p className="font-medium text-primary-text">
              No transactions found
            </p>

            <p className="text-sm text-secondary-text">
              {search || status !== "all"
                ? "Try changing your search or filters."
                : "Transactions will appear here when available."}
            </p>

            {(search || status !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatus("all");
                  setPage(1);
                }}
                className="text-sm font-medium text-primary"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead className="border-b border-border bg-surface">
                <tr>
                  {[
                    "Transaction",
                    "Customer",
                    "Seller / Shop",
                    "Gross Amount",
                    "Platform Fee",
                    "Seller Net",
                    "Status",
                    "Date",
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="whitespace-nowrap px-5 py-4 text-xs font-semibold text-secondary-text"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {payments.map((payment) => {
                  const paymentStatus =
                    getStatus(payment.status);

                  return (
                    <tr
                      key={payment.id}
                      className="transition hover:bg-surface/60"
                    >
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-semibold text-primary-text">
                          #{String(
                            payment.orderId ||
                              payment.id
                          )
                            .slice(-8)
                            .toUpperCase()}
                        </p>

                        <p className="mt-1 text-xs text-secondary-text">
                          {payment.method || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-primary-text">
                          {payment.buyerName || "—"}
                        </p>

                        <p className="mt-1 text-xs text-secondary-text">
                          {payment.buyerEmail || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-primary-text">
                          {payment.sellerName || "—"}
                        </p>

                        <p className="mt-1 text-xs text-secondary-text">
                          {payment.shopName || "—"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-primary-text">
                        {formatCurrency(
                          payment.grossAmount,
                          payment.currency
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-primary">
                        {formatCurrency(
                          payment.platformFee,
                          payment.currency
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-emerald-700">
                        {formatCurrency(
                          payment.sellerNetAmount,
                          payment.currency
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-medium capitalize ${paymentStatus.className}`}
                        >
                          {paymentStatus.label}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-secondary-text">
                        {formatDate(
                          payment.createdAt
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && !isError && (
          <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-secondary-text">
              Showing {payments.length} of{" "}
              {totalPayments} transactions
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
