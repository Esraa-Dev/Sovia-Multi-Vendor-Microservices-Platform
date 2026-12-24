"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { Heart, ShoppingCart, User } from "lucide-react";

import SearchBar from "./SearchBar";
import { useStore } from "@/store";
import axiosInstance from "@/utils/axiosInstance";

type UserData = {
  id: string;
  name: string;
  email: string;
};

type TopHeaderProps = {
  user?: UserData;
  isLoading: boolean;
};

type LayoutResponse = {
  layout?: {
    logo?: string | null;
    categories?: string[];
  } | null;
};

export default function TopHeader({
  user,
  isLoading,
}: TopHeaderProps) {
  const wishlist = useStore((state) => state.wishlist);
  const cart = useStore((state) => state.cart);

  const { data: logoUrl } = useQuery({
    queryKey: ["layout-logo"],
    queryFn: async () => {
      const res = await axiosInstance.get<LayoutResponse>(
        "/get-layout-data",
      );

      return res.data?.layout?.logo || "/logo.png";
    },
    staleTime: 1000 * 60 * 10,
  });

  const cartTotal = cart.reduce(
    (total, item) =>
      total + item.sale_price * (item.quantity ?? 1),
    0,
  );

  return (
    <div className="border-b border-border bg-background">
      <div className="page-container hidden h-20 items-center justify-between gap-6 lg:flex xl:gap-10">
        <Link href="/" className="shrink-0">
          <Image
            src={logoUrl|| '/logo.png'}
            alt="Store logo"
            width={150}
            height={60}
            priority
            className="max-h-14 object-contain"
          />
        </Link>

        <SearchBar />

        <div className="flex shrink-0 items-center">
          <Link
            href="/wishlist"
            className="group flex items-center gap-3 border-r border-border pr-5"
          >
            <div className="relative">
              <Heart
                size={24}
                strokeWidth={1.6}
                className="text-primary-text transition group-hover:text-primary"
              />

              <span className="absolute -right-2 -top-2 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 text-white">
                {wishlist.length}
              </span>
            </div>

            <span className="hidden text-sm font-medium text-primary-text xl:block">
              Wishlist
            </span>
          </Link>

          <Link
            href={user ? "/profile" : "/login"}
            className="group flex items-center gap-3 border-r border-border px-5"
          >
            <User
              size={24}
              strokeWidth={1.6}
              className="text-primary-text transition group-hover:text-primary"
            />

            <div className="leading-tight">
             {user?.name && <p className="text-xs text-secondary-text"> Hello,</p>}
              {isLoading ? (
                <div className="mt-1 h-4 w-16 animate-pulse rounded bg-surface" />
              ) : (
                <p className="max-w-28 truncate text-sm font-medium text-primary-text group-hover:text-primary">
                  {user?.name || "Sign In"}
                </p>
              )}
            </div>
          </Link>

          <Link
            href="/cart"
            className="group flex items-center gap-3 pl-5"
          >
            <div className="relative">
              <ShoppingCart
                size={24}
                strokeWidth={1.6}
                className="text-primary-text transition group-hover:text-primary"
              />

              <span className="absolute -right-2 -top-2 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 text-white">
                {cart.length}
              </span>
            </div>

            <div>
              <p className="text-xs text-secondary-text">
                Cart
              </p>

              <p className="text-sm font-semibold text-primary-text">
                ${cartTotal.toFixed(2)}
              </p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}