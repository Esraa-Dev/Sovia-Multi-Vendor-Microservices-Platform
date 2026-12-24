
"use client";

import React, { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Search,
  User,
  Menu,
  X,
  RefreshCw,
  CheckCheck,
  ExternalLink,
} from "lucide-react";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import axiosInstance from "@/utils/axiosInstance";
import { useAdmin } from "@/hooks/useAdmin";

interface AdminNotification {
  id: string;
  title: string;
  message: string;
  receiverId: string;
  redirect_Link?: string | null;
  isRead: boolean;
  createdAt: string;
}

const getPageTitle = (pathname: string) => {
  switch (pathname.replace(/^\/dashboard(?=\/|$)/, "") || "/dashboard") {
    case "/orders":
      return "Orders Overview";
    case "/payments":
      return "Payments & Payouts";
    case "/create-product":
      return "Add New Product";
    case "/products":
    case "/all-products":
      return "Products Inventory";
    case "/create-event":
      return "Create Event";
    case "/events":
    case "/all-events":
      return "Events Management";
    case "/inbox":
      return "Messages & Inbox";
    case "/settings":
      return "Store Settings";
    case "/notifications":
      return "Notifications";
    case "/discount-codes":
      return "Discount Codes";
    case "/management":
    case "/admins":
      return "Admin Management";
    case "/loggers":
      return "System Logs";
    case "/users":
      return "Users Management";
    case "/sellers":
      return "Sellers Management";
    default:
      return "Dashboard";
  }
};

const fetchAdminNotifications = async (): Promise<AdminNotification[]> => {
  const response = await axiosInstance.get(
    "/admin/get-all-notifications"
  );

  return response.data?.notifications ?? [];
};

