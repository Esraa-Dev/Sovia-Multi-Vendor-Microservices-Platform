
import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { isAxiosError } from "axios";

import axiosInstance from "@/utils/axiosInstance";
import SellerProfile from "@/shared/modules/seller/seller-profile";

interface ShopPageProps {
  params: Promise<{
    id: string;
  }>;
}

const getShopDetails = cache(async (id: string) => {
  try {
    const response = await axiosInstance.get(
      `/products/get-seller-details/${encodeURIComponent(id)}`
    );

    if (!response.data?.shop) {
      return null;
    }

    return response.data;
  } catch (error) {
    if (
      isAxiosError(error) &&
      error.response?.status === 404
    ) {
      return null;
    }

    throw error;
  }
});

export async function generateMetadata({
  params,
}: ShopPageProps): Promise<Metadata> {
  const { id } = await params;

  const data = await getShopDetails(id);

  if (!data?.shop) {
    return {
      title: "Store Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const shop = data.shop;

  const description =
    shop.bio || `Discover products from ${shop.name}.`;

  const image =
    shop.coverBanner || shop.avatar?.url;

  return {
    title: shop.name,
    description,
    openGraph: {
      title: shop.name,
      description,
      type: "website",
      images: image
        ? [{ url: image, alt: shop.name }]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: shop.name,
      description,
      images: image ? [image] : [],
    },
  };
}

export default async function ShopDetailsPage({
  params,
}: ShopPageProps) {
  const { id } = await params;

  const data = await getShopDetails(id);

  if (!data?.shop) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background">
      <SellerProfile
        shop={data.shop}
        followersCount={data.followersCount ?? 0}
      />
    </div>
  );
}
