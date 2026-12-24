
"use client";

import { useId } from "react";

interface RatingProps {
  rating?: number | null;
  size?: number;
  showValue?: boolean;
  reviewCount?: number;
}

const Rating = ({
  rating = 0,
  size = 16,
  showValue = true,
  reviewCount,
}: RatingProps) => {
  const uniqueId = useId();

  const safeRating = Math.min(
    5,
    Math.max(0, Number(rating) || 0)
  );

  return (
    <div
      className="inline-flex flex-wrap items-center gap-2"
      aria-label={`${safeRating.toFixed(1)} out of 5 stars`}
    >
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map(
          (_, index) => {
            const percentage =
              Math.min(
                1,
                Math.max(0, safeRating - index)
              ) * 100;

            const gradientId =
              `${uniqueId}-star-${index}`;

            return (
              <svg
                key={index}
                width={size}
                height={size}
                viewBox="0 0 24 24"
                className="shrink-0 text-primary"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id={gradientId}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop
                      offset={`${percentage}%`}
                      stopColor="currentColor"
                    />

                    <stop
                      offset={`${percentage}%`}
                      stopColor="var(--color-border)"
                    />
                  </linearGradient>
                </defs>

                <path
                  d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55-4.76-4.64 6.58-.96L12 2.5z"
                  fill={`url(#${gradientId})`}
                  stroke={
                    percentage > 0
                      ? "currentColor"
                      : "var(--color-border)"
                  }
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
              </svg>
            );
          }
        )}
      </div>

      {showValue && (
        <span className="text-xs font-semibold text-primary-text sm:text-sm">
          {safeRating.toFixed(1)}
        </span>
      )}

      {reviewCount !== undefined && (
        <span className="text-xs text-secondary-text">
          ({reviewCount.toLocaleString()})
        </span>
      )}
    </div>
  );
};

export default Rating;
