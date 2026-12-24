"use client";

import { navItems } from "@/configs/constants";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="hidden h-full items-center gap-8 lg:flex">
      {navItems.map((link) => {
        const active =
          link.href === "/"
            ? pathname === "/"
            : pathname === link.href ||
              pathname.startsWith(`${link.href}/`);

        return (
          <li
            key={link.href}
            className="flex h-full items-center"
          >
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex h-full items-center px-1 text-sm font-medium transition hover:text-white ${
                active ? "text-white" : "text-white/85"
              }`}
            >
              {link.name}

              {active && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-t-full bg-white" />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}