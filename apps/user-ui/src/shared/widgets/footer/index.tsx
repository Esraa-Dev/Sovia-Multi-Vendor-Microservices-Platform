"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";

import {
  Store,
  ShoppingBag,
  Tag,
  LayoutGrid,
  ArrowUpRight,
} from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";

type LayoutResponse = {
  layout?: {
    logo?: string | null;
    categories?: string[];
  } | null;
};

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "All Products", href: "/products" },
  { label: "Explore Shops", href: "/shops" },
  { label: "Special Offers", href: "/offers" },
];

const accountLinks = [
  { label: "My Account", href: "/profile" },
  { label: "My Wishlist", href: "/wishlist" },
  { label: "Shopping Cart", href: "/cart" },
  {
    label: "My Orders",
    href: "/profile?active=my+orders",
  },
];

const features = [
  {
    icon: Store,
    title: "Independent Stores",
    description: "Explore different sellers",
  },
  {
    icon: ShoppingBag,
    title: "Wide Selection",
    description: "Discover products you love",
  },
  {
    icon: Tag,
    title: "Special Offers",
    description: "Find the latest deals",
  },
  {
    icon: LayoutGrid,
    title: "Shop by Category",
    description: "Find what you need",
  },
];

export default function Footer() {
  const sellerUrl =
    process.env.NEXT_PUBLIC_BECOME_A_SELLER_URL;

  const { data: layout } = useQuery({
    queryKey: ["footer-layout-data"],

    queryFn: async () => {
      const response =
        await axiosInstance.get<LayoutResponse>(
          "/get-layout-data",
        );

      return response.data.layout ?? null;
    },

    staleTime: 1000 * 60 * 10,
    retry: 1,
  });

  const categories = layout?.categories?.slice(0, 6) ?? [];

  return (
    <footer className="mt-16 border-t border-border bg-background text-primary-text">
      {/* Marketplace features */}

      <div className="border-b border-border bg-surface">
        <div className="page-container grid grid-cols-1 gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="flex items-center gap-3"
              >
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon size={23} strokeWidth={1.7} />
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-primary-text">
                    {feature.title}
                  </h3>

                  <p className="mt-1 text-xs text-secondary-text">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer content */}

      <div className="page-container grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="col-span-2 lg:col-span-1">
          <Link href="/" className="inline-block">
            <Image
              src={layout?.logo || "/logo.png"}
              alt="Marketplace logo"
              width={150}
              height={60}
              className="max-h-14 object-contain"
            />
          </Link>

          <p className="mt-5 max-w-xs text-sm leading-7 text-secondary-text">
            Discover a marketplace that brings independent
            sellers and customers together. Explore products,
            discover new stores, and find your next favorite
            purchase.
          </p>

          {sellerUrl && (
            <Link
              href={sellerUrl}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-white transition hover:brightness-95"
            >
              Become a Seller
              <ArrowUpRight size={16} />
            </Link>
          )}
        </div>

        <div>
          <h3 className="mb-5 text-sm font-semibold text-primary-text">
            Quick Links
          </h3>

          <ul className="space-y-3">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-secondary-text transition hover:text-primary"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-5 text-sm font-semibold text-primary-text">
            My Account
          </h3>

          <ul className="space-y-3">
            {accountLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-secondary-text transition hover:text-primary"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-5 text-sm font-semibold text-primary-text">
            Categories
          </h3>

          <ul className="space-y-3">
            {categories.map((category) => (
              <li key={category}>
                <Link
                  href={`/products?category=${encodeURIComponent(category)}`}
                  className="text-sm text-secondary-text transition hover:text-primary"
                >
                  {category}
                </Link>
              </li>
            ))}

            <li>
              <Link
                href="/products"
                className="text-sm font-medium text-primary hover:underline"
              >
                View all categories
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom footer */}

      <div className="border-t border-border">
        <div className="page-container flex flex-col items-center justify-between gap-4 py-5 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-secondary-text">
            © {new Date().getFullYear()} E-Shop.
            All rights reserved.
          </p>

          <p className="text-xs text-secondary-text">
            Multi-Vendor Online Marketplace
          </p>
        </div>
      </div>
    </footer>
  );
}