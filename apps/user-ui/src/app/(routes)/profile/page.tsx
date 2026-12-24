
"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";

import {
  Clock,
  CheckCircle,
  UserRound,
  ShoppingBag,
  Inbox,
  Bell,
  MapPin,
  Lock,
  LogOut,
  Eye,
  EyeOff,
  Loader2,
  ChevronRight,
  Heart,
  ShieldCheck,
} from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";
import { useUser } from "@/hooks/useUser";
import StatsCard from "@/shared/components/cards/stat.card";
import QuickActionCard from "@/shared/components/cards/quick.action.card";
import ShippingAddress from "@/shared/components/shipping-address";
import UserNotifications from "@/shared/components/user-notifications";
import OrderTable from "@/shared/components/tables/order-tables";
import InboxPage from "../inbox/page";

const navigation = [
  { label: "Profile", value: "profile", icon: UserRound },
  { label: "My Orders", value: "my orders", icon: ShoppingBag },
  { label: "Inbox", value: "inbox", icon: Inbox },
  { label: "Notifications", value: "notifications", icon: Bell },
  { label: "Shipping Address", value: "shipping address", icon: MapPin },
  { label: "Change Password", value: "change password", icon: Lock },
];

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  )
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "Choose a different password",
      path: ["newPassword"],
    }
  );

type PasswordFormValues = z.infer<typeof passwordSchema>;

const ProfileContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const { user, isLoading } = useUser();

  const requestedTab = (
    searchParams.get("active") || "profile"
  )
    .toLowerCase()
    .replace(/[-+]/g, " ");

  const activeTab =
    requestedTab === "orders"
      ? "my orders"
      : navigation.some((item) => item.value === requestedTab)
        ? requestedTab
        : "profile";

  const [showCurrentPassword, setShowCurrentPassword] =
    useState(false);

  const [showNewPassword, setShowNewPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [showLogout, setShowLogout] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const ordersQuery = useQuery({
    queryKey: ["user-orders", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const response = await axiosInstance.get(
        "/order/get-user-orders"
      );

      return response.data.orders ?? [];
    },
  });

  const orders = ordersQuery.data ?? [];

  const processingOrders = orders.filter(
    (order: { deliveryStatus: string }) =>
      !["cancelled", "delivered"].includes(
        order.deliveryStatus?.toLowerCase()
      )
  ).length;

  const completedOrders = orders.filter(
    (order: { deliveryStatus: string }) =>
      order.deliveryStatus?.toLowerCase() === "delivered"
  ).length;

  const stats = [
    {
      title: "Total Orders",
      count: orders.length,
      icon: ShoppingBag,
    },
    {
      title: "Processing Orders",
      count: processingOrders,
      icon: Clock,
    },
    {
      title: "Completed Orders",
      count: completedOrders,
      icon: CheckCircle,
    },
  ];

  const updatePasswordMutation = useMutation({
    mutationFn: async (data: PasswordFormValues) => {
      const response = await axiosInstance.patch(
        "/update-user-password",
        data
      );

      return response.data;
    },
    onSuccess: () => {
      reset();
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      toast.success("Password updated successfully.");
    },
    onError: () => {
      toast.error(
        "Unable to update password. Please check your current password."
      );
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await axiosInstance.post("/logout-user");
    },
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      toast.success("Signed out successfully.");
      router.replace("/login");
      router.refresh();
    },
    onError: () => {
      toast.error("Unable to sign out. Please try again.");
    },
  });

  const handleTabChange = (value: string) => {
    const params = new URLSearchParams(
      searchParams.toString()
    );

    params.set("active", value);

    router.replace(
      `/profile?${params.toString()}`,
      { scroll: false }
    );
  };

  const passwordFields = [
    {
      name: "currentPassword" as const,
      label: "Current Password",
      visible: showCurrentPassword,
      toggle: setShowCurrentPassword,
      autoComplete: "current-password",
    },
    {
      name: "newPassword" as const,
      label: "New Password",
      visible: showNewPassword,
      toggle: setShowNewPassword,
      autoComplete: "new-password",
    },
    {
      name: "confirmPassword" as const,
      label: "Confirm New Password",
      visible: showConfirmPassword,
      toggle: setShowConfirmPassword,
      autoComplete: "new-password",
    },
  ];

  if (isLoading) {
    return (
      <div className="page-container flex min-h-[60vh] items-center justify-center">
        <Loader2
          size={32}
          className="animate-spin text-primary"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <section className="page-container flex min-h-[60vh] items-center justify-center py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-background p-8 text-center">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound size={36} />
          </div>

          <h1 className="mt-5 text-xl font-semibold text-primary-text">
            Sign in to your account
          </h1>

          <p className="mt-3 text-sm leading-6 text-secondary-text">
            Manage your orders, addresses and account
            preferences in one place.
          </p>

          <Link
            href="/login"
            className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white"
          >
            Sign In
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-container min-h-[70vh] space-y-7 py-8 sm:py-12">
      <nav className="flex items-center gap-2 text-sm">
        <Link
          href="/"
          className="text-secondary-text hover:text-primary"
        >
          Home
        </Link>

        <ChevronRight size={15} />

        <span className="font-medium text-primary-text">
          My Account
        </span>
      </nav>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
          My Account
        </h1>

        <p className="mt-2 text-sm text-secondary-text">
          Welcome back, {user.name}. Manage your shopping
          experience.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {ordersQuery.isLoading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-xl border border-border bg-surface"
            />
          ))
        ) : ordersQuery.isError ? (
          <div className="rounded-xl border border-border bg-surface p-5 sm:col-span-3">
            <p className="text-sm text-secondary-text">
              Unable to load your order statistics.
            </p>

            <button
              type="button"
              onClick={() => ordersQuery.refetch()}
              className="mt-3 text-sm font-medium text-primary"
            >
              Try Again
            </button>
          </div>
        ) : (
          stats.map((stat) => (
            <StatsCard
              key={stat.title}
              title={stat.title}
              count={stat.count}
              icon={stat.icon}
            />
          ))
        )}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="overflow-hidden rounded-xl border border-border bg-background lg:sticky lg:top-28">
          <div className="flex items-center gap-3 border-b border-border bg-surface p-5">
            <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary">
              {user.avatar?.url ? (
                <Image
                  src={user.avatar.url}
                  alt={user.name}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              ) : (
                <span className="text-lg font-semibold">
                  {user.name?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-primary-text">
                {user.name}
              </h2>

              <p className="mt-1 truncate text-xs text-secondary-text">
                {user.email}
              </p>
            </div>
          </div>

          <nav className="space-y-1 p-3">
            {navigation.map(({ label, value, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => handleTabChange(value)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium transition ${activeTab === value
                    ? "bg-primary/10 text-primary"
                    : "text-secondary-text hover:bg-surface hover:text-primary"
                  }`}
              >
                <Icon size={18} />

                <span className="flex-1">{label}</span>

                {activeTab === value && (
                  <ChevronRight size={15} />
                )}
              </button>
            ))}

            <div className="border-t border-border pt-2">
              <button
                type="button"
                onClick={() => setShowLogout(true)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut size={18} />
                Sign Out
              </button>
            </div>
          </nav>
        </aside>

        <main className="min-w-0 space-y-6">
          {activeTab === "profile" && (
            <>
              <section className="rounded-xl border border-border bg-background p-5 sm:p-6">
                <div className="border-b border-border pb-5">
                  <h2 className="text-lg font-semibold text-primary-text">
                    Personal Information
                  </h2>

                  <p className="mt-1 text-sm text-secondary-text">
                    Your registered account details.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-5">
                  <div className="relative flex size-24 items-center justify-center overflow-hidden rounded-2xl border border-border bg-primary/5 text-primary">
                    {user.avatar?.url ? (
                      <Image
                        src={user.avatar.url}
                        alt={user.name}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    ) : (
                      <UserRound size={40} strokeWidth={1.5} />
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-primary-text">
                      {user.name}
                    </h3>

                    <p className="mt-1 text-sm text-secondary-text">
                      {user.email}
                    </p>

                    <span className="mt-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                      Customer Account
                    </span>
                  </div>
                </div>

                <div className="mt-7 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-primary-text">
                      Full Name
                    </label>

                    <div className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-primary-text">
                      {user.name}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-primary-text">
                      Email Address
                    </label>

                    <div className="break-all rounded-lg border border-border bg-surface px-4 py-3 text-sm text-primary-text">
                      {user.email}
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-5 rounded-xl border border-border bg-background p-5 sm:p-6">
                <div>
                  <h2 className="text-lg font-semibold text-primary-text">
                    Quick Actions
                  </h2>

                  <p className="mt-1 text-sm text-secondary-text">
                    Access your most important account features.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <QuickActionCard
                    icon={ShoppingBag}
                    title="My Orders"
                    description="View and track your recent orders."
                    onClick={() => handleTabChange("my orders")}
                  />

                  <QuickActionCard
                    icon={Heart}
                    title="My Wishlist"
                    description="Explore your saved favorite products."
                    onClick={() => router.push("/wishlist")}
                  />

                  <QuickActionCard
                    icon={MapPin}
                    title="Shipping Addresses"
                    description="Manage your delivery addresses."
                    onClick={() => handleTabChange("shipping address")}
                  />

                  <QuickActionCard
                    icon={ShieldCheck}
                    title="Account Security"
                    description="Update your account password."
                    onClick={() => handleTabChange("change password")}
                  />

                  <QuickActionCard
                    icon={Inbox}
                    title="Messages"
                    description="Communicate with marketplace sellers."
                    onClick={() => handleTabChange("inbox")}
                  />

                  <QuickActionCard
                    icon={Bell}
                    title="Notifications"
                    description="Stay informed about your account."
                    onClick={() => handleTabChange("notifications")}
                  />
                </div>
              </section>
            </>
          )}

          {activeTab === "my orders" && (
            <section className="space-y-5 rounded-xl border border-border bg-background p-5 sm:p-6">
              <div>
                <h2 className="text-lg font-semibold text-primary-text">
                  My Orders
                </h2>

                <p className="mt-1 text-sm text-secondary-text">
                  View your purchase history and delivery status.
                </p>
              </div>

              {ordersQuery.isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="animate-spin text-primary" />
                </div>
              ) : ordersQuery.isError ? (
                <div className="rounded-xl border border-border bg-surface p-8 text-center">
                  <p className="text-sm text-secondary-text">
                    Unable to load your orders.
                  </p>

                  <button
                    type="button"
                    onClick={() => ordersQuery.refetch()}
                    className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white"
                  >
                    Try Again
                  </button>
                </div>
              ) : (
                <OrderTable orders={orders} />
              )}
            </section>
          )}

          {activeTab === "inbox" && (
            <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-background">
              <InboxPage />
            </div>
          )}

          {activeTab === "notifications" && (
            <UserNotifications />
          )}

          {activeTab === "shipping address" && (
            <ShippingAddress />
          )}

          {activeTab === "change password" && (
            <section className="rounded-xl border border-border bg-background p-5 sm:p-6">
              <div className="flex items-center gap-3 border-b border-border pb-5">
                <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Lock size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-primary-text">
                    Change Password
                  </h2>

                  <p className="mt-1 text-sm text-secondary-text">
                    Keep your account secure.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleSubmit((data) =>
                  updatePasswordMutation.mutate(data)
                )}
                className="mt-6 max-w-xl space-y-5"
              >
                {passwordFields.map((field) => (
                  <div key={field.name}>
                    <label
                      htmlFor={field.name}
                      className="mb-2 block text-sm font-medium text-primary-text"
                    >
                      {field.label}
                    </label>

                    <div className="relative">
                      <input
                        id={field.name}
                        type={field.visible ? "text" : "password"}
                        autoComplete={field.autoComplete}
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                        {...register(field.name)}
                        className="h-12 w-full rounded-lg border border-border bg-background px-4 pr-12 text-sm text-primary-text placeholder:text-muted-text outline-none focus:border-primary"
                      />

                      <button
                        type="button"
                        aria-label={
                          field.visible
                            ? "Hide password"
                            : "Show password"
                        }
                        onClick={() => field.toggle(!field.visible)}
                        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-secondary-text hover:text-primary"
                      >
                        {field.visible ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>

                    {errors[field.name] && (
                      <p className="mt-2 text-xs text-red-600">
                        {errors[field.name]?.message}
                      </p>
                    )}
                  </div>
                ))}

                <div className="rounded-lg border border-border bg-surface p-4 text-xs leading-6 text-secondary-text">
                  Use at least eight characters and choose a
                  password that you do not use elsewhere.
                </div>

                <button
                  type="submit"
                  disabled={updatePasswordMutation.isPending}
                  className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updatePasswordMutation.isPending && (
                    <Loader2 size={17} className="animate-spin" />
                  )}

                  Update Password
                </button>
              </form>
            </section>
          )}
        </main>
      </div>

      {showLogout && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="w-full max-w-sm rounded-xl bg-background p-6 shadow-xl"
          >
            <div className="flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <LogOut size={24} />
            </div>

            <h2
              id="logout-title"
              className="mt-4 text-lg font-semibold text-primary-text"
            >
              Sign Out
            </h2>

            <p className="mt-2 text-sm leading-6 text-secondary-text">
              Are you sure you want to sign out of your account?
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={logoutMutation.isPending}
                onClick={() => setShowLogout(false)}
                className="rounded-lg border border-border px-4 py-3 text-sm font-medium text-primary-text"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={logoutMutation.isPending}
                onClick={() => logoutMutation.mutate()}
                className="flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
              >
                {logoutMutation.isPending && (
                  <Loader2 size={16} className="animate-spin" />
                )}

                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="animate-spin text-primary" />
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
