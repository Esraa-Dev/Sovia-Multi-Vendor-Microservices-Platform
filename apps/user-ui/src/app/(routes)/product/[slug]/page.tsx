
import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { isAxiosError } from "axios";

import axiosInstance from "@/utils/axiosInstance";

import ProductDetails from "@/shared/modules/product/product-details";

interface ProductPageProps {
  params: Promise<{
    slug: string;
  }>;
}

const fetchProductDetails = cache(
  async (slug: string) => {
    try {
      const response = await axiosInstance.get(
        `/products/get-product/${encodeURIComponent(slug)}`,
      );

      const product = response.data?.product;

      if (!product) {
        return null;
      }

      if (
        product.isDeleted ||
        product.status === "Pending"
      ) {
        return null;
      }

      return product;
    } catch (error) {
      if (
        isAxiosError(error) &&
        error.response?.status === 404
      ) {
        return null;
      }

      throw error;
    }
  },
);

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;

  const product = await fetchProductDetails(slug);

  if (!product) {
    return {
      title: "Product Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const description =
    product.short_description ||
    product.title;

  const image = product.images?.[0]?.url;

  return {
    title: product.title,

    description,

    openGraph: {
      title: product.title,
      description,
      type: "website",

      images: image
        ? [
            {
              url: image,
              alt: product.title,
            },
          ]
        : [],
    },

    twitter: {
      card: "summary_large_image",
      title: product.title,
      description,
      images: image ? [image] : [],
    },
  };
}

export default async function ProductDetailsPage({
  params,
}: ProductPageProps) {
  const { slug } = await params;

  const product = await fetchProductDetails(slug);

  if (!product) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-background">
      <ProductDetails productInfo={product} />
    </main>
  );
}
