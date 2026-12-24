
"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import {
  ArrowLeft,
  Package,
  MapPin,
  Tag,
  CheckCircle2,
  Truck,
  ShoppingBag,
  CreditCard,
  Loader2,
  AlertCircle,
  ChevronRight,
  RefreshCw,
  Clock,
} from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";
import { useUser } from "@/hooks/useUser";

interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  selectedOptions?: Record<string, unknown> | null;
  product?: {
    id: string;
    title: string;
    slug?: string;
    images?: { url: string }[];
  };
}

interface OrderDetails {
  id: string;
  total: number;
  discountAmount?: number | null;
  status: string;
  deliveryStatus: string;
  createdAt: string;
  updatedAt: string;

  shippingAddress?: {
    id: string;
    label?: string;
    street: string;
    city: string;
    zip: string;
    country: string;
  } | null;

  couponCode?: {
    id: string;
    public_name: string;
    discountType: string;
    discountValue: number;
    discountCode: string;
  } | string | null;

  items: OrderItem[];
}

const deliverySteps = [
  { label: "Ordered", icon: ShoppingBag },
  { label: "Packed", icon: Package },
  { label: "Shipped", icon: Truck },
  { label: "Out for Delivery", icon: MapPin },
  { label: "Delivered", icon: CheckCircle2 },
];

