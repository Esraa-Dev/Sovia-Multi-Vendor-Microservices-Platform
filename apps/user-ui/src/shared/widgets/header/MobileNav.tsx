"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  X,
  Home,
  ShoppingBag,
  Store,
  Tag,
  ArrowUpRight,
} from "lucide-react";

type MobileNavProps = {
  open: boolean;
  onClose: () => void;
};

const links = [
  { name: "Home", href: "/", icon: Home },
  { name: "Products", href: "/products", icon: ShoppingBag },
  { name: "Shops", href: "/shops", icon: Store },
  { name: "Offers", href: "/offers", icon: Tag },
];

export default function MobileNav({
  open,
  onClose,
}: MobileNavProps) {
  const pathname = usePathname();

  const sellerUrl =
    process.env.NEXT_PUBLIC_BECOME_A_SELLER_URL;

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] lg:hidden">
      <button
        type="button"
        aria-label="Close navigation"
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
      />

      <aside
        role="dialog"
        aria-label="Navigation menu"
        aria-modal="true"
        className="relative flex h-dvh w-72 max-w-[85%] flex-col bg-background shadow-xl"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
          <h2 className="text-lg font-semibold text-primary-text">
            Menu
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex size-9 items-center justify-center rounded-lg text-secondary-text hover:bg-surface"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {links.map((link) => {
            const Icon = link.icon;

            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href ||
                  pathname.startsWith(`${link.href}/`);

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-primary-text hover:bg-surface"
                }`}
              >
                <Icon size={19} strokeWidth={1.7} />
                {link.name}
              </Link>
            );
          })}
        </nav>

        {sellerUrl && (
          <div className="border-t border-border p-4">
            <Link
              href={sellerUrl}
              onClick={onClose}
              className="flex h-11 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-white"
            >
              Become a Seller
              <ArrowUpRight size={17} />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}