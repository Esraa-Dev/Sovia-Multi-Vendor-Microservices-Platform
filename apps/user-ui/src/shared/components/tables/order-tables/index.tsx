
"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Search,
  ShoppingBag,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Package,
} from "lucide-react";

interface Order {
  id: string;
  total: number;
  status: string;
  deliveryStatus: string;
  createdAt: string;
  shop?: {
    id: string;
    name: string;
  } | null;
  items?: {
    id: string;
    quantity: number;
  }[];
}

interface OrderTableProps {
  orders: Order[];
}

const OrderTable = ({ orders }: OrderTableProps) => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const pageSize = 8;

  const filteredOrders = orders
    .filter((order) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        order.id.toLowerCase().includes(query) ||
        order.shop?.name?.toLowerCase().includes(query);

      const matchesStatus =
        status === "all" ||
        order.deliveryStatus?.toLowerCase() === status;

      return matchesSearch && matchesStatus;
    })
    .sort(
      (first, second) =>
        new Date(second.createdAt).getTime() -
        new Date(first.createdAt).getTime()
    );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleOrders = filteredOrders.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const statusOptions = [
    { value: "all", label: "All Statuses" },
    { value: "ordered", label: "Ordered" },
    { value: "packed", label: "Packed" },
    { value: "shipped", label: "Shipped" },
    { value: "out for delivery", label: "Out for Delivery" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-background px-3 sm:max-w-xs">
          <Search
            size={18}
            className="shrink-0 text-muted-text"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search orders..."
            className="h-11 min-w-0 flex-1 bg-transparent text-sm text-primary-text outline-none"
          />
        </div>

        <select
          aria-label="Filter delivery status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="h-11 rounded-lg border border-border bg-background px-3 text-sm text-primary-text outline-none focus:border-primary"
        >
          {statusOptions.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {visibleOrders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-12 text-center">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShoppingBag size={36} strokeWidth={1.5} />
          </div>

          <h3 className="mt-5 font-semibold text-primary-text">
            {orders.length
              ? "No matching orders"
              : "No orders yet"}
          </h3>

          <p className="mt-2 text-sm text-secondary-text">
            {orders.length
              ? "Try changing your search or filters."
              : "Your purchase history will appear here."}
          </p>

          {orders.length ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("all");
                setPage(1);
              }}
              className="mt-5 rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-medium text-primary"
            >
              Clear Filters
            </button>
          ) : (
            <Link
              href="/products"
              className="mt-5 inline-flex rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white"
            >
              Start Shopping
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[740px] text-left">
              <thead className="border-b border-border bg-surface">
                <tr>
                  {[
                    "Order ID",
                    "Date",
                    "Total",
                    "Payment",
                    "Delivery",
                    "Action",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap px-5 py-4 text-xs font-semibold uppercase tracking-wide text-secondary-text"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {visibleOrders.map((order) => {
                  const delivery =
                    order.deliveryStatus?.toLowerCase();

                  const payment =
                    order.status?.toLowerCase();

                  return (
                    <tr
                      key={order.id}
                      className="transition hover:bg-surface/60"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Package size={18} />
                          </div>

                          <div>
                            <p className="whitespace-nowrap text-sm font-semibold text-primary-text">
                              #{order.id.slice(-8).toUpperCase()}
                            </p>

                            {order.shop?.name && (
                              <p className="mt-1 max-w-32 truncate text-xs text-secondary-text">
                                {order.shop.name}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-secondary-text">
                        {new Date(order.createdAt).toLocaleDateString(
                          "en-US",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          }
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-primary-text">
                        ${Number(order.total).toFixed(2)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
                            ["paid", "succeeded", "completed"].includes(payment)
                              ? "bg-emerald-50 text-emerald-700"
                              : ["failed", "cancelled", "refunded"].includes(payment)
                                ? "bg-red-50 text-red-600"
                                : "bg-surface text-secondary-text"
                          }`}
                        >
                          {order.status || "Unknown"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
                            delivery === "delivered"
                              ? "bg-emerald-50 text-emerald-700"
                              : delivery === "cancelled"
                                ? "bg-red-50 text-red-600"
                                : "bg-primary/10 text-primary"
                          }`}
                        >
                          {order.deliveryStatus || "Unknown"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <Link
                          href={`/orders/${encodeURIComponent(order.id)}`}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-border px-3 py-2 text-xs font-medium text-primary-text transition hover:border-primary hover:text-primary"
                        >
                          Details
                          <ArrowUpRight size={15} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-secondary-text">
              Showing {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, filteredOrders.length)}
              {" "}of {filteredOrders.length} orders
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous page"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
                className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text hover:border-primary disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              <span className="px-2 text-sm font-medium text-primary-text">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                aria-label="Next page"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
                className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text hover:border-primary disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default OrderTable;
