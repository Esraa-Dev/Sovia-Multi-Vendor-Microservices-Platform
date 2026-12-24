
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  Heart,
  ShoppingCart,
  Trash2,
  Package,
  ArrowRight,
  ChevronRight,
  Check,
} from "lucide-react";

import toast from "react-hot-toast";

import { useStore } from "@/store";
import { useUser } from "@/hooks/useUser";
import useLocationTracking from "@/hooks/useLocationTracking";
import useDeviceTracking from "@/hooks/useDeviceTracking";

const WishlistPage = () => {
  const [mounted, setMounted] = useState(false);

  const wishlist = useStore((state) => state.wishlist);
  const cart = useStore((state) => state.cart);


  const removeFromWishlist = useStore(
    (state) => state.removeFromWishlist
  );

  const { user } = useUser();
  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="page-container py-10">
        <div className="h-8 w-48 animate-pulse rounded bg-border" />

        <div className="mt-8 space-y-4">
          {Array.from({ length: 3 }).map(
            (_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-xl border border-border bg-surface"
              />
            )
          )}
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
          Wishlist
        </span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
            <Heart
              size={28}
              className="text-primary"
            />

            My Wishlist
          </h1>

          <p className="mt-2 text-sm text-secondary-text">
            Keep your favorite products in one place.
          </p>
        </div>

        <span className="rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
          {wishlist.length}{" "}
          {wishlist.length === 1 ? "Item" : "Items"}
        </span>
      </div>

      {wishlist.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-5 py-16 text-center">
          <div className="flex size-24 items-center justify-center rounded-full bg-primary/10">
            <Heart
              size={44}
              strokeWidth={1.3}
              className="text-primary"
            />
          </div>

          <h2 className="mt-6 text-xl font-semibold text-primary-text">
            Your wishlist is empty
          </h2>

          <p className="mt-3 max-w-sm text-sm leading-6 text-secondary-text">
            Discover products you love and save them
            here for later.
          </p>

          <Link
            href="/products"
            className="mt-6 flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white"
          >
            Explore Products
            <ArrowRight size={17} />
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-background">
          <div className="hidden grid-cols-[minmax(0,1fr)_140px_130px_180px_50px] gap-4 border-b border-border bg-surface px-6 py-4 text-xs font-semibold uppercase tracking-wide text-secondary-text lg:grid">
            <span>Product</span>
            <span>Price</span>
            <span>Availability</span>
            <span>Action</span>
            <span />
          </div>

          <div className="divide-y divide-border">
            {wishlist.map((product) => {
              const isInCart = cart.some(
                (item) => item.id === product.id
              );

              const isOutOfStock = product.stock <= 0;

              const hasOptions =
                Boolean(product.colors?.length) ||
                Boolean(product.sizes?.length);

              return (
                <article
                  key={product.id}
                  className="grid items-center gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_140px_130px_180px_50px]"
                >
                  <div className="flex min-w-0 items-center gap-4">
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
                          <Package size={30} />
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 space-y-2">
                      <Link
                        href={`/product/${product.slug}`}
                        className="line-clamp-2 text-sm font-semibold text-primary-text hover:text-primary sm:text-base"
                      >
                        {product.title}
                      </Link>

                      {product.category && (
                        <p className="text-xs text-secondary-text">
                          {product.category}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-primary">
                      ${product.sale_price.toFixed(2)}
                    </span>

                    {product.regular_price >
                      product.sale_price && (
                      <span className="text-xs text-secondary-text line-through">
                        ${product.regular_price.toFixed(2)}
                      </span>
                    )}
                  </div>

                  <div>
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                        isOutOfStock
                          ? "bg-red-50 text-red-600"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {isOutOfStock
                        ? "Out of Stock"
                        : "In Stock"}
                    </span>
                  </div>

                  <div>
                    {isInCart ? (
                      <Link
                        href="/cart"
                        className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-2.5 text-sm font-medium text-primary"
                      >
                        <Check size={16} />
                        View Cart
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => {
                          window.location.assign(
                            `/product/${encodeURIComponent(product.slug)}`
                          );
                        }}
                        className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ShoppingCart size={16} />

                        {hasOptions
                          ? "Select Options"
                          : "View Product"}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-label={`Remove ${product.title}`}
                    onClick={() => {
                      removeFromWishlist(
                        product.id,
                        user,
                        location,
                        deviceInfo
                      );

                      toast.success(
                        "Removed from wishlist."
                      );
                    }}
                    className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-text transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={18} />
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/products"
          className="text-sm font-medium text-primary hover:underline"
        >
          Continue Shopping
        </Link>

        {cart.length > 0 && (
          <Link
            href="/cart"
            className="flex items-center gap-2 rounded-lg border border-border bg-background px-5 py-3 text-sm font-medium text-primary-text hover:border-primary hover:text-primary"
          >
            <ShoppingCart size={17} />
            View Shopping Cart
          </Link>
        )}
      </div>
    </div>
  );
};

export default WishlistPage;
