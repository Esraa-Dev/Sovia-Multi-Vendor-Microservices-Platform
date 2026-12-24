
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  ArrowUpRight,
  Loader2,
  RefreshCw,
  Clock,
  AlertCircle,
} from "lucide-react";

import toast from "react-hot-toast";
import axiosInstance from "@/utils/axiosInstance";
import { useUser } from "@/hooks/useUser";

interface Notification {
  id: string;
  title: string;
  message: string;
  creatorId: string;
  receiverId: string;
  redirect_Link?: string | null;
  isRead: boolean;
  createdAt: string;
}

type Filter = "all" | "unread" | "read";

const UserNotifications = () => {
  const { user } = useUser();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<Filter>("all");

  const queryKey = ["user-notifications", user?.id];

  const notificationsQuery = useQuery<Notification[]>({
    queryKey,
    enabled: Boolean(user?.id),

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/admin/get-user-notifications"
      );

      return response.data.notifications ?? [];
    },

    refetchInterval: 30000,
  });

  const notifications = notificationsQuery.data ?? [];

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  const visibleNotifications = notifications
    .filter((notification) => {
      if (filter === "unread") {
        return !notification.isRead;
      }

      if (filter === "read") {
        return notification.isRead;
      }

      return true;
    })
    .sort(
      (first, second) =>
        new Date(second.createdAt).getTime() -
        new Date(first.createdAt).getTime()
    );

  const markReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      await axiosInstance.patch(
        `/admin/mark-notification-as-read/${encodeURIComponent(
          notificationId
        )}`
      );

      return notificationId;
    },

    onSuccess: (notificationId) => {
      queryClient.setQueryData<Notification[]>(
        queryKey,
        (previous) =>
          previous?.map((notification) =>
            notification.id === notificationId
              ? { ...notification, isRead: true }
              : notification
          ) ?? []
      );

      void queryClient.invalidateQueries({
        queryKey: ["user-notifications"],
      });
    },

    onError: () => {
      toast.error("Unable to update notification.");
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const unread = notifications.filter(
        (notification) => !notification.isRead
      );

      const results = await Promise.allSettled(
        unread.map((notification) =>
          axiosInstance.patch(
            `/admin/mark-notification-as-read/${encodeURIComponent(
              notification.id
            )}`
          )
        )
      );

      return results.filter(
        (result) => result.status === "rejected"
      ).length;
    },

    onSuccess: async (failedCount) => {
      await queryClient.invalidateQueries({
        queryKey: ["user-notifications"],
      });

      if (failedCount > 0) {
        toast.error("Some notifications could not be updated.");
      } else {
        toast.success("All notifications marked as read.");
      }
    },

    onError: () => {
      toast.error("Unable to update notifications.");
    },
  });

  const filters: {
    value: Filter;
    label: string;
  }[] = [
    { value: "all", label: "All" },
    { value: "unread", label: "Unread" },
    { value: "read", label: "Read" },
  ];

  const formatDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getSafeLink = (value?: string | null) => {
    if (!value) return null;

    if (
      !value.startsWith("/") ||
      value.startsWith("//") ||
      value.includes("\\")
    ) {
      return null;
    }

    return value;
  };

  return (
    <section className="space-y-6 rounded-xl border border-border bg-background p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <div className="relative flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Bell size={24} />

            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full border-2 border-background bg-primary" />
            )}
          </div>

          <div>
            <h2 className="text-lg font-semibold text-primary-text">
              Notifications
            </h2>

            <p className="mt-1 text-sm text-secondary-text">
              Stay updated with your account activity.
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={
              markAllReadMutation.isPending ||
              markReadMutation.isPending
            }
            onClick={() => markAllReadMutation.mutate()}
            className="flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-xs font-medium text-primary-text transition hover:border-primary hover:text-primary disabled:opacity-50"
          >
            {markAllReadMutation.isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <CheckCheck size={17} />
            )}

            Mark All as Read
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border bg-surface p-1">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition ${
                filter === item.value
                  ? "bg-background text-primary shadow-sm"
                  : "text-secondary-text hover:text-primary"
              }`}
            >
              {item.label}

              {item.value === "unread" && unreadCount > 0 && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        <span className="text-xs text-secondary-text">
          {visibleNotifications.length} notifications
        </span>
      </div>

      {notificationsQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex animate-pulse gap-4 rounded-xl border border-border p-4"
            >
              <div className="size-11 rounded-xl bg-surface" />

              <div className="flex-1 space-y-3">
                <div className="h-4 w-1/3 rounded bg-surface" />
                <div className="h-3 w-4/5 rounded bg-surface" />
                <div className="h-3 w-24 rounded bg-surface" />
              </div>
            </div>
          ))}
        </div>
      ) : notificationsQuery.isError ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <AlertCircle
            size={36}
            className="mx-auto text-primary"
          />

          <h3 className="mt-4 font-semibold text-primary-text">
            Unable to Load Notifications
          </h3>

          <p className="mt-2 text-sm text-secondary-text">
            Please try again.
          </p>

          <button
            type="button"
            onClick={() => notificationsQuery.refetch()}
            className="mx-auto mt-5 flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      ) : visibleNotifications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-12 text-center">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BellOff size={34} strokeWidth={1.5} />
          </div>

          <h3 className="mt-5 font-semibold text-primary-text">
            {filter === "unread"
              ? "You're All Caught Up"
              : "No Notifications"}
          </h3>

          <p className="mt-2 text-sm leading-6 text-secondary-text">
            {filter === "unread"
              ? "You have no unread notifications."
              : "Your notifications will appear here."}
          </p>

          {filter !== "all" && (
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="mt-5 text-sm font-medium text-primary"
            >
              View All Notifications
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleNotifications.map((notification) => {
            const href = getSafeLink(
              notification.redirect_Link
            );

            return (
              <article
                key={notification.id}
                className={`flex items-start gap-3 rounded-xl border p-4 transition sm:gap-4 sm:p-5 ${
                  notification.isRead
                    ? "border-border bg-background"
                    : "border-primary/20 bg-primary/5"
                }`}
              >
                <div
                  className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                    notification.isRead
                      ? "bg-surface text-secondary-text"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  <Bell size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="break-words text-sm font-semibold text-primary-text">
                      {notification.title}
                    </h3>

                    {!notification.isRead && (
                      <span className="size-2 rounded-full bg-primary" />
                    )}
                  </div>

                  <p className="mt-2 break-words text-sm leading-6 text-secondary-text">
                    {notification.message}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <span className="flex items-center gap-1.5 text-xs text-muted-text">
                      <Clock size={13} />
                      {formatDate(notification.createdAt)}
                    </span>

                    {href && (
                      <Link
                        href={href}
                        onClick={() => {
                          if (!notification.isRead) {
                            markReadMutation.mutate(
                              notification.id
                            );
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        View Details
                        <ArrowUpRight size={14} />
                      </Link>
                    )}
                  </div>
                </div>

                {!notification.isRead && (
                  <button
                    type="button"
                    aria-label="Mark notification as read"
                    title="Mark as read"
                    disabled={
                      markReadMutation.isPending ||
                      markAllReadMutation.isPending
                    }
                    onClick={() =>
                      markReadMutation.mutate(notification.id)
                    }
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-secondary-text transition hover:border-primary hover:text-primary disabled:opacity-50"
                  >
                    <Check size={17} />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default UserNotifications;
