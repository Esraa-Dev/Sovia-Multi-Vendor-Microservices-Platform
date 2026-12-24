
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionTitleProps {
  title: string;
  subtitle?: string;
  href?: string;
  linkText?: string;
}

const SectionTitle = ({
  title,
  subtitle,
  href,
  linkText = "View All",
}: SectionTitleProps) => {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        <h2 className="text-2xl font-semibold tracking-tight text-primary-text md:text-3xl">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary-text md:text-base">
            {subtitle}
          </p>
        )}

        <div className="mt-3 h-1 w-14 rounded-full bg-primary" />
      </div>

      {href && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-primary-text transition hover:border-primary hover:text-primary"
        >
          {linkText}

          <ArrowRight
            size={16}
            className="transition-transform group-hover:translate-x-1"
          />
        </Link>
      )}
    </div>
  );
};

export default SectionTitle;
