"use client";

import {
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import {
  CheckCircle2,
  Loader2,
  AlertCircle,
  ShoppingBag,
  PackageCheck,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
  Clock,
} from "lucide-react";

import confetti from "canvas-confetti";
import axiosInstance from "@/utils/axiosInstance";
import { useStore } from "@/store";

type PaymentStatus =
  | "loading"
  | "success"
  | "pending"
  | "error";

const PaymentSuccessContent = () => {
  const searchParams = useSearchParams();

  const sessionId =
    searchParams.get("sessionId");

  const paymentIntentId =
    searchParams.get("payment_intent");

  const redirectStatus =
    searchParams.get("redirect_status");

  const requestStarted = useRef(false);
  const deleteFromCart = useStore((state) => state.deleteFromCart);

  const [status, setStatus] =
    useState<PaymentStatus>("loading");

  const [errorMessage, setErrorMessage] =
    useState("");

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (requestStarted.current) {
      return;
    }

    requestStarted.current = true;

    const confirmOrder = async () => {
      if (!sessionId || !paymentIntentId) {
        setStatus("error");

        setErrorMessage(
          "Payment confirmation information is missing."
        );

        return;
      }

      if (redirectStatus === "failed") {
        setStatus("error");

        setErrorMessage(
          "Your payment was not completed."
        );

        return;
      }

      setStatus("loading");
      setErrorMessage("");

      try {
        const response = await axiosInstance.post(
          "/order/confirm-order",
          {
            sessionId,
            paymentIntentId,
          }
        );

        if (
          response.data?.status === "processing" ||
          response.data?.status === "pending"
        ) {
          setStatus("pending");
          return;
        }

        if (response.data?.success !== true) {
          throw new Error(
            "Order confirmation is unavailable."
          );
        }

        setStatus("success");

        try {
          const marker = `checkout-cart-cleared:${paymentIntentId}`;
          const purchasedIds: unknown = response.data?.purchasedProductIds;

          if (Array.isArray(purchasedIds) && !sessionStorage.getItem(marker)) {
            for (const productId of purchasedIds) {
              if (typeof productId === "string") deleteFromCart(productId);
            }
            sessionStorage.setItem(marker, "1");
          }
        } catch {
          console.warn("Order confirmed, but the local cart could not be updated.");
        }

        if (
          !window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches
        ) {
          confetti({
            particleCount: 100,
            spread: 75,
            origin: {
              y: 0.65,
            },
            colors: [
              "#e37937",
              "#ffffff",
              "#1d1d1d",
            ],
          });
        }
      } catch {
        setStatus("error");

        setErrorMessage(
          "We could not confirm your order. If you have already paid, do not submit another payment."
        );
      }
    };

    void confirmOrder();
  }, [
    sessionId,
    paymentIntentId,
    redirectStatus,
    attempt,
    deleteFromCart,
  ]);

  return (
    <div className="page-container flex min-h-[75vh] items-center justify-center py-12">
      <section className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
        {status === "loading" && (
          <div className="flex flex-col items-center px-6 py-14 text-center sm:px-10">
            <div className="flex size-24 items-center justify-center rounded-full bg-primary/10">
              <Loader2
                size={44}
                className="animate-spin text-primary"
              />
            </div>

            <h1 className="mt-7 text-2xl font-semibold text-primary-text">
              Confirming Your Order
            </h1>

            <p className="mt-3 max-w-sm text-sm leading-7 text-secondary-text">
              Please wait while we verify your payment
              and confirm your order.
            </p>

            <div className="mt-6 flex items-center gap-2 rounded-lg bg-surface px-4 py-3 text-xs text-muted-text">
              <ShieldCheck
                size={17}
                className="text-primary"
              />

              Secure payment verification
            </div>
          </div>
        )}

        {status === "success" && (
          <>
            <div className="flex flex-col items-center bg-primary/5 px-6 py-10 text-center sm:px-10">
              <div className="flex size-24 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
                <CheckCircle2
                  size={52}
                  strokeWidth={1.6}
                  className="text-primary"
                />
              </div>

              <span className="mt-5 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary">
                Payment Successful
              </span>

              <h1 className="mt-4 text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
                Thank You for Your Order!
              </h1>

              <p className="mt-3 max-w-sm text-sm leading-7 text-secondary-text">
                Your payment has been confirmed and your
                order has been successfully placed.
              </p>
            </div>

            <div className="space-y-5 p-6 sm:p-8">
              <div className="flex items-start gap-4 rounded-xl border border-border bg-surface p-4">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <PackageCheck size={23} />
                </div>

                <div>
                  <h2 className="text-sm font-semibold text-primary-text">
                    Order Confirmed
                  </h2>

                  <p className="mt-1 text-sm leading-6 text-secondary-text">
                    You can view your order details and
                    track its progress from your account.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Link
                  href="/profile?active=my+orders"
                  className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:brightness-95"
                >
                  <PackageCheck size={18} />
                  View My Orders
                </Link>

                <Link
                  href="/products"
                  className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-3 text-sm font-semibold text-primary-text transition hover:border-primary hover:text-primary"
                >
                  <ShoppingBag size={18} />
                  Continue Shopping
                </Link>
              </div>

              <p className="flex items-center justify-center gap-2 text-xs text-muted-text">
                <ShieldCheck
                  size={16}
                  className="text-primary"
                />

                Payment verified successfully
              </p>
            </div>
          </>
        )}

        {status === "pending" && (
          <div className="flex flex-col items-center px-6 py-12 text-center sm:px-10">
            <div className="flex size-24 items-center justify-center rounded-full bg-primary/10">
              <Clock
                size={46}
                strokeWidth={1.5}
                className="text-primary"
              />
            </div>

            <h1 className="mt-6 text-2xl font-semibold text-primary-text">
              Payment Processing
            </h1>

            <p className="mt-3 text-sm leading-7 text-secondary-text">
              Your payment is still being processed.
              Please do not make another payment while
              waiting for confirmation.
            </p>

            <button
              type="button"
              onClick={() => {
                requestStarted.current = false;
                setAttempt((previous) => previous + 1);
              }}
              className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-semibold text-primary-text"
            >
              <RefreshCw size={17} />
              Check Payment Status
            </button>

            <Link
              href="/profile?active=my+orders"
              className="mt-7 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white"
            >
              View My Orders
              <ArrowRight size={17} />
            </Link>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center px-6 py-12 text-center sm:px-10">
            <div className="flex size-24 items-center justify-center rounded-full bg-red-50">
              <AlertCircle
                size={46}
                strokeWidth={1.5}
                className="text-red-500"
              />
            </div>

            <h1 className="mt-6 text-2xl font-semibold text-primary-text">
              Payment Confirmation Unavailable
            </h1>

            <p className="mt-3 text-sm leading-7 text-secondary-text">
              {errorMessage}
            </p>

            <div className="mt-7 grid w-full gap-3">
              {sessionId &&
                paymentIntentId &&
                redirectStatus !== "failed" && (
                  <button
                    type="button"
                    onClick={() => {
                      requestStarted.current = false;
                      setAttempt(
                        (previous) => previous + 1
                      );
                    }}
                    className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white"
                  >
                    <RefreshCw size={17} />
                    Retry Confirmation
                  </button>
                )}

              <Link
                href="/profile?active=my+orders"
                className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-semibold text-primary-text hover:border-primary hover:text-primary"
              >
                <PackageCheck size={17} />
                Check My Orders
              </Link>

              {redirectStatus === "failed" && (
                <Link
                  href="/cart"
                  className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-semibold text-primary-text"
                >
                  <ArrowLeft size={17} />
                  Return to Cart
                </Link>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center">
          <Loader2
            size={36}
            className="animate-spin text-primary"
          />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
