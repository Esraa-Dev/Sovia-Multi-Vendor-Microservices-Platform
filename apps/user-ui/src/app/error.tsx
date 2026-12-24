"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw, Home } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="page-container flex min-h-[65vh] items-center justify-center py-12">
      <div className="w-full max-w-lg rounded-xl border border-border bg-background p-8 text-center sm:p-10">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-red-50 text-red-500">
          <AlertCircle size={30} />
        </div>

        <h1 className="mt-5 text-2xl font-semibold text-primary-text">
          Something Went Wrong
        </h1>

        <p className="mt-3 text-sm leading-6 text-secondary-text">
          We encountered an unexpected error.
          Please try again in a moment.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-white"
          >
            <RefreshCw size={17} />
            Try Again
          </button>

          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border px-5 text-sm font-medium text-primary-text hover:bg-surface"
          >
            <Home size={17} />
            Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}