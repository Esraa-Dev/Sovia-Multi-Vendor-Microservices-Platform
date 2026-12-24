"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

import {
  Bell,
  Calendar,
  CalendarPlus,
  CreditCard,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Mail,
  Package,
  PlusSquare,
  TicketPercent,
  X,
} from "lucide-react";

import { useSeller } from "@/hooks/useSeller";

const groups = [
  {
    title: "Main Menu",
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        Icon: LayoutDashboard,
      },
      {
        title: "Orders",
        href: "/orders",
        Icon: ListOrdered,
      },
      {
        title: "Payments",
        href: "/payments",
        Icon: CreditCard,
      },
    ],
  },
  {
    title: "Products",
    items: [
      {
        title: "Create Product",
        href: "/create-product",
        Icon: PlusSquare,
      },
      {
        title: "All Products",
        href: "/all-products",
        Icon: Package,
      },
    ],
  },
  {
    title: "Events",
    items: [
      {
        title: "Create Event",
        href: "/create-event",
        Icon: CalendarPlus,
      },
      {
        title: "All Events",
        href: "/all-events",
        Icon: Calendar,
      },
    ],
  },
  {
    title: "Controllers",
    items: [
      {
        title: "Chat",
        href: "/chat",
        Icon: Mail,
      },
      {
        title: "Notifications",
        href: "/notifications",
        Icon: Bell,
      },
    ],
  },
  {
    title: "Extras",
    items: [
      {
        title: "Discount Codes",
        href: "/discount-codes",
        Icon: TicketPercent,
      },
    ],
  },
];

export const Sidebar = {
  Header: ({ children }: { children: React.ReactNode }) => (
    <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
      {children}
    </div>
  ),

  Body: ({ children }: { children: React.ReactNode }) => (
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-3">
      {children}
    </div>
  ),

  Menu: ({
    title,
    children,
  }: {
    title?: string;
    children: React.ReactNode;
  }) => (
    <div className="space-y-1">
      {title && (
        <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-text">
          {title}
        </p>
      )}

      {children}
    </div>
  ),
};

export function SidebarItem({
  title,
  icon,
  isActive,
  href,
  onClick,
}: {
  title: string;
  icon: React.ReactNode;
  isActive: boolean;
  href: string;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
        isActive
          ? "bg-primary/10 text-primary"
          : "text-primary-text hover:bg-surface"
      }`}
    >
      <span className="flex size-5 shrink-0 items-center justify-center">
        {icon}
      </span>

      <span className="truncate">{title}</span>
    </Link>
  );
}

export default function SidebarBarWrapper({
  onClose,
}: {
  onClose?: () => void;
}) {
  const path = usePathname();
  const { seller: account } = useSeller();

  const logo = "/logo.png";

  const active = (href: string) => {
    if (href === "/dashboard") {
      return path === "/dashboard";
    }

    return (
      path === href ||
      path.startsWith(href + "/") ||
      (href === "/orders" && path.startsWith("/order/"))
    );
  };

  return (
    <div className="flex h-full w-full flex-col border-r border-border bg-background">
      <Sidebar.Header>
        <Link href="/dashboard" onClick={onClose}>
          <Image
            src={logo}
            alt="Esraa Shop"
            width={120}
            height={50}
            className="object-contain"
            priority
          />
        </Link>

        <button
          aria-label="Close menu"
          onClick={onClose}
          className="rounded-lg p-2 text-muted-text hover:bg-surface lg:hidden"
        >
          <X size={20} />
        </button>
      </Sidebar.Header>

      <Sidebar.Body>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
            {account?.name?.charAt(0)?.toUpperCase() || "S"}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-primary-text">
              {account?.name || "Seller Account"}
            </p>

            <p className="truncate text-xs text-secondary-text">
              Store Manager
            </p>
          </div>
        </div>

        {groups.map((group) => (
          <Sidebar.Menu key={group.title} title={group.title}>
            {group.items.map(({ title, href, Icon }) => (
              <SidebarItem
                key={href}
                title={title}
                href={href}
                isActive={active(href)}
                onClick={onClose}
                icon={<Icon size={19} />}
              />
            ))}
          </Sidebar.Menu>
        ))}
      </Sidebar.Body>

      <div className="border-t border-border p-3">
        <SidebarItem
          title="Logout"
          href="/login"
          isActive={false}
          onClick={onClose}
          icon={<LogOut size={19} className="text-red-500" />}
        />
      </div>
    </div>
  );
}