"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  Heart,
  ShoppingCart,
  User,
  Menu,
  ChevronDown,
  LayoutGrid,
  ArrowUpRight,
  Loader2,
} from "lucide-react";

import NavLinks from "./NavLinks";
import MobileNav from "./MobileNav";
import SearchBar from "./SearchBar";

import { useStore } from "@/store";
import axiosInstance from "@/utils/axiosInstance";

type UserData = {
  id: string;
  name: string;
  email: string;
};

type MainNavProps = {
  user?: UserData;
  isLoading: boolean;
};

type CategoriesResponse = {
  categories?: string[];
};

export default function MainNav({
  user,
  isLoading,
}: MainNavProps) {
  const [open, setOpen] = useState(false);
  const [isSticky, setIsSticky] = useState(false);
  const [showCategories, setShowCategories] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const wishlist = useStore((state) => state.wishlist);
  const cart = useStore((state) => state.cart);

  const sellerUrl =
    process.env.NEXT_PUBLIC_BECOME_A_SELLER_URL;

  const {
    data: categories = [],
    isLoading: categoriesLoading,
    isError: categoriesError,
  } = useQuery({
    queryKey: ["header-category-names"],

    queryFn: async () => {
      const response =
        await axiosInstance.get<CategoriesResponse>(
          "/products/get-categories",
        );

      return response.data.categories ?? [];
    },

    staleTime: 1000 * 60 * 10,
  });

  const { data: logo } = useQuery({
    queryKey: ["layout-logo"],

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/get-layout-data",
      );

      return response.data?.layout?.logo;
    },

    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    const handleScroll = () => {
      setIsSticky(window.scrollY > 80);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowCategories(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowCategories(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside,
      );

      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <>
      {isSticky && (
        <div
          aria-hidden="true"
          className="h-[116px] lg:h-14"
        />
      )}

      <nav
        className={`w-full ${
          isSticky
            ? "fixed inset-x-0 top-0 z-50 shadow-sm"
            : "relative"
        }`}
      >
        {/* Desktop navigation */}

        <div className="hidden bg-primary lg:block">
          <div className="page-container flex h-14 items-center gap-8">
            <div
              ref={dropdownRef}
              className="relative h-full shrink-0"
            >
              <button
                type="button"
                aria-expanded={showCategories}
                onClick={() =>
                  setShowCategories((previous) => !previous)
                }
                className="flex h-full min-w-56 cursor-pointer items-center justify-between gap-4 bg-black/10 px-5 text-sm font-medium text-white transition hover:bg-black/15"
              >
                <span className="flex items-center gap-3">
                  <LayoutGrid size={19} />
                  All Categories
                </span>

                <ChevronDown
                  size={16}
                  className={`transition-transform ${
                    showCategories ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showCategories && (
                <div className="absolute left-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-border bg-background shadow-lg">
                  {categoriesLoading ? (
                    <div className="flex items-center justify-center gap-2 p-5 text-sm text-secondary-text">
                      <Loader2
                        size={18}
                        className="animate-spin text-primary"
                      />
                      Loading categories...
                    </div>
                  ) : categoriesError ? (
                    <p className="p-5 text-sm text-secondary-text">
                      Unable to load categories.
                    </p>
                  ) : categories.length ? (
                    <div className="max-h-96 overflow-y-auto p-2">
                      {categories.map((category) => (
                        <Link
                          key={category}
                          href={`/products?category=${encodeURIComponent(category)}`}
                          onClick={() =>
                            setShowCategories(false)
                          }
                          className="flex items-center justify-between rounded-lg px-4 py-3 text-sm text-primary-text transition hover:bg-surface hover:text-primary"
                        >
                          {category}
                          <ArrowUpRight size={15} />
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="p-5 text-sm text-secondary-text">
                      No categories available.
                    </p>
                  )}

                  <div className="border-t border-border p-2">
                    <Link
                      href="/products"
                      onClick={() => setShowCategories(false)}
                      className="block rounded-lg px-4 py-3 text-sm font-medium text-primary hover:bg-primary/5"
                    >
                      Browse all products
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <NavLinks />

            {sellerUrl && (
              <Link
                href={sellerUrl}
                className="ml-auto flex shrink-0 items-center gap-2 text-sm font-medium text-white hover:underline"
              >
                Become a Seller
                <ArrowUpRight size={16} />
              </Link>
            )}
          </div>
        </div>

        {/* Mobile navigation */}

        <div className="border-b border-border bg-background lg:hidden">
          <div className="page-container flex h-16 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setOpen(true)}
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-primary-text hover:bg-surface"
              >
                <Menu size={24} />
              </button>

              <Link href="/" className="shrink-0">
                <Image
                  src={logo||'/logo.png'}
                  alt="Marketplace logo"
                  width={115}
                  height={45}
                  className="max-h-10 w-auto object-contain"
                />
              </Link>
            </div>

            <div className="flex items-center gap-4">
              <Link
                href="/wishlist"
                aria-label={`Wishlist, ${wishlist.length} items`}
                className="relative text-primary-text"
              >
                <Heart size={22} strokeWidth={1.7} />

                <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 text-white">
                  {wishlist.length}
                </span>
              </Link>

              <Link
                href="/cart"
                aria-label={`Cart, ${cart.length} items`}
                className="relative text-primary-text"
              >
                <ShoppingCart size={22} strokeWidth={1.7} />

                <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 text-white">
                  {cart.length}
                </span>
              </Link>

              {isLoading ? (
                <Loader2
                  size={20}
                  className="animate-spin text-primary"
                />
              ) : (
                <Link
                  href={user ? "/profile" : "/login"}
                  aria-label="My account"
                  className="text-primary-text"
                >
                  <User size={23} strokeWidth={1.7} />
                </Link>
              )}
            </div>
          </div>

          <div className="page-container pb-2">
            <SearchBar mobile />
          </div>
        </div>
      </nav>

      <MobileNav
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}