const formatDate = (dateString: string) => {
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
}: {
  onMenuClick?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { admin } = useAdmin();

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const pageTitle = getPageTitle(pathname);

  const {
    data: notifications = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: fetchAdminNotifications,
    staleTime: 30000,
    refetchInterval: 30000,
  });

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications]
  );

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      return axiosInstance.patch(
        `/admin/mark-notification-as-read/${encodeURIComponent(id)}`
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-notifications"],
      });
    },
  });

  const handleNotificationClick = async (
    notification: AdminNotification
  ) => {
    try {
      if (!notification.isRead) {
        await markAsReadMutation.mutateAsync(notification.id);
      }

      setIsNotificationsOpen(false);

      if (notification.redirect_Link) {
        const link = notification.redirect_Link;

        if (/^https?:\/\//i.test(link)) {
          window.location.assign(link);
        } else {
          router.push(link);
        }
      }
    } catch (error) {
      console.error("Notification error:", error);
    }
  };

  const handleMarkAsRead = async (
    event: React.MouseEvent,
    id: string
  ) => {
    event.stopPropagation();

    try {
      await markAsReadMutation.mutateAsync(id);
    } catch (error) {
      console.error("Mark as read error:", error);
    }
  };

  return (
    <header
      className={`sticky top-0 w-full bg-background/90 backdrop-blur-xl border-b border-border/60 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between transition-all ${
        isNotificationsOpen ? "z-[100]" : "z-30"
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          className="lg:hidden p-2 text-secondary-text hover:text-primary-text hover:bg-surface rounded-lg transition-colors"
        >
          <Menu size={20} />
        </button>

        <h1 className="text-base sm:text-lg font-semibold text-primary-text">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative hidden md:flex items-center w-56 lg:w-64">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-text"
            size={16}
          />

          <input
            type="text"
            placeholder="Search..."
            className="w-full pl-9 pr-4 py-1.5 text-sm bg-surface/80 border border-border rounded-lg focus:outline-none focus:border-primary focus:bg-background focus:ring-1 focus:ring-primary/20 transition-all placeholder:text-muted-text text-primary-text"
          />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setIsNotificationsOpen((prev) => !prev)
            }
            aria-label="Notifications"
            aria-expanded={isNotificationsOpen}
            aria-haspopup="true"
            className={`relative p-2 rounded-lg transition-colors ${
              isNotificationsOpen
                ? "bg-primary/10 text-primary"
                : "text-secondary-text hover:text-primary hover:bg-surface"
            }`}
          >
            <Bell size={19} />

            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 flex items-center justify-center rounded-full bg-primary text-white text-[9px] font-bold ring-2 ring-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {isNotificationsOpen && (
            <div className="fixed right-3 top-16 sm:absolute sm:right-0 sm:top-full sm:mt-3 z-[110] w-[min(360px,calc(100vw-24px))] sm:w-[390px] rounded-xl border border-border bg-background shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div>
                  <h3 className="text-sm font-bold text-primary-text">
                    Notifications
                  </h3>

                  <p className="text-xs text-secondary-text mt-0.5">
                    {unreadCount} unread notifications
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void refetch()}
                    disabled={isFetching}
                    aria-label="Refresh notifications"
                    className="p-2 rounded-lg text-muted-text hover:text-primary hover:bg-surface"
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
                    className="p-2 rounded-lg text-muted-text hover:text-primary hover:bg-surface"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              <div className="max-h-[390px] overflow-y-auto divide-y divide-border">
                {isLoading && (
                  <div className="py-12 text-center text-sm text-secondary-text">
                    Loading notifications...
                  </div>
                )}

                {isError && (
                  <div className="py-10 text-center">
                    <p className="text-sm text-secondary-text">
                      Failed to load notifications.
                    </p>

                    <button
                      type="button"
                      onClick={() => void refetch()}
                      className="mt-3 text-xs font-semibold text-primary"
                    >
                      Try again
                    </button>
                  </div>
                )}

                {!isLoading && !isError && notifications.length === 0 && (
                  <div className="py-12 text-center">
                    <Bell
                      size={25}
                      className="mx-auto text-muted-text mb-3"
                    />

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
                      className={`flex items-start gap-3 px-4 py-3 hover:bg-surface transition-colors ${
                        !notification.isRead
                          ? "bg-primary/[0.035]"
                          : ""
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
                              {notification.title}
                            </p>

                            {!notification.isRead && (
                              <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                            )}
                          </div>

                          <p className="mt-1 text-xs leading-relaxed text-secondary-text line-clamp-2">
                            {notification.message}
                          </p>

                          <p className="mt-1.5 text-[10px] text-muted-text">
                            {formatDate(notification.createdAt)}
                          </p>
                        </div>
                      </button>

                      {!notification.isRead && (
                        <button
                          type="button"
                          onClick={(event) =>
                            void handleMarkAsRead(
                              event,
                              notification.id
                            )
                          }
                          disabled={markAsReadMutation.isPending}
                          title="Mark as read"
                          aria-label="Mark as read"
                          className="self-center p-2 rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary transition-colors"
                        >
                          <CheckCheck size={16} />
                        </button>
                      )}
                    </div>
                  ))}
              </div>

              <div className="border-t border-border p-3 bg-surface">
                <button
                  type="button"
                  onClick={() => {
                    setIsNotificationsOpen(false);
                    router.push("/dashboard/notifications");
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover transition-colors"
                >
                  View All Notifications
                  <ExternalLink size={13} />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-surface hidden sm:block" />

        <div className="flex items-center gap-2 cursor-pointer group">
          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs group-hover:bg-primary/20 transition-all">
            {admin?.name?.trim()?.charAt(0)?.toUpperCase() || (
              <User size={16} />
            )}
          </div>

          <div className="hidden sm:flex flex-col max-w-[180px]">
            <span className="text-xs font-semibold text-primary-text group-hover:text-primary transition-colors leading-tight truncate">
              {admin?.name || "Admin Account"}
            </span>

            <span className="text-[10px] text-muted-text truncate">
              {admin?.email || "Administrator"}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
