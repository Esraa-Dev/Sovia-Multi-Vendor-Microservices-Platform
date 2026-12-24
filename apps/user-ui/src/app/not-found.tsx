import Link from "next/link";
import { Search, ArrowLeft, ShoppingBag } from "lucide-react";

export default function NotFound() {
  return (
    <section className="page-container flex min-h-[65vh] items-center justify-center py-12">
      <div className="w-full max-w-lg rounded-xl border border-border bg-background p-8 text-center sm:p-10">
        <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Search size={36} strokeWidth={1.5} />
        </div>

        <p className="mt-6 text-6xl font-semibold text-primary">
          404
        </p>

        <h1 className="mt-4 text-2xl font-semibold text-primary-text">
          Page Not Found
        </h1>

        <p className="mt-3 text-sm leading-6 text-secondary-text">
          The page you are looking for is unavailable
          or may have been moved.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-white"
          >
            <ArrowLeft size={17} />
            Back to Home
          </Link>

          <Link
            href="/products"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border px-5 text-sm font-medium text-primary-text hover:bg-surface"
          >
            <ShoppingBag size={17} />
            Browse Products
          </Link>
        </div>
      </div>
    </section>
  );
}