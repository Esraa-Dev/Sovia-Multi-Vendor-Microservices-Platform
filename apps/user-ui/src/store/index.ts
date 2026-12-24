
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { sendKafkaEvent } from "@/actions/track-user";

export interface Product {
  id: string;
  title: string;
  slug: string;
  category: string;
  subCategory?: string;
  images: {
    id: string;
    url: string;
  }[];
  sale_price: number;
  regular_price: number;
  stock: number;
  colors: string[];
  sizes: string[];
  shopId: string;
  quantity?: number;
  selectedColor?: string;
  selectedSize?: string;
}

interface StoreState {
  cart: Product[];
  wishlist: Product[];

  addToCart: (
    product: Product,
    user?: any,
    location?: any,
    deviceInfo?: any,
    quantity?: number
  ) => void;

  removeFromCart: (
    productId: string,
    user?: any,
    location?: any,
    deviceInfo?: any
  ) => void;

  deleteFromCart: (
    productId: string
  ) => void;

  addToWishlist: (
    product: Product,
    user?: any,
    location?: any,
    deviceInfo?: any
  ) => void;

  removeFromWishlist: (
    productId: string,
    user?: any,
    location?: any,
    deviceInfo?: any
  ) => void;

  clearCart: () => void;

  clearWishlist: () => void;
}

const normalizeStock = (
  stock: number
): number => {
  const value = Number(stock);

  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.floor(value));
};

const normalizeQuantity = (
  quantity: number
): number => {
  const value = Number(quantity);

  if (!Number.isFinite(value)) {
    return 1;
  }

  return Math.max(1, Math.floor(value));
};

const normalizeProduct = (
  product: Product
): Product => ({
  ...product,

  category: product.category ?? "",

  images: Array.isArray(product.images)
    ? product.images
    : [],

  colors: Array.isArray(product.colors)
    ? product.colors
    : [],

  sizes: Array.isArray(product.sizes)
    ? product.sizes
    : [],

  stock: normalizeStock(product.stock),

  selectedColor:
    product.selectedColor ?? "",

  selectedSize:
    product.selectedSize ?? "",
});

const hasSameOptions = (
  first: Product,
  second: Product
) =>
  (first.selectedColor ?? "") ===
    (second.selectedColor ?? "") &&
  (first.selectedSize ?? "") ===
    (second.selectedSize ?? "");

const trackActivity = async (
  product: Product,
  action: string,
  user?: any,
  location?: any,
  deviceInfo?: any
) => {
  if (!user?.id || !product.id) {
    return;
  }

  try {
    await sendKafkaEvent({
      userId: user.id,
      productId: product.id,
      action,
      shopId: product.shopId,
      country:
        location?.country ?? "",
      city:
        location?.city ?? "",
      device:
        deviceInfo?.device ?? "",
    });
  } catch (error) {
    console.error(
      "Unable to track user activity:",
      error
    );
  }
};

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      cart: [],

      wishlist: [],

      addToCart: (
        product,
        user,
        location,
        deviceInfo,
        quantity = 1
      ) => {
        if (!product?.id) return;

        const normalized =
          normalizeProduct(product);

        const stock = normalized.stock;

        if (stock <= 0) return;

        const requestedQuantity =
          normalizeQuantity(quantity);

        const existingProduct =
          get().cart.find(
            (item) =>
              item.id === normalized.id
          );

        if (
          existingProduct &&
          !hasSameOptions(
            existingProduct,
            normalized
          )
        ) {
          return;
        }

        const currentQuantity =
          existingProduct
            ? normalizeQuantity(
                existingProduct.quantity ?? 1
              )
            : 0;

        if (currentQuantity >= stock) {
          return;
        }

        const nextQuantity = Math.min(
          currentQuantity +
            requestedQuantity,
          stock
        );

        set((state) => ({
          cart: existingProduct
            ? state.cart.map((item) =>
                item.id === normalized.id
                  ? {
                      ...item,
                      ...normalized,
                      quantity: nextQuantity,
                    }
                  : item
              )
            : [
                ...state.cart,
                {
                  ...normalized,
                  quantity: nextQuantity,
                },
              ],
        }));

        void trackActivity(
          normalized,
          "add_to_cart",
          user,
          location,
          deviceInfo
        );
      },

      removeFromCart: (
        productId,
        user,
        location,
        deviceInfo
      ) => {
        const existingProduct =
          get().cart.find(
            (item) =>
              item.id === productId
          );

        if (!existingProduct) return;

        const quantity =
          normalizeQuantity(
            existingProduct.quantity ?? 1
          );

        set((state) => ({
          cart:
            quantity <= 1
              ? state.cart.filter(
                  (item) =>
                    item.id !== productId
                )
              : state.cart.map((item) =>
                  item.id === productId
                    ? {
                        ...item,
                        quantity: quantity - 1,
                      }
                    : item
                ),
        }));

        void trackActivity(
          existingProduct,
          "remove_from_cart",
          user,
          location,
          deviceInfo
        );
      },

      deleteFromCart: (productId) => {
        set((state) => ({
          cart: state.cart.filter(
            (item) =>
              item.id !== productId
          ),
        }));
      },

      addToWishlist: (
        product,
        user,
        location,
        deviceInfo
      ) => {
        if (!product?.id) return;

        const exists =
          get().wishlist.some(
            (item) =>
              item.id === product.id
          );

        if (exists) return;

        const normalized =
          normalizeProduct(product);

        set((state) => ({
          wishlist: [
            ...state.wishlist,
            {
              ...normalized,
              quantity: 1,
            },
          ],
        }));

        void trackActivity(
          normalized,
          "add_to_wishlist",
          user,
          location,
          deviceInfo
        );
      },

      removeFromWishlist: (
        productId,
        user,
        location,
        deviceInfo
      ) => {
        const existingProduct =
          get().wishlist.find(
            (item) =>
              item.id === productId
          );

        if (!existingProduct) return;

        set((state) => ({
          wishlist:
            state.wishlist.filter(
              (item) =>
                item.id !== productId
            ),
        }));

        void trackActivity(
          existingProduct,
          "remove_from_wishlist",
          user,
          location,
          deviceInfo
        );
      },

      clearCart: () => {
        set({
          cart: [],
        });
      },

      clearWishlist: () => {
        set({
          wishlist: [],
        });
      },
    }),

    {
      name: "store-storage",

      partialize: (state) => ({
        cart: state.cart,
        wishlist: state.wishlist,
      }),
    }
  )
);
