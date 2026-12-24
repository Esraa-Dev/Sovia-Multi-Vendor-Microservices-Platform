"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import { isAxiosError } from "axios";

import {
  Loader2,
  ShieldCheck,
  Lock,
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  CreditCard,
} from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";
import CheckoutForm from "@/shared/components/checkout/checkout-form";
import { useUser } from "@/hooks/useUser";

const publishableKey =
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

const stripePromise = publishableKey
  ? loadStripe(publishableKey)
  : null;

const CheckoutContent = () => {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId");

  const { user, isLoading: isUserLoading } = useUser();

  const sessionQuery = useQuery({
    queryKey: ["payment-session", sessionId, user?.id],

    enabled: Boolean(sessionId && user?.id),

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/order/verify-payment-session",
        {
          params: {
            sessionId,
          },
        }
      );

      const session = response.data?.data;

      if (
        !session ||
        !Array.isArray(session.cart) ||
        !session.cart.length ||
        !Number.isFinite(Number(session.totalAmount)) ||
        Number(session.totalAmount) <= 0
      ) {
        throw new Error("Invalid payment session.");
      }

      return session;
    },

    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const sessionData = sessionQuery.data;

  const sellerData = sessionData?.sellerData ?? [];

  const isSupportedSession =
    sellerData.length === 1 &&
    Boolean(sellerData[0]?.stripeId);

  const paymentQuery = useQuery({
    queryKey: ["payment-intent", sessionId, user?.id],

    enabled: Boolean(
      sessionData &&
      sessionId &&
      user?.id &&
      isSupportedSession &&
      stripePromise
    ),

    queryFn: async () => {
      const response = await axiosInstance.post(
        "/order/create-payment-intent",
        {
          sessionId,
        }
      );

      if (!response.data?.clientSecret) {
        throw new Error("Payment initialization failed.");
      }

      return response.data.clientSecret as string;
    },

    retry: false,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const isLoading =
    isUserLoading ||
    (Boolean(user?.id && sessionId) &&
      sessionQuery.isLoading) ||
    paymentQuery.isFetching;

  const errorMessage = !sessionId
    ? "Your checkout session is missing."
    : !stripePromise
      ? "Online payment is currently unavailable."
      : !user?.id && !isUserLoading
        ? "Please sign in to complete your purchase."
        : sessionQuery.isError
          ? "Your payment session is invalid or has expired."
          : sessionData && !isSupportedSession
            ? "This store is not connected to Stripe, or the checkout session contains multiple stores."
            : paymentQuery.isError
              ? (isAxiosError(paymentQuery.error) && typeof paymentQuery.error.response?.data?.message === "string"
                ? paymentQuery.error.response.data.message
                : "Unable to initialize your payment.")
              : null;

  return (
    <div className="page-container min-h-[70vh] space-y-8 py-8 sm:py-12">
      <nav className="flex flex-wrap items-center gap-2 text-sm">
        <Link
          href="/"
          className="text-secondary-text hover:text-primary"
        >
          Home
        </Link>

        <ChevronRight size={15} />

        <Link
          href="/cart"
          className="text-secondary-text hover:text-primary"
        >
          Cart
        </Link>

        <ChevronRight size={15} />

        <span className="font-medium text-primary-text">
          Checkout
        </span>
      </nav>

      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ShieldCheck size={32} strokeWidth={1.7} />
          </div>

          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
            Secure Checkout
          </h1>

          <p className="mt-2 text-sm text-secondary-text">
            Review your order and complete your payment.
          </p>
        </div>

        <div className="mb-6 flex items-center justify-center gap-3 sm:gap-6">
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs text-white">
              1
            </span>
            Cart
          </div>

          <div className="h-px w-6 bg-primary sm:w-14" />

          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs text-white">
              2
            </span>
            Payment
          </div>

          <div className="h-px w-6 bg-border sm:w-14" />

          <div className="flex items-center gap-2 text-sm text-secondary-text">
            <span className="flex size-7 items-center justify-center rounded-full border border-border bg-surface text-xs">
              3
            </span>
            Complete
          </div>
        </div>

        <section className="rounded-2xl border border-border bg-background p-5 shadow-sm sm:p-8">
          {isLoading ? (
            <div className="flex min-h-72 flex-col items-center justify-center text-center">
              <Loader2
                size={38}
                className="animate-spin text-primary"
              />

              <h2 className="mt-5 font-semibold text-primary-text">
                Preparing your checkout
              </h2>

              <p className="mt-2 text-sm text-secondary-text">
                Please wait while we initialize your secure payment.
              </p>
            </div>
          ) : errorMessage ? (
            <div className="flex min-h-72 flex-col items-center justify-center text-center">
              <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                <AlertCircle size={32} />
              </div>

              <h2 className="mt-5 text-lg font-semibold text-primary-text">
                Checkout Unavailable
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-6 text-secondary-text">
                {errorMessage}
              </p>

              <Link
                href={user?.id ? "/cart" : "/login"}
                className="mt-6 flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white"
              >
                <ArrowLeft size={17} />
                {user?.id ? "Return to Cart" : "Sign In"}
              </Link>
            </div>
          ) : paymentQuery.data && sessionData && sessionId ? (
            <Elements
              key={sessionId}
              stripe={stripePromise}
              options={{
                clientSecret: paymentQuery.data,
                appearance: {
                  theme: "stripe",
                  variables: {
                    colorPrimary: "#e37937",
                    colorBackground: "#ffffff",
                    colorText: "#1d1d1d",
                    colorDanger: "#dc2626",
                    borderRadius: "8px",
                    spacingUnit: "4px",
                    fontFamily: "Roboto, sans-serif",
                  },
                },
              }}
            >
              <CheckoutForm
                clientSecret={paymentQuery.data}
                cart={sessionData.cart}
                coupon={sessionData.coupon}
                sessionId={sessionId}
                totalAmount={Number(sessionData.totalAmount)}
              />
            </Elements>
          ) : (
            <div className="py-12 text-center text-sm text-secondary-text">
              Payment information is unavailable.
            </div>
          )}
        </section>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-surface p-4">
            <Lock size={20} className="text-primary" />

            <div>
              <p className="text-xs font-semibold text-primary-text">
                Secure Payment
              </p>

              <p className="mt-1 text-xs text-secondary-text">
                Encrypted payment information
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-surface p-4">
            <CreditCard
              size={20}
              className="text-primary"
            />

            <div>
              <p className="text-xs font-semibold text-primary-text">
                Powered by Stripe
              </p>

              <p className="mt-1 text-xs text-secondary-text">
                Secure online transactions
              </p>
            </div>
          </div>
        </div>

        <Link
          href="/cart"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft size={16} />
          Return to Shopping Cart
        </Link>
      </div>
    </div>
  );
};

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2
            size={32}
            className="animate-spin text-primary"
          />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
