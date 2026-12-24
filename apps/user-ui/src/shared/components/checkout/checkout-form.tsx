
"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";

import {
  useStripe,
  useElements,
  PaymentElement,
} from "@stripe/react-stripe-js";

import {
  Loader2,
  Lock,
  ShoppingBag,
  Package,
  Tag,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

interface CartItem {
  id: string;
  title: string;
  quantity?: number;
  sale_price?: number;
  sale?: number;
  selectedColor?: string;
  selectedSize?: string;
  images?: {
    id?: string;
    url: string;
  }[];
}

interface CheckoutFormProps {
  clientSecret: string;
  cart: CartItem[];
  coupon?: string;
  sessionId: string;
  totalAmount: number;
}

const CheckoutForm = ({
  clientSecret,
  cart,
  coupon,
  sessionId,
  totalAmount,
}: CheckoutFormProps) => {
  const stripe = useStripe();
  const elements = useElements();

  const [loading, setLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const subtotal = cart.reduce(
    (sum, item) =>
      sum +
      (item.sale_price ?? item.sale ?? 0) *
        (item.quantity ?? 1),
    0
  );

  const totalQuantity = cart.reduce(
    (sum, item) => sum + (item.quantity ?? 1),
    0
  );

  const adjustments = totalAmount - subtotal;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (
      !stripe ||
      !elements ||
      !clientSecret ||
      !isReady ||
      loading
    ) {
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const returnUrl = new URL(
        "/payment-success",
        window.location.origin
      );

      returnUrl.searchParams.set(
        "sessionId",
        sessionId
      );

      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: returnUrl.toString(),
        },
      });

      if (result.error) {
        setErrorMessage(
          result.error.message ||
            "Unable to complete your payment."
        );
      }
    } catch {
      setErrorMessage(
        "An unexpected payment error occurred. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      <div className="flex items-center gap-3 border-b border-border pb-5">
        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <ShoppingBag size={20} />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-primary-text">
            Order Summary
          </h2>

          <p className="mt-1 text-xs text-secondary-text">
            {totalQuantity} items in your order
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-surface p-4 sm:p-5">
        <div className="max-h-80 space-y-4 overflow-y-auto pr-1">
          {cart.map((item, index) => {
            const quantity = item.quantity ?? 1;

            const price =
              item.sale_price ?? item.sale ?? 0;

            const imageUrl = item.images?.[0]?.url;

            return (
              <article
                key={`${item.id}-${index}`}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-background">
                    {imageUrl ? (
                      <Image
                        src={imageUrl}
                        alt={item.title}
                        fill
                        sizes="64px"
                        className="object-contain p-2"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-text">
                        <Package size={23} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <h3 className="line-clamp-2 text-sm font-semibold text-primary-text">
                      {item.title}
                    </h3>

                    <p className="text-xs text-secondary-text">
                      Quantity: {quantity}
                    </p>

                    <div className="flex flex-wrap gap-2 text-xs text-muted-text">
                      {item.selectedColor && (
                        <span>
                          Color: {item.selectedColor}
                        </span>
                      )}

                      {item.selectedSize && (
                        <span>
                          Size: {item.selectedSize}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span className="shrink-0 text-sm font-semibold text-primary-text">
                  ${(price * quantity).toFixed(2)}
                </span>
              </article>
            );
          })}
        </div>

        <div className="mt-5 space-y-3 border-t border-border pt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-text">
              Subtotal
            </span>

            <span className="font-medium text-primary-text">
              ${subtotal.toFixed(2)}
            </span>
          </div>

          {coupon && (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 text-secondary-text">
                <Tag
                  size={15}
                  className="text-primary"
                />
                Coupon
              </span>

              <span className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                {coupon}
              </span>
            </div>
          )}

          {Math.abs(adjustments) >= 0.01 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-secondary-text">
                Order Adjustments
              </span>

              <span className="font-medium text-primary-text">
                {adjustments < 0 ? "-" : "+"}$
                {Math.abs(adjustments).toFixed(2)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-border pt-4">
            <span className="font-semibold text-primary-text">
              Total Amount
            </span>

            <span className="text-2xl font-bold text-primary">
              ${totalAmount.toFixed(2)}
            </span>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Lock size={19} className="text-primary" />

          <h2 className="font-semibold text-primary-text">
            Payment Information
          </h2>
        </div>

        <div className="rounded-xl border border-border bg-background p-4 sm:p-5">
          {!isReady && (
            <div className="flex items-center justify-center gap-2 py-5 text-sm text-secondary-text">
              <Loader2
                size={18}
                className="animate-spin text-primary"
              />
              Loading payment methods...
            </div>
          )}

          <PaymentElement
            onReady={() => setIsReady(true)}
            onLoadError={() => {
              setErrorMessage(
                "Unable to load payment methods."
              );
            }}
            options={{
              layout: "tabs",
            }}
          />
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
        >
          <AlertCircle
            size={19}
            className="shrink-0"
          />

          <span>{errorMessage}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={
          !stripe ||
          !elements ||
          !isReady ||
          loading
        }
        className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2
              size={20}
              className="animate-spin"
            />
            Processing Payment...
          </>
        ) : (
          <>
            <Lock size={17} />
            Pay ${totalAmount.toFixed(2)}
          </>
        )}
      </button>

      <p className="flex items-center justify-center gap-2 text-center text-xs leading-5 text-muted-text">
        <ShieldCheck
          size={16}
          className="shrink-0 text-primary"
        />
        Your payment is securely processed by Stripe.
      </p>
    </form>
  );
};

export default CheckoutForm;
