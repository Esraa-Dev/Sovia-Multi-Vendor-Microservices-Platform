
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import {
  X,
  ShoppingCart,
  Heart,
  MapPin,
  MessageCircle,
  Truck,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
  Package,
  ArrowUpRight,
} from "lucide-react";

import Rating from "../rating";
import { useStore } from "@/store";
import { useUser } from "@/hooks/useUser";
import useLocationTracking from "@/hooks/useLocationTracking";
import useDeviceTracking from "@/hooks/useDeviceTracking";

type ProductImage = {
  id?: string;
  url: string;
};

type Product = {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  images: ProductImage[];
  sale_price: number;
  regular_price: number;
  ratings: number;
  stock: number;
  total_sales: number;
  category?: string;
  subCategory?: string;
  shopId?: string;
  brand?: string | null;
  colors?: string[];
  sizes?: string[];
  starting_date?: string | null;
  ending_date?: string | null;
  shop?: {
    id: string;
    name: string;
    avatar?: string | null;
    address?: string | null;
  };
};

type ProductDetailsCardProps = {
  data: Product;
  setOpen: (open: boolean) => void;
};

const ProductDetailsCard = ({
  data,
  setOpen,
}: ProductDetailsCardProps) => {
  const router = useRouter();

  const [activeImage, setActiveImage] =
    useState(0);

  const [quantity, setQuantity] =
    useState(1);

  const [selectedColor, setSelectedColor] =
    useState("");

  const [selectedSize, setSelectedSize] =
    useState("");

  const [error, setError] = useState("");

  const [success, setSuccess] =
    useState("");

  const wishlist = useStore(
    (state) => state.wishlist
  );

  const cart = useStore(
    (state) => state.cart
  );

  const addToCart = useStore(
    (state) => state.addToCart
  );

  const addToWishlist = useStore(
    (state) => state.addToWishlist
  );

  const removeFromWishlist = useStore(
    (state) => state.removeFromWishlist
  );

  const { user } = useUser();

  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();

  const images = data.images ?? [];
  const colors = data.colors ?? [];
  const sizes = data.sizes ?? [];

  const shopId =
    data.shopId ?? data.shop?.id ?? "";

  const isInWishlist = wishlist.some(
    (item) => item.id === data.id
  );

  const quantityInCart = cart
    .filter((item) => item.id === data.id)
    .reduce(
      (total, item) =>
        total + (item.quantity ?? 1),
      0
    );

  const availableStock = Math.max(
    0,
    data.stock - quantityInCart
  );

  const isOutOfStock = data.stock <= 0;

  const eventExpired = Boolean(
    data.ending_date &&
      new Date(data.ending_date).getTime() <
        Date.now()
  );

  const eventNotStarted = Boolean(
    data.starting_date &&
      new Date(data.starting_date).getTime() >
        Date.now()
  );

  const isUnavailable =
    isOutOfStock ||
    eventExpired ||
    eventNotStarted;

  const discountPercentage =
    data.regular_price > data.sale_price &&
    data.regular_price > 0
      ? Math.round(
          ((data.regular_price -
            data.sale_price) /
            data.regular_price) *
            100
        )
      : 0;

  useEffect(() => {
    setActiveImage(0);
    setQuantity(1);
    setSelectedColor("");
    setSelectedSize("");
    setError("");
    setSuccess("");
  }, [data.id]);

  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleEscape = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [setOpen]);

  const previousImage = () => {
    if (images.length < 2) return;

    setActiveImage(
      (current) =>
        (current - 1 + images.length) %
        images.length
    );
  };

  const nextImage = () => {
    if (images.length < 2) return;

    setActiveImage(
      (current) =>
        (current + 1) % images.length
    );
  };

  const normalizeProduct = () => ({
    ...data,
    category: data.category ?? "",
    colors,
    sizes,
    shopId,
    images: images.map((image, index) => ({
      id:
        image.id ??
        `${data.id}-${index}`,
      url: image.url,
    })),
    selectedColor,
    selectedSize,
  });

  const handleWishlist = () => {
    if (isInWishlist) {
      removeFromWishlist(
        data.id,
        user,
        location,
        deviceInfo
      );
    } else {
      addToWishlist(
        normalizeProduct(),
        user,
        location,
        deviceInfo
      );
    }
  };

  const handleAddToCart = () => {
    setError("");
    setSuccess("");

    if (isUnavailable) {
      setError(
        "This product is currently unavailable."
      );

      return;
    }

    if (!shopId) {
      setError(
        "Seller information is unavailable."
      );

      return;
    }

    if (colors.length && !selectedColor) {
      setError("Please select a color.");
      return;
    }

    if (sizes.length && !selectedSize) {
      setError("Please select a size.");
      return;
    }

    if (
      quantity < 1 ||
      quantity > availableStock
    ) {
      setError(
        "The selected quantity exceeds available stock."
      );

      return;
    }

    const existingItem = cart.find(
      (item) => item.id === data.id
    );

    if (
      existingItem &&
      (
        (existingItem.selectedColor ?? "") !==
          selectedColor ||
        (existingItem.selectedSize ?? "") !==
          selectedSize
      )
    ) {
      setError(
        "Remove the existing product from your cart before choosing another variant."
      );

      return;
    }

    addToCart(
      normalizeProduct(),
      user,
      location,
      deviceInfo,
      quantity
    );

    setSuccess(
      "Product added to your cart."
    );
  };

  const handleChat = () => {
    if (!user?.id) {
      setOpen(false);
      router.push("/login");
      return;
    }

    if (!shopId) {
      setError(
        "Seller information is unavailable."
      );

      return;
    }

    setOpen(false);

    router.push(
      `/inbox?shopId=${encodeURIComponent(
        shopId
      )}`
    );
  };

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-6"
      onClick={(event) => {
        if (
          event.target === event.currentTarget
        ) {
          setOpen(false);
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
        className="relative max-h-[92dvh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-border bg-background shadow-xl"
      >
        <button
          type="button"
          aria-label="Close quick view"
          onClick={() => setOpen(false)}
          className="absolute right-4 top-4 z-20 flex size-9 items-center justify-center rounded-full border border-border bg-background text-primary-text shadow-sm transition hover:bg-surface"
        >
          <X size={20} />
        </button>

        <div className="grid gap-6 p-4 sm:p-6 md:grid-cols-2 lg:gap-8">
          <div className="min-w-0 space-y-3">
            <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-surface">
              {images[activeImage]?.url ? (
                <Image
                  src={images[activeImage].url}
                  alt={data.title}
                  fill
                  sizes="(max-width: 768px) 90vw, 480px"
                  className="object-contain p-4"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-muted-text">
                  <Package size={48} />
                </div>
              )}

              {discountPercentage > 0 && (
                <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">
                  -{discountPercentage}%
                </span>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={previousImage}
                    className="absolute left-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background shadow-sm"
                  >
                    <ChevronLeft size={19} />
                  </button>

                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={nextImage}
                    className="absolute right-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background shadow-sm"
                  >
                    <ChevronRight size={19} />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((image, index) => (
                  <button
                    type="button"
                    key={image.id ?? index}
                    aria-label={`View image ${index + 1}`}
                    onClick={() =>
                      setActiveImage(index)
                    }
                    className={`relative size-16 shrink-0 overflow-hidden rounded-lg border-2 bg-surface sm:size-20 ${
                      activeImage === index
                        ? "border-primary"
                        : "border-border"
                    }`}
                  >
                    <Image
                      src={image.url}
                      alt={`${data.title} ${index + 1}`}
                      fill
                      sizes="80px"
                      className="object-contain p-1"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-5 pt-3">
            <div>
              {data.brand && (
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
                  {data.brand}
                </p>
              )}

              <h2
                id="quick-view-title"
                className="pr-7 text-xl font-semibold leading-tight text-primary-text sm:text-2xl"
              >
                {data.title}
              </h2>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Rating rating={data.ratings} />

                <span className="text-xs text-secondary-text">
                  {data.total_sales ?? 0} sold
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-2xl font-semibold text-primary">
                {formatPrice(data.sale_price)}
              </span>

              {discountPercentage > 0 && (
                <span className="text-sm text-muted-text line-through">
                  {formatPrice(data.regular_price)}
                </span>
              )}
            </div>

            <p className="text-sm leading-6 text-secondary-text">
              {data.short_description}
            </p>

            <div className="border-t border-border pt-4">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                  isUnavailable
                    ? "bg-red-50 text-red-600"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {eventExpired
                  ? "Offer ended"
                  : eventNotStarted
                    ? "Coming soon"
                    : isOutOfStock
                      ? "Out of stock"
                      : `${data.stock} in stock`}
              </span>
            </div>

            {colors.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-primary-text">
                  Color

                  {selectedColor && (
                    <span className="ml-2 text-xs text-secondary-text">
                      {selectedColor}
                    </span>
                  )}
                </p>

                <div className="flex flex-wrap gap-2">
                  {colors.map((color) => (
                    <button
                      type="button"
                      key={color}
                      title={color}
                      aria-label={`Select ${color}`}
                      aria-pressed={
                        selectedColor === color
                      }
                      onClick={() => {
                        setSelectedColor(color);
                        setError("");
                      }}
                      className={`flex size-9 items-center justify-center rounded-full border-2 p-1 ${
                        selectedColor === color
                          ? "border-primary"
                          : "border-border"
                      }`}
                    >
                      <span
                        className="size-full rounded-full border border-black/5"
                        style={{
                          backgroundColor: color,
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sizes.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-primary-text">
                  Size
                </p>

                <div className="flex flex-wrap gap-2">
                  {sizes.map((size) => (
                    <button
                      type="button"
                      key={size}
                      aria-pressed={
                        selectedSize === size
                      }
                      onClick={() => {
                        setSelectedSize(size);
                        setError("");
                      }}
                      className={`min-w-10 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                        selectedSize === size
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-primary-text hover:bg-surface"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 items-center rounded-lg border border-border">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() =>
                    setQuantity((current) =>
                      Math.max(1, current - 1)
                    )
                  }
                  className="flex size-10 items-center justify-center text-primary-text disabled:opacity-30"
                >
                  <Minus size={16} />
                </button>

                <span className="w-8 text-center text-sm font-medium">
                  {quantity}
                </span>

                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={
                    quantity >= availableStock ||
                    isUnavailable
                  }
                  onClick={() =>
                    setQuantity((current) =>
                      Math.min(
                        current + 1,
                        availableStock
                      )
                    )
                  }
                  className="flex size-10 items-center justify-center text-primary-text disabled:opacity-30"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                disabled={
                  isUnavailable ||
                  availableStock === 0
                }
                onClick={handleAddToCart}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingCart size={18} />

                {availableStock === 0 &&
                !isOutOfStock
                  ? "Stock limit reached"
                  : "Add to Cart"}
              </button>

              <button
                type="button"
                aria-label="Toggle wishlist"
                aria-pressed={isInWishlist}
                onClick={handleWishlist}
                className={`flex size-11 items-center justify-center rounded-lg border transition ${
                  isInWishlist
                    ? "border-red-200 bg-red-50 text-red-500"
                    : "border-border text-secondary-text hover:text-primary"
                }`}
              >
                <Heart
                  size={20}
                  fill={
                    isInWishlist
                      ? "currentColor"
                      : "none"
                  }
                />
              </button>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-xs text-red-600"
              >
                {error}
              </p>
            )}

            {success && (
              <p
                role="status"
                className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700"
              >
                {success}
              </p>
            )}

            {data.shop && (
              <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-secondary-text">
                      Sold by
                    </p>

                    <p className="mt-1 truncate text-sm font-semibold text-primary-text">
                      {data.shop.name}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleChat}
                    className="flex shrink-0 items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-primary-text transition hover:border-primary hover:text-primary"
                  >
                    <MessageCircle size={16} />
                    Chat
                  </button>
                </div>

                {data.shop.address && (
                  <div className="flex items-center gap-2 text-xs text-secondary-text">
                    <MapPin size={15} />
                    {data.shop.address}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-3 text-xs text-secondary-text">
              <Truck
                size={20}
                className="shrink-0 text-primary"
              />

              Shipping details depend on your
              delivery address.
            </div>

            <button
              type="button"
              onClick={() => {
                setOpen(false);

                router.push(
                  `/product/${encodeURIComponent(
                    data.slug
                  )}`
                );
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-border px-4 py-3 text-sm font-medium text-primary-text transition hover:border-primary hover:text-primary"
            >
              View Full Product Details
              <ArrowUpRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailsCard;