const OrderDetailsPage = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { user, isLoading: isUserLoading } = useUser();

  const orderQuery = useQuery<OrderDetails>({
    queryKey: ["order-details", user?.id, orderId],

    enabled: Boolean(orderId && user?.id),

    queryFn: async () => {
      const response = await axiosInstance.get(
        `/order/get-order-details/${encodeURIComponent(orderId)}`
      );

      if (!response.data?.order) {
        throw new Error("Order unavailable.");
      }

      return response.data.order;
    },

    retry: false,
  });

  const order = orderQuery.data;

  if (
    isUserLoading ||
    (Boolean(user?.id) && orderQuery.isLoading)
  ) {
    return (
      <div className="page-container flex min-h-[60vh] items-center justify-center">
        <Loader2
          size={32}
          className="animate-spin text-primary"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page-container py-16 text-center">
        <h1 className="text-xl font-semibold text-primary-text">
          Sign in to view your order
        </h1>

        <Link
          href="/login"
          className="mt-5 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  if (orderQuery.isError || !order) {
    return (
      <div className="page-container flex min-h-[60vh] items-center justify-center py-10">
        <div className="w-full max-w-md rounded-xl border border-border bg-background p-8 text-center">
          <AlertCircle
            size={42}
            className="mx-auto text-primary"
          />

          <h1 className="mt-5 text-xl font-semibold text-primary-text">
            Order Unavailable
          </h1>

          <p className="mt-3 text-sm leading-6 text-secondary-text">
            We could not load this order. Please try again
            or return to your purchase history.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => orderQuery.refetch()}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-white"
            >
              <RefreshCw size={16} />
              Try Again
            </button>

            <Link
              href="/profile?active=my+orders"
              className="rounded-lg border border-border px-4 py-3 text-sm font-medium text-primary-text"
            >
              My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const items = order.items ?? [];

  const deliveryStatus =
    order.deliveryStatus?.toLowerCase();

  const isCancelled =
    deliveryStatus === "cancelled";

  const currentStep = deliverySteps.findIndex(
    (step) =>
      step.label.toLowerCase() === deliveryStatus
  );

  const subtotal = items.reduce(
    (sum, item) =>
      sum + item.price * item.quantity,
    0
  );

  const discount = order.discountAmount ?? 0;

  const adjustments =
    order.total - (subtotal - discount);

  const coupon =
    typeof order.couponCode === "string"
      ? order.couponCode
      : order.couponCode?.discountCode;

  const paymentStatus =
    order.status?.toLowerCase();

  return (
    <div className="page-container min-h-[70vh] space-y-7 py-8 sm:py-12">
      <nav className="flex flex-wrap items-center gap-2 text-sm">
        <Link
          href="/"
          className="text-secondary-text hover:text-primary"
        >
          Home
        </Link>

        <ChevronRight size={15} />

        <Link
          href="/profile?active=my+orders"
          className="text-secondary-text hover:text-primary"
        >
          My Orders
        </Link>

        <ChevronRight size={15} />

        <span className="font-medium text-primary-text">
          Order Details
        </span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
            Order #{order.id.slice(-8).toUpperCase()}
          </h1>

          <p className="mt-2 flex items-center gap-2 text-sm text-secondary-text">
            <Clock size={15} />

            Placed on{" "}
            {new Date(order.createdAt).toLocaleDateString(
              "en-US",
              {
                month: "long",
                day: "numeric",
                year: "numeric",
              }
            )}
          </p>
        </div>

        <Link
          href="/profile?active=my+orders"
          className="flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-primary-text hover:border-primary hover:text-primary"
        >
          <ArrowLeft size={17} />
          Back to Orders
        </Link>
      </div>

      <section className="rounded-xl border border-border bg-background p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-primary-text">
              Delivery Tracking
            </h2>

            <p className="mt-1 text-sm text-secondary-text">
              Follow the progress of your order.
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              isCancelled
                ? "bg-red-50 text-red-600"
                : deliveryStatus === "delivered"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-primary/10 text-primary"
            }`}
          >
            {order.deliveryStatus || "Unknown"}
          </span>
        </div>

        {isCancelled ? (
          <div className="mt-6 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            <AlertCircle size={20} />
            This order has been cancelled.
          </div>
        ) : currentStep >= 0 ? (
          <div className="mt-8 overflow-x-auto pb-3">
            <div className="flex min-w-[500px] items-start">
              {deliverySteps.map(({ label, icon: Icon }, index) => (
                <div
                  key={label}
                  className="relative flex flex-1 flex-col items-center text-center"
                >
                  {index < deliverySteps.length - 1 && (
                    <div
                      className={`absolute left-1/2 top-6 h-0.5 w-full ${
                        index < currentStep
                          ? "bg-primary"
                          : "bg-border"
                      }`}
                    />
                  )}

                  <div
                    className={`relative z-10 flex size-12 items-center justify-center rounded-full border-2 ${
                      index <= currentStep
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-surface text-muted-text"
                    }`}
                  >
                    {index < currentStep ? (
                      <CheckCircle2 size={22} />
                    ) : (
                      <Icon size={21} />
                    )}
                  </div>

                  <span
                    className={`mt-3 text-xs font-medium ${
                      index <= currentStep
                        ? "text-primary"
                        : "text-secondary-text"
                    }`}
                  >
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="mt-6 rounded-lg bg-surface p-4 text-sm text-secondary-text">
            Delivery progress is currently unavailable.
          </p>
        )}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <section className="overflow-hidden rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border bg-surface px-5 py-4">
              <h2 className="font-semibold text-primary-text">
                Order Items
              </h2>

              <span className="text-xs text-secondary-text">
                {items.length} Products
              </span>
            </div>

            <div className="divide-y divide-border">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-wrap items-center gap-4 p-5 sm:flex-nowrap"
                >
                  <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface">
                    {item.product?.images?.[0]?.url ? (
                      <Image
                        src={item.product.images[0].url}
                        alt={item.product.title}
                        fill
                        sizes="80px"
                        className="object-contain p-2"
                      />
                    ) : (
                      <Package
                        size={28}
                        className="text-muted-text"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    {item.product?.slug ? (
                      <Link
                        href={`/product/${item.product.slug}`}
                        className="text-sm font-semibold text-primary-text hover:text-primary"
                      >
                        {item.product.title}
                      </Link>
                    ) : (
                      <h3 className="text-sm font-semibold text-primary-text">
                        {item.product?.title || "Product unavailable"}
                      </h3>
                    )}

                    <p className="text-xs text-secondary-text">
                      Quantity: {item.quantity}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {Object.entries(
                        item.selectedOptions ?? {}
                      )
                        .filter(
                          ([, value]) =>
                            typeof value === "string" ||
                            typeof value === "number"
                        )
                        .map(([key, value]) => (
                          <span
                            key={key}
                            className="rounded-md bg-surface px-2 py-1 text-xs text-secondary-text"
                          >
                            {key}: {String(value)}
                          </span>
                        ))}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-primary">
                      ${(item.price * item.quantity).toFixed(2)}
                    </p>

                    <p className="mt-1 text-xs text-secondary-text">
                      ${item.price.toFixed(2)} each
                    </p>
                  </div>
                </article>
              ))}

              {items.length === 0 && (
                <p className="p-8 text-center text-sm text-secondary-text">
                  No item details available.
                </p>
              )}
            </div>
          </section>

          <section className="space-y-4 rounded-xl border border-border bg-background p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <MapPin size={22} />
              </div>

              <h2 className="font-semibold text-primary-text">
                Shipping Address
              </h2>
            </div>

            {order.shippingAddress ? (
              <div className="space-y-2 rounded-xl border border-border bg-surface p-4 text-sm leading-6 text-secondary-text">
                <p className="font-semibold text-primary-text">
                  {order.shippingAddress.label || "Delivery Address"}
                </p>

                <p>{order.shippingAddress.street}</p>

                <p>
                  {order.shippingAddress.city},{" "}
                  {order.shippingAddress.zip}
                </p>

                <p>{order.shippingAddress.country}</p>
              </div>
            ) : (
              <p className="text-sm text-secondary-text">
                Shipping address information is unavailable.
              </p>
            )}
          </section>
        </div>

        <aside className="space-y-5 rounded-xl border border-border bg-background p-5 shadow-sm lg:sticky lg:top-28">
          <h2 className="border-b border-border pb-4 text-lg font-semibold text-primary-text">
            Payment Summary
          </h2>

          <div className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-secondary-text">
                Subtotal
              </span>

              <span className="font-medium text-primary-text">
                ${subtotal.toFixed(2)}
              </span>
            </div>

            {discount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-secondary-text">
                  Discount
                </span>

                <span className="font-medium text-emerald-700">
                  -${discount.toFixed(2)}
                </span>
              </div>
            )}

            {coupon && (
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 text-secondary-text">
                  <Tag size={16} className="text-primary" />
                  Coupon
                </span>

                <span className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  {coupon}
                </span>
              </div>
            )}

            {Math.abs(adjustments) >= 0.01 && (
              <div className="flex justify-between text-sm">
                <span className="text-secondary-text">
                  Other Adjustments
                </span>

                <span className="font-medium text-primary-text">
                  {adjustments < 0 ? "-" : "+"}$
                  {Math.abs(adjustments).toFixed(2)}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-y border-border py-5">
            <span className="font-semibold text-primary-text">
              Order Total
            </span>

            <span className="text-2xl font-bold text-primary">
              ${order.total.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4">
            <CreditCard size={23} className="text-primary" />

            <div className="flex-1">
              <p className="text-sm font-semibold text-primary-text">
                Payment Status
              </p>

              <p
                className={`mt-1 text-xs font-medium ${
                  ["paid", "succeeded", "completed"].includes(
                    paymentStatus
                  )
                    ? "text-emerald-700"
                    : "text-secondary-text"
                }`}
              >
                {order.status || "Unknown"}
              </p>
            </div>
          </div>

          <Link
            href="/products"
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white"
          >
            <ShoppingBag size={18} />
            Continue Shopping
          </Link>
        </aside>
      </div>
    </div>
  );
};

export default OrderDetailsPage;
