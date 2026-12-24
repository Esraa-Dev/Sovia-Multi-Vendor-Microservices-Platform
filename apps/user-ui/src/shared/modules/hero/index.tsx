import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

const Hero = () => {
  return (
    <div className="relative isolate grid overflow-hidden rounded-2xl border border-primary/10 bg-[#faf7f3] lg:min-h-[480px] lg:grid-cols-2 xl:min-h-[520px]">
      <div className="relative z-10 flex flex-col items-start justify-center px-6 py-12 sm:px-10 lg:px-12 lg:py-16 xl:px-14">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-primary" />

          <span className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
            Discover Something New
          </span>
        </div>

        <h1 className="mt-6 text-[clamp(2.5rem,4vw,4rem)] font-semibold leading-[1.15] tracking-[-0.045em] text-primary-text">
          Everyday finds.

          <span className="block text-primary">
            Extraordinary
          </span>

          <span className="block text-primary">
            style.
          </span>
        </h1>

        <p className="mt-5 max-w-[400px] text-base leading-7 text-muted-text">
          Discover unique products, explore independent stores,
          and find something special for every part of your life.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link
            href="/products"
            className="group inline-flex min-h-12 items-center justify-center gap-4 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition-all duration-300 hover:bg-primary-hover"
          >
            Shop Collection

            <ArrowRight
              size={18}
              strokeWidth={1.8}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>

          <Link
            href="/shops"
            className="group inline-flex items-center gap-2 text-sm font-medium text-primary-text transition-colors hover:text-primary"
          >
            Explore Stores

            <ArrowUpRight
              size={16}
              className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>

      <div className="relative flex min-h-[300px] min-w-0 items-center justify-center px-6 pb-8 sm:min-h-[380px] lg:min-h-full lg:p-6">
        <div className="relative isolate aspect-[4/3] w-full max-w-[600px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[5%] left-1/2 h-[10%] w-[80%] -translate-x-1/2 rounded-full bg-black/15 blur-2xl"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[7%] left-1/2 h-[3%] w-[55%] -translate-x-1/2 rounded-full bg-black/20 blur-lg"
          />

          <Image
            src="/hero.webp"
            alt="Featured product collection at Esraa Shop"
            fill
            priority
            sizes="(max-width: 1023px) 90vw, 50vw"
            className="z-10 object-contain object-center"
          />
        </div>
      </div>
    </div>
  );
};

export default Hero;