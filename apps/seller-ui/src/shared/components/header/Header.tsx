
"use client";

import React, { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Search,
  User,
  Menu,
  CheckCheck,
  ExternalLink,
  RefreshCw,
  X,
} from "lucide-react";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import axiosInstance from "@/utils/axiosInstance";

interface SellerInfo {
  id?: string;
  name?: string;
  email?: string;
  shop?: {
    name?: string;
  } | null;
}

interface SellerNotification {
  id: string;
  title?: string;
  message?: string;
  receiverId: string;
  isRead: boolean;
  redirect_link?: string | null;
  createdAt: string;
}

const fetchSellerNotifications = async (): Promise<SellerNotification[]> => {
  const res = await axiosInstance.get("/admin/get-seller-notifications");

  return Array.isArray(res.data?.notifications)
    ? res.data.notifications
    : [];
};

const getPageTitle = (pathname: string) => {
  switch (pathname) {
    case "/orders":
      return "Orders Overview";
    case "/payments":
      return "Payments & Payouts";
    case "/create-product":
      return "Add New Product";
    case "/all-products":
      return "Products Inventory";
    case "/create-event":
      return "Create Event";
    case "/all-events":
      return "Events Management";
    case "/chat":
    case "/inbox":
      return "Messages & Inbox";
    case "/settings":
      return "Store Settings";
    case "/notifications":
      return "Notifications";
    case "/discount-codes":
      return "Discount Codes";
    default:
      return "Dashboard";
  }
};

