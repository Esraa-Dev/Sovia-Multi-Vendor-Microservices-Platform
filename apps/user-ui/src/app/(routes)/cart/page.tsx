"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import {
  ChevronRight,
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  Tag,
  MapPin,
  CreditCard,
  CheckCircle2,
  Lock,
  Loader2,
  Package,
  Store,
} from "lucide-react";

import toast from "react-hot-toast";
import { isAxiosError } from "axios";

import { useStore } from "@/store";
import { useUser } from "@/hooks/useUser";
import useLocationTracking from "@/hooks/useLocationTracking";
import useDeviceTracking from "@/hooks/useDeviceTracking";

import axiosInstance from "@/utils/axiosInstance";

interface Address {
  id: string;
  label: string;
  street: string;
  city: string;
  country: string;
  zip?: string;
  isDefault?: boolean;
}

const CartPage = () => {
  const router = useRouter();

  const { user } = useUser();
  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();

  const cart = useStore((state) => state.cart);

  const addToCart = useStore(
    (state) => state.addToCart
  );

  const removeFromCart = useStore(
    (state) => state.removeFromCart
  );

  const deleteFromCart = useStore(
    (state) => state.deleteFromCart
  );

  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [couponCode, setCouponCode] = useState("");
  const [selectedShopId, setSelectedShopId] = useState("");

  const [selectedAddressId, setSelectedAddressId] =
    useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  const addressesQuery = useQuery<Address[]>({
    queryKey: ["user-addresses", user?.id],

    enabled: Boolean(user?.id),

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/get-addresses"
      );

      return response.data?.addresses ?? [];
    },
  });

  const addresses = addressesQuery.data ?? [];

  useEffect(() => {
    if (!addresses.length) {
      setSelectedAddressId("");
      return;
    }

    if (
      !addresses.some(
        (address) => address.id === selectedAddressId
      )
    ) {
      const defaultAddress = addresses.find(
        (address) => address.isDefault
      );

      setSelectedAddressId(
        defaultAddress?.id ?? addresses[0].id
      );
    }
  }, [addresses, selectedAddressId]);

  const totalQuantity = cart.reduce(
    (sum, product) =>
      sum + (product.quantity ?? 1),
    0
  );

  const groupedCart = cart.reduce<
    Record<string, typeof cart>
  >((groups, product) => {
    const shopId = product.shopId || "unknown";

    if (!groups[shopId]) {
      groups[shopId] = [];
    }

    groups[shopId].push(product);

    return groups;
  }, {});

  const shopIds = Object.keys(groupedCart).filter((id) => id !== "unknown");
  const shopCount = shopIds.length;
  const activeShopId = shopIds.includes(selectedShopId)
    ? selectedShopId
    : shopIds[0] ?? "";
  const checkoutCart = groupedCart[activeShopId] ?? [];
  const checkoutQuantity = checkoutCart.reduce((sum, product) => sum + (product.quantity ?? 1), 0);
  const subtotal = checkoutCart.reduce((sum, product) => sum + product.sale_price * (product.quantity ?? 1), 0);

  const invalidItems = checkoutCart.some(
    (product) =>
      product.stock <= 0 ||
      (product.quantity ?? 1) > product.stock ||
      (product.quantity ?? 1) < 1 ||
      !product.shopId
  );

  const checkoutBlockedReason = !user?.id
    ? null
    : !checkoutCart.length
      ? "Please select an available store."
      : invalidItems
        ? "Some products in the selected store are unavailable."
        : addressesQuery.isLoading
          ? "Loading your shipping addresses..."
          : addressesQuery.isError
            ? "Unable to load your shipping addresses. Please try again."
            : !selectedAddressId || !addresses.some((address) => address.id === selectedAddressId)
              ? "Please add or select a shipping address to proceed."
              : null;

  const handleCheckout = async () => {
    if (loading || !cart.length) {
      return;
    }

    if (!user?.id) {
      router.push("/login");
      return;
    }

    if (checkoutBlockedReason) {
      toast.error(checkoutBlockedReason);
      return;
    }

    setLoading(true);

    try {
      const response = await axiosInstance.post(
        "/order/create-payment-session",
        {
          cart: checkoutCart.map((product) => ({
            ...product,
            quantity: product.quantity ?? 1,
          })),
          shippingAddressId: selectedAddressId,
          coupon: couponCode.trim(),
          paymentMethod: "online",
        }
      );

      const sessionId = response.data?.sessionId;

      if (!sessionId) {
        throw new Error("Payment session unavailable.");
      }

      router.push(
        `/checkout?sessionId=${encodeURIComponent(sessionId)}`
      );
    } catch (error) {
      const message = isAxiosError(error) ? error.response?.data?.message : undefined;
      toast.error(typeof message === "string" ? message : "Unable to start checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) {
    return (
      <div className="page-container py-12">
        <div className="h-8 w-52 animate-pulse rounded bg-border" />

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-96 animate-pulse rounded-xl border border-border bg-surface" />

          <div className="h-80 animate-pulse rounded-xl border border-border bg-surface" />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container min-h-[60vh] space-y-8 py-8 sm:py-12">
      <nav className="flex items-center gap-2 text-sm">
        <Link
          href="/"
          className="text-secondary-text hover:text-primary"
        >
          Home
        </Link>

        <ChevronRight size={15} />

        <span className="font-medium text-primary-text">
          Shopping Cart
        </span>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
            Shopping Cart
          </h1>

          <p className="mt-2 text-sm text-secondary-text">
            Review your products before checkout.
          </p>
        </div>

        <span className="rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
          {totalQuantity} Items
        </span>
      </div>

      {cart.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-5 py-16 text-center">
          <div className="flex size-24 items-center justify-center rounded-full bg-primary/10">
            <ShoppingBag
              size={44}
              strokeWidth={1.3}
              className="text-primary"
            />
          </div>

          <h2 className="mt-6 text-xl font-semibold text-primary-text">
            Your shopping cart is empty
          </h2>

          <p className="mt-3 max-w-sm text-sm leading-6 text-secondary-text">
            Explore our marketplace and find something
            you love.
          </p>

          <Link
            href="/products"
            className="mt-6 flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white"
          >
            Start Shopping
            <ArrowRight size={17} />
          </Link>
        </section>
      ) : (
        <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            {Object.entries(groupedCart).map(
              ([shopId, products], shopIndex) => (
                <section
                  key={shopId}
                  className="overflow-hidden rounded-xl border border-border bg-background"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-5 py-4">
                    <div className="flex items-center gap-2">
                      <Store
                        size={19}
                        className="text-primary"
                      />

                      {shopId !== "unknown" ? (
                        <Link
                          href={`/shop/${shopId}`}
                          className="text-sm font-semibold text-primary-text hover:text-primary"
                        >
                          Store {shopIndex + 1}
                        </Link>
                      ) : (
                        <span className="text-sm font-semibold text-primary-text">
                          Store unavailable
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-secondary-text">
                        {products.length} Products
                      </span>
                      {shopId !== "unknown" && (
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-primary">
                          <input
                            type="radio"
                            name="checkout-store"
                            checked={activeShopId === shopId}
                            disabled={loading}
                            onChange={() => {
                              setSelectedShopId(shopId);
                              setCouponCode("");
                            }}
                            className="accent-primary"
                          />
                          Checkout this store
                        </label>
                      )}
                    </div>
                  </div>

                  <div className="divide-y divide-border">
                    {products.map((product) => {
                      const quantity =
                        product.quantity ?? 1;

                      const isUnavailable =
                        product.stock <= 0 ||
                        quantity > product.stock;

                      return (
                        <article
                          key={product.id}
                          className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-4">
                            <Link
                              href={`/product/${product.slug}`}
                              className="relative size-24 shrink-0 overflow-hidden rounded-xl border border-border bg-surface"
                            >
                              {product.images?.[0]?.url ? (
                                <Image
                                  src={product.images[0].url}
                                  alt={product.title}
                                  fill
                                  sizes="96px"
                                  className="object-contain p-2"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-muted-text">
                                  <Package size={32} />
                                </div>
                              )}
                            </Link>

                            <div className="min-w-0 space-y-2">
                              <Link
                                href={`/product/${product.slug}`}
                                className="line-clamp-2 text-sm font-semibold text-primary-text hover:text-primary"
                              >
                                {product.title}
                              </Link>

                              <p className="text-sm font-semibold text-primary">
                                ${product.sale_price.toFixed(2)}
                              </p>

                              <div className="flex flex-wrap gap-2">
                                {product.selectedColor && (
                                  <span className="rounded-md bg-surface px-2 py-1 text-xs text-secondary-text">
                                    Color: {product.selectedColor}
                                  </span>
                                )}

                                {product.selectedSize && (
                                  <span className="rounded-md bg-surface px-2 py-1 text-xs text-secondary-text">
                                    Size: {product.selectedSize}
                                  </span>
                                )}
                              </div>

                              {isUnavailable && (
                                <p className="text-xs font-medium text-red-600">
                                  Please review available stock.
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 lg:justify-end">
                            <div className="flex items-center overflow-hidden rounded-lg border border-border">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                disabled={
                                  quantity <= 1 || loading
                                }
                                onClick={() =>
                                  removeFromCart(
                                    product.id,
                                    user,
                                    location,
                                    deviceInfo
                                  )
                                }
                                className="flex size-9 cursor-pointer items-center justify-center hover:bg-surface disabled:opacity-40"
                              >
                                <Minus size={15} />
                              </button>

                              <span className="flex h-9 min-w-10 items-center justify-center border-x border-border text-sm font-semibold text-primary-text">
                                {quantity}
                              </span>

                              <button
                                type="button"
                                aria-label="Increase quantity"
                                disabled={
                                  quantity >= product.stock ||
                                  loading
                                }
                                onClick={() =>
                                  addToCart(
                                    product,
                                    user,
                                    location,
                                    deviceInfo,
                                    1
                                  )
                                }
                                className="flex size-9 cursor-pointer items-center justify-center hover:bg-surface disabled:opacity-40"
                              >
                                <Plus size={15} />
                              </button>
                            </div>

                            <span className="min-w-20 text-right text-sm font-bold text-primary-text">
                              $
                              {(
                                product.sale_price *
                                quantity
                              ).toFixed(2)}
                            </span>

                            <button
                              type="button"
                              disabled={loading}
                              aria-label={`Remove ${product.title}`}
                              onClick={() => {
                                deleteFromCart(product.id);

                                toast.success(
                                  "Product removed from cart."
                                );
                              }}
                              className="flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-text hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between border-t border-border px-5 py-4">
                    <span className="text-sm text-secondary-text">
                      Store Subtotal
                    </span>

                    <span className="font-semibold text-primary-text">
                      $
                      {products
                        .reduce(
                          (sum, product) =>
                            sum +
                            product.sale_price *
                              (product.quantity ?? 1),
                          0
                        )
                        .toFixed(2)}
                    </span>
                  </div>
                </section>
              )
            )}

            <section className="space-y-5 rounded-xl border border-border bg-background p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <MapPin size={21} />
                </div>

                <div>
                  <h2 className="font-semibold text-primary-text">
                    Shipping Address
                  </h2>

                  <p className="mt-1 text-xs text-secondary-text">
                    Select where to deliver your order.
                  </p>
                </div>
              </div>

              {!user?.id ? (
                <div className="rounded-lg border border-border bg-surface p-4">
                  <p className="text-sm text-secondary-text">
                    Sign in to select a delivery address.
                  </p>

                  <Link
                    href="/login"
                    className="mt-3 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white"
                  >
                    Sign In
                  </Link>
                </div>
              ) : addressesQuery.isLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-secondary-text">
                  <Loader2
                    size={18}
                    className="animate-spin text-primary"
                  />

                  Loading addresses...
                </div>
              ) : addressesQuery.isError ? (
                <div className="rounded-lg border border-border bg-surface p-4">
                  <p className="text-sm text-secondary-text">
                    Unable to load your addresses.
                  </p>

                  <button
                    type="button"
                    onClick={() => addressesQuery.refetch()}
                    className="mt-3 text-sm font-medium text-primary"
                  >
                    Try Again
                  </button>
                </div>
              ) : addresses.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-6 text-center">
                  <p className="text-sm text-secondary-text">
                    You have not added a shipping address.
                  </p>

                  <Link
                    href="/profile"
                    className="mt-3 inline-flex text-sm font-medium text-primary"
                  >
                    Manage Addresses
                  </Link>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {addresses.map((address) => (
                    <label
                      key={address.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                        selectedAddressId === address.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="shipping-address"
                        checked={
                          selectedAddressId === address.id
                        }
                        disabled={loading}
                        onChange={() =>
                          setSelectedAddressId(address.id)
                        }
                        className="mt-1 accent-primary"
                      />

                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-primary-text">
                            {address.label}
                          </span>

                          {address.isDefault && (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                              Default
                            </span>
                          )}
                        </div>

                        <p className="break-words text-sm leading-6 text-secondary-text">
                          {address.street}
                          <br />
                          {address.city}, {address.country}
                          {address.zip && ` ${address.zip}`}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {user?.id && addresses.length > 0 && (
                <Link
                  href="/profile"
                  className="inline-flex text-sm font-medium text-primary hover:underline"
                >
                  Manage Addresses
                </Link>
              )}
            </section>

            <section className="space-y-4 rounded-xl border border-border bg-background p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <CreditCard size={21} />
                </div>

                <div>
                  <h2 className="font-semibold text-primary-text">
                    Payment Method
                  </h2>

                  <p className="mt-1 text-xs text-secondary-text">
                    Complete your payment securely.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-primary bg-primary/5 p-4">
                <CreditCard
                  size={23}
                  className="text-primary"
                />

                <div className="flex-1">
                  <p className="text-sm font-semibold text-primary-text">
                    Online Payment
                  </p>

                  <p className="mt-1 text-xs text-secondary-text">
                    Selected · Enter your card details on the next page.
                  </p>
                </div>

                <CheckCircle2
                  size={20}
                  className="shrink-0 text-primary"
                  aria-label="Selected payment method"
                />
              </div>
            </section>

            <Link
              href="/products"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              Continue Shopping
              <ArrowRight size={16} />
            </Link>
          </div>

          <aside className="space-y-5 rounded-xl border border-border bg-background p-5 shadow-sm xl:sticky xl:top-28">
            <h2 className="border-b border-border pb-4 text-lg font-semibold text-primary-text">
              Order Summary
            </h2>

            {shopCount > 1 && (
              <p className="rounded-lg bg-primary/5 p-3 text-xs leading-5 text-secondary-text">
                Checkout covers the selected store only. Products from other stores remain in your cart.
              </p>
            )}

            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-secondary-text">
                  Items
                </span>

                <span className="font-medium text-primary-text">
                  {checkoutQuantity}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-secondary-text">
                  Stores
                </span>

                <span className="font-medium text-primary-text">
                  {checkoutCart.length ? 1 : 0} of {shopCount}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-secondary-text">
                  Subtotal
                </span>

                <span className="font-medium text-primary-text">
                  ${subtotal.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-secondary-text">
                  Shipping
                </span>

                <span className="text-right text-xs text-muted-text">
                  Calculated at checkout
                </span>
              </div>
            </div>

            <div className="space-y-3 border-y border-border py-5">
              <label
                htmlFor="coupon-code"
                className="flex items-center gap-2 text-sm font-semibold text-primary-text"
              >
                <Tag
                  size={17}
                  className="text-primary"
                />

                Discount Code
              </label>

              <input
                id="coupon-code"
                value={couponCode}
                disabled={loading}
                onChange={(event) =>
                  setCouponCode(event.target.value)
                }
                placeholder="Enter coupon code"
                className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary-text outline-none focus:border-primary"
              />

            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-primary-text">
                Estimated Total
              </span>

              <span className="text-2xl font-bold text-primary">
                ${subtotal.toFixed(2)}
              </span>
            </div>

        

            {checkoutBlockedReason && (
              <p role="status" className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs leading-5 text-primary-text">
                {checkoutBlockedReason}
              </p>
            )}

            <button
              type="button"
              onClick={handleCheckout}
              disabled={loading || Boolean(checkoutBlockedReason)}
              className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2
                    size={19}
                    className="animate-spin"
                  />

                  Preparing Checkout...
                </>
              ) : (
                <>
                  {user?.id
                    ? "Proceed to Checkout"
                    : "Sign In to Checkout"}

                  <ArrowRight size={18} />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-muted-text">
              <Lock size={14} />
              Secure Checkout
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default CartPage;
