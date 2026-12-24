
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  Store,
  Users,
  MapPin,
  Globe,
  Clock,
  UserPlus,
  UserCheck,
  Package,
  Tag,
  Star,
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import axiosInstance from "@/utils/axiosInstance";
import { useUser } from "@/hooks/useUser";
import useLocationTracking from "@/hooks/useLocationTracking";
import useDeviceTracking from "@/hooks/useDeviceTracking";

import Rating from "@/shared/components/rating";
import ProductCard, {
  type Product,
} from "@/shared/components/cards/product-card";

interface ShopReview {
  id: string;
  rating: number;
  reviews?: string | null;
  createdAt?: string;
  user?: {
    name?: string;
    avatar?: {
      url: string;
    } | null;
  };
}

interface ShopData {
  id: string;
  name: string;
  bio?: string | null;
  category?: string;
  coverBanner?: string | null;
  address?: string | null;
  opening_hours?: string | null;
  website?: string | null;
  rating?: number | null;
  sellerId?: string;
  avatar?: {
    url: string;
  } | null;
  reviews?: ShopReview[];
  createdAt?: string;
}

export interface SellerProfileProps {
  shop: ShopData;
  followersCount: number;
}

type Tab = "products" | "offers" | "reviews" | "about";

const SellerProfile = ({
  shop,
  followersCount,
}: SellerProfileProps) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { user } = useUser();
  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();

  const [activeTab, setActiveTab] =
    useState<Tab>("products");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const [followers, setFollowers] = useState(
    followersCount
  );

  const visitedRef = useRef("");

  const pageSize = 12;

  useEffect(() => {
    setFollowers(followersCount);
  }, [followersCount, shop.id]);

  useEffect(() => {
    if (
      !user?.id ||
      !location ||
      !deviceInfo
    ) {
      return;
    }

    const visitKey = `${user.id}:${shop.id}`;

    if (visitedRef.current === visitKey) {
      return;
    }

    visitedRef.current = visitKey;

    axiosInstance
      .post("/products/shop-visit", {
        userId: user.id,
        shopId: shop.id,
        action: "shop_visit",
        country: location.country,
        city: location.city,
        device: deviceInfo,
      })
      .catch(() => {
        visitedRef.current = "";
      });
  }, [user?.id, shop.id, location, deviceInfo]);

  const followingQuery = useQuery({
    queryKey: [
      "isFollowing",
      shop.id,
      user?.id,
    ],

    enabled: Boolean(user?.id),

    queryFn: async () => {
      const response = await axiosInstance.get(
        `/products/is-following/${encodeURIComponent(shop.id)}`
      );

      const value =
        response.data?.is_following ??
        response.data?.isFollowing;

      return Boolean(value);
    },
  });

  const isFollowing =
    followingQuery.data ?? false;

  const followMutation = useMutation({
    mutationFn: async () => {
      const endpoint = isFollowing
        ? "/products/unfollow-shop"
        : "/products/follow-shop";

      await axiosInstance.post(endpoint, {
        shopId: shop.id,
      });

      return !isFollowing;
    },

    onSuccess: (following) => {
      setFollowers((previous) =>
        Math.max(
          0,
          previous + (following ? 1 : -1)
        )
      );

      queryClient.setQueryData(
        ["isFollowing", shop.id, user?.id],
        following
      );

      toast.success(
        following
          ? `You are now following ${shop.name}.`
          : `You unfollowed ${shop.name}.`
      );
    },

    onError: () => {
      toast.error(
        "Unable to update follow status."
      );
    },
  });

  const productsQuery = useQuery({
    queryKey: [
      "shop-catalog",
      shop.id,
      activeTab,
      page,
    ],

    enabled:
      activeTab === "products" ||
      activeTab === "offers",

    queryFn: async () => {
      const endpoint =
        activeTab === "offers"
          ? "get-seller-events"
          : "get-seller-product";

      const response = await axiosInstance.get(
        `/products/${endpoint}/${encodeURIComponent(shop.id)}`,
        {
          params: {
            page,
            limit: pageSize,
          },
        }
      );

      return {
        products: (
          response.data?.products ?? []
        ) as Product[],

        totalPages:
          response.data?.pagination?.totalPages ??
          response.data?.totalPages ??
          1,
      };
    },

    staleTime: 60 * 1000,
  });

  const products = (
    productsQuery.data?.products ?? []
  ).filter((product) =>
    product.title
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  const totalPages =
    productsQuery.data?.totalPages ?? 1;

  const reviews = shop.reviews ?? [];

  const tabs = [
    {
      key: "products" as const,
      label: "Products",
      icon: Package,
    },
    {
      key: "offers" as const,
      label: "Offers",
      icon: Tag,
    },
    {
      key: "reviews" as const,
      label: "Reviews",
      icon: Star,
    },
    {
      key: "about" as const,
      label: "About Store",
      icon: Store,
    },
  ];

  const website =
    shop.website &&
    /^https?:\/\//i.test(shop.website)
      ? shop.website
      : null;

  return (
    <div className="page-container space-y-8 py-6 sm:py-10">
      <nav className="flex flex-wrap items-center gap-2 text-sm">
        <Link
          href="/"
          className="text-secondary-text hover:text-primary"
        >
          Home
        </Link>

        <ChevronRight size={15} />

        <Link
          href="/shops"
          className="text-secondary-text hover:text-primary"
        >
          Shops
        </Link>

        <ChevronRight size={15} />

        <span className="font-medium text-primary-text">
          {shop.name}
        </span>
      </nav>

      <section className="overflow-hidden rounded-2xl border border-border bg-background">
        <div className="relative h-44 overflow-hidden bg-surface sm:h-64 lg:h-80">
          {shop.coverBanner ? (
            <Image
              src={shop.coverBanner}
              alt={`${shop.name} cover`}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          ) : (
            <div className="relative flex h-full items-center justify-center overflow-hidden bg-primary/5">
              <div className="absolute size-80 rounded-full border border-primary/10" />

              <div className="absolute size-56 rounded-full border border-primary/20" />

              <Store
                size={72}
                strokeWidth={1.2}
                className="text-primary"
              />
            </div>
          )}
        </div>

        <div className="relative px-5 pb-6 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="relative -mt-12 size-24 shrink-0 overflow-hidden rounded-2xl border-4 border-background bg-surface shadow-sm sm:-mt-16 sm:size-32">
              {shop.avatar?.url ? (
                <Image
                  src={shop.avatar.url}
                  alt={shop.name}
                  fill
                  sizes="128px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-primary/10 text-4xl font-semibold text-primary">
                  {shop.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={
                followMutation.isPending ||
                (Boolean(user?.id) &&
                  (followingQuery.isLoading ||
                    followingQuery.isError))
              }
              onClick={() => {
                if (!user?.id) {
                  router.push("/login");
                  return;
                }

                followMutation.mutate();
              }}
              className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                isFollowing
                  ? "border border-primary/30 bg-primary/5 text-primary"
                  : "bg-primary text-white hover:brightness-95"
              }`}
            >
              {followMutation.isPending ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              ) : isFollowing ? (
                <UserCheck size={17} />
              ) : (
                <UserPlus size={17} />
              )}

              {isFollowing
                ? "Following"
                : "Follow Store"}
            </button>
          </div>

          <div className="mt-5 space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
              {shop.name}
            </h1>

            {shop.category && (
              <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {shop.category}
              </span>
            )}

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Rating
                rating={shop.rating}
                size={17}
                reviewCount={reviews.length}
              />

              <span className="flex items-center gap-2 text-sm text-secondary-text">
                <Users
                  size={17}
                  className="text-primary"
                />

                {followers.toLocaleString()} Followers
              </span>

              {shop.address && (
                <span className="flex items-center gap-2 text-sm text-secondary-text">
                  <MapPin
                    size={17}
                    className="text-primary"
                  />

                  {shop.address}
                </span>
              )}
            </div>

            {shop.bio && (
              <p className="max-w-3xl whitespace-pre-line text-sm leading-7 text-secondary-text">
                {shop.bio}
              </p>
            )}

            {followingQuery.isError && user?.id && (
              <button
                type="button"
                onClick={() => followingQuery.refetch()}
                className="text-xs font-medium text-primary"
              >
                Retry loading follow status
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="flex overflow-x-auto border-b border-border">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setActiveTab(key);
              setPage(1);
              setSearch("");
            }}
            className={`flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 py-4 text-sm font-medium transition sm:px-6 ${
              activeTab === key
                ? "border-primary text-primary"
                : "border-transparent text-secondary-text hover:text-primary"
            }`}
          >
            <Icon size={17} />

            {label}
          </button>
        ))}
      </div>

      {(activeTab === "products" ||
        activeTab === "offers") && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-primary-text">
                {activeTab === "products"
                  ? "Store Products"
                  : "Store Offers"}
              </h2>

              <p className="mt-1 text-sm text-secondary-text">
                Explore collections from {shop.name}.
              </p>
            </div>

            <div className="flex w-full items-center gap-2 rounded-lg border border-border bg-background px-3 sm:w-72">
              <Search
                size={18}
                className="text-muted-text"
              />

              <input
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search this page..."
                className="h-11 min-w-0 flex-1 bg-transparent text-sm text-primary-text outline-none"
              />
            </div>
          </div>

          {productsQuery.isLoading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map(
                (_, index) => (
                  <div
                    key={index}
                    className="animate-pulse overflow-hidden rounded-xl border border-border"
                  >
                    <div className="aspect-square bg-surface" />

                    <div className="space-y-3 p-4">
                      <div className="h-4 rounded bg-border" />
                      <div className="h-4 w-2/3 rounded bg-border" />
                      <div className="h-10 rounded-lg bg-surface" />
                    </div>
                  </div>
                )
              )}
            </div>
          ) : productsQuery.isError ? (
            <div className="rounded-xl border border-border bg-surface p-10 text-center">
              <p className="text-sm text-secondary-text">
                Unable to load this collection.
              </p>

              <button
                type="button"
                onClick={() => productsQuery.refetch()}
                className="mx-auto mt-4 flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white"
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-surface p-12 text-center">
              <Package
                size={42}
                className="mx-auto text-primary"
              />

              <h3 className="mt-4 font-semibold text-primary-text">
                No products found
              </h3>

              <p className="mt-2 text-sm text-secondary-text">
                {search
                  ? "Try a different search term."
                  : "This collection is currently empty."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isEvent={activeTab === "offers"}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  setPage((previous) => previous - 1)
                }
                className="flex size-10 items-center justify-center rounded-lg border border-border hover:border-primary disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={19} />
              </button>

              <span className="text-sm text-secondary-text">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
                className="flex size-10 items-center justify-center rounded-lg border border-border hover:border-primary disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={19} />
              </button>
            </div>
          )}
        </section>
      )}

      {activeTab === "reviews" && (
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-primary-text">
            Customer Reviews
          </h2>

          <div className="flex flex-wrap items-center gap-6 rounded-xl border border-border bg-surface p-6">
            <span className="text-5xl font-bold text-primary">
              {(shop.rating ?? 0).toFixed(1)}
            </span>

            <div className="space-y-2">
              <Rating
                rating={shop.rating}
                size={22}
                showValue={false}
              />

              <p className="text-sm text-secondary-text">
                Based on {reviews.length} reviews
              </p>
            </div>
          </div>

          {reviews.length === 0 ? (
            <div className="rounded-xl border border-border p-10 text-center text-sm text-secondary-text">
              No customer reviews yet.
            </div>
          ) : (
            reviews.map((review) => (
              <article
                key={review.id}
                className="space-y-4 rounded-xl border border-border bg-background p-5"
              >
                <div className="flex items-center gap-3">
                  <div className="relative size-11 overflow-hidden rounded-full bg-primary/10">
                    {review.user?.avatar?.url ? (
                      <Image
                        src={review.user.avatar.url}
                        alt={review.user.name || "Customer"}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-semibold text-primary">
                        {(review.user?.name || "C")
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-primary-text">
                      {review.user?.name || "Customer"}
                    </h3>

                    <Rating rating={review.rating} />
                  </div>
                </div>

                {review.reviews && (
                  <p className="whitespace-pre-line text-sm leading-6 text-secondary-text">
                    {review.reviews}
                  </p>
                )}

                {review.createdAt && (
                  <p className="text-xs text-muted-text">
                    {new Date(
                      review.createdAt
                    ).toLocaleDateString()}
                  </p>
                )}
              </article>
            ))
          )}
        </section>
      )}

      {activeTab === "about" && (
        <section className="space-y-6 rounded-xl border border-border bg-background p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-primary-text">
            About {shop.name}
          </h2>

          <p className="whitespace-pre-line text-sm leading-7 text-secondary-text">
            {shop.bio ||
              "This store has not added a description yet."}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {shop.address && (
              <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
                <MapPin
                  size={22}
                  className="shrink-0 text-primary"
                />

                <div>
                  <h3 className="text-sm font-semibold text-primary-text">
                    Store Address
                  </h3>

                  <p className="mt-2 text-sm text-secondary-text">
                    {shop.address}
                  </p>
                </div>
              </div>
            )}

            {shop.opening_hours && (
              <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
                <Clock
                  size={22}
                  className="shrink-0 text-primary"
                />

                <div>
                  <h3 className="text-sm font-semibold text-primary-text">
                    Opening Hours
                  </h3>

                  <p className="mt-2 text-sm text-secondary-text">
                    {shop.opening_hours}
                  </p>
                </div>
              </div>
            )}

            {website && (
              <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
                <Globe
                  size={22}
                  className="shrink-0 text-primary"
                />

                <div>
                  <h3 className="text-sm font-semibold text-primary-text">
                    Website
                  </h3>

                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 flex items-center gap-2 text-sm text-primary"
                  >
                    Visit Website
                    <ArrowUpRight size={15} />
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};

export default SellerProfile;