const formatNotificationDate = (dateString: string) => {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function Header({
  onMenuClick,
  seller,
}: {
  onMenuClick?: () => void;
  seller?: SellerInfo | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const pageTitle = getPageTitle(pathname);

  const displayName =
    seller?.name || seller?.shop?.name || "Seller Account";

  const displaySubtitle = seller?.email || "Store Manager";

  const initial = seller?.name?.trim()?.charAt(0)?.toUpperCase();

  // Fetch notifications
  const {
    data: notifications = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["seller-notifications"],
    queryFn: fetchSellerNotifications,
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });

  // Unread notifications count
  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications]
  );

  // Mark notification as read
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const res = await axiosInstance.patch(
        `/admin/mark-notification-as-read/${encodeURIComponent(
          notificationId
        )}`
      );

      return res.data;
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["seller-notifications"],
      });
    },
  });

  // Handle notification click
  const handleNotificationClick = async (
    notification: SellerNotification
  ) => {
    try {
      if (!notification.isRead) {
        await markAsReadMutation.mutateAsync(notification.id);
      }

      setIsNotificationsOpen(false);

      if (notification.redirect_link) {
        const link = notification.redirect_link;

        if (link.startsWith("http://") || link.startsWith("https://")) {
          window.location.assign(link);
        } else {
          router.push(link);
        }
      }
    } catch (error) {
      console.error("Failed to open notification:", error);
    }
  };

  // Mark as read without navigating
  const handleMarkAsRead = async (
    e: React.MouseEvent,
    notificationId: string
  ) => {
    e.stopPropagation();

    try {
      await markAsReadMutation.mutateAsync(notificationId);
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-background/90 backdrop-blur-xl border-b border-border/60 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between transition-all">

      {/* Left Section */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 text-secondary-text hover:text-primary-text hover:bg-surface rounded-lg transition-colors"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <h1 className="text-base sm:text-lg font-semibold text-primary-text">
          {pageTitle}
        </h1>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 sm:gap-3">

        {/* Search */}
        <div className="relative hidden md:flex items-center w-56 lg:w-64">
          <Search
            className="pointer-events-none absolute left-3 inset-y-0 my-auto text-muted-text"
            size={16}
          />

          <input
            type="text"
            placeholder="Search..."
            className="h-9 w-full pl-9 pr-4 text-sm leading-none bg-surface/80 border border-border rounded-lg focus:outline-none focus:border-primary focus:bg-background focus:ring-1 focus:ring-primary/20 transition-all placeholder:text-muted-text text-primary-text"
          />
        </div>

        {/* Notifications */}
        <div className="relative">

          <button
            type="button"
            onClick={() =>
              setIsNotificationsOpen((previous) => !previous)
            }
            className={`relative p-2 rounded-lg transition-colors ${
              isNotificationsOpen
                ? "bg-primary/10 text-primary"
                : "text-secondary-text hover:text-primary hover:bg-surface"
            }`}
            aria-label="Notifications"
            aria-expanded={isNotificationsOpen}
            aria-haspopup="true"
          >
            <Bell size={19} />

            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 flex items-center justify-center rounded-full bg-primary text-white text-[9px] font-bold ring-2 ring-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {isNotificationsOpen && (
            <>
              {/* Mobile backdrop */}
              <div
                className="fixed inset-0 z-40 bg-black/10 sm:hidden"
                onClick={() => setIsNotificationsOpen(false)}
              />

              <div className="fixed right-3 top-16 sm:absolute sm:right-0 sm:top-full sm:mt-3 z-50 w-[min(360px,calc(100vw-24px))] sm:w-[390px] rounded-xl border border-border bg-background shadow-xl shadow-black/10 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">

                {/* Dropdown Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                  <div>
                    <h3 className="text-sm font-bold text-primary-text">
                      Notifications
                    </h3>

                    <p className="text-xs text-secondary-text mt-0.5">
                      {unreadCount > 0
                        ? `${unreadCount} unread notifications`
                        : "You're all caught up"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void refetch()}
                      disabled={isFetching}
                      aria-label="Refresh notifications"
                      className="p-2 rounded-lg text-muted-text hover:text-primary hover:bg-surface transition-colors disabled:opacity-50"
                    >
                      <RefreshCw
                        size={15}
                        className={isFetching ? "animate-spin" : ""}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsNotificationsOpen(false)}
                      aria-label="Close notifications"
                      className="p-2 rounded-lg text-muted-text hover:text-primary hover:bg-surface transition-colors"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>

                {/* Notifications List */}
                <div className="max-h-[390px] overflow-y-auto">

                  {isLoading && (
                    <div className="flex flex-col items-center justify-center py-12 gap-3">
                      <div className="h-7 w-7 animate-spin rounded-full border-2 border-border border-t-primary" />

                      <p className="text-xs text-secondary-text">
                        Loading notifications...
                      </p>
                    </div>
                  )}

                  {isError && !isLoading && (
                    <div className="flex flex-col items-center justify-center py-10 px-5 text-center gap-3">
                      <Bell size={24} className="text-muted-text" />

                      <p className="text-sm text-secondary-text">
                        Failed to load notifications.
                      </p>

                      <button
                        type="button"
                        onClick={() => void refetch()}
                        className="text-xs font-semibold text-primary hover:text-primary-hover"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  {!isLoading && !isError && notifications.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 px-5 text-center">
                      <div className="w-12 h-12 rounded-full bg-surface border border-border flex items-center justify-center mb-3">
                        <Bell size={21} className="text-muted-text" />
                      </div>

                      <p className="text-sm font-semibold text-primary-text">
                        No notifications yet
                      </p>

                      <p className="text-xs text-secondary-text mt-1">
                        New updates will appear here.
                      </p>
                    </div>
                  )}

                  {!isLoading &&
                    !isError &&
                    notifications.slice(0, 10).map((notification) => (
                      <div
                        key={notification.id}
                        className={`group relative flex gap-3 px-4 py-3 border-b border-border last:border-b-0 transition-colors hover:bg-surface ${
                          !notification.isRead
                            ? "bg-primary/[0.035]"
                            : "bg-background"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            void handleNotificationClick(notification)
                          }
                          className="flex flex-1 min-w-0 items-start gap-3 text-left"
                        >
                          <div
                            className={`mt-0.5 w-9 h-9 shrink-0 rounded-full flex items-center justify-center ${
                              notification.isRead
                                ? "bg-surface text-muted-text"
                                : "bg-primary/10 text-primary"
                            }`}
                          >
                            <Bell size={16} />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-primary-text truncate">
                                {notification.title || "Notification"}
                              </p>

                              {!notification.isRead && (
                                <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                              )}
                            </div>

                            <p className="mt-1 text-xs leading-relaxed text-secondary-text line-clamp-2">
                              {notification.message || "New update"}
                            </p>

                            <p className="mt-1.5 text-[10px] text-muted-text">
                              {formatNotificationDate(
                                notification.createdAt
                              )}
                            </p>
                          </div>
                        </button>

                        {!notification.isRead && (
                          <button
                            type="button"
                            title="Mark as read"
                            aria-label="Mark as read"
                            disabled={markAsReadMutation.isPending}
                            onClick={(e) =>
                              void handleMarkAsRead(e, notification.id)
                            }
                            className="self-center shrink-0 p-2 rounded-lg text-muted-text opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-primary/10 hover:text-primary transition-all disabled:opacity-50"
                          >
                            <CheckCheck size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                </div>

                {/* Dropdown Footer */}
                <div className="border-t border-border p-3 bg-surface">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotificationsOpen(false);
                      router.push("/notifications");
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover transition-colors"
                  >
                    View All Notifications
                    <ExternalLink size={13} />
                  </button>
                </div>

              </div>
            </>
          )}
        </div>

        <div className="h-5 w-px bg-surface hidden sm:block" />

        {/* Seller Profile */}
        <div className="flex items-center gap-2 cursor-pointer group">
          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs group-hover:bg-primary/20 transition-all">
            {initial ? initial : <User size={16} />}
          </div>

          <div className="hidden sm:flex flex-col max-w-[180px]">
            <span className="text-xs font-semibold text-primary-text group-hover:text-primary transition-colors leading-tight truncate">
              {displayName}
            </span>

            <span className="text-[10px] text-muted-text truncate">
              {displaySubtitle}
            </span>
          </div>
        </div>

      </div>
    </header>
  );
}
