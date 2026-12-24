
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";

import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  Loader2,
  ArrowRight,
  ShoppingBag,
  ShieldCheck,
  PackageCheck,
  Store,
  Heart,
  AlertCircle,
} from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";

interface LoginForm {
  email: string;
  password: string;
}

const LoginPage = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      const response = await axiosInstance.post(
        "/login-user",
        {
          email: data.email.trim(),
          password: data.password,
        }
      );

      return response.data;
    },

    onSuccess: async () => {
      setServerError("");

      await queryClient.invalidateQueries({
        queryKey: ["user"],
      });

      toast.success("Welcome back!");

      router.replace("/");
      router.refresh();
    },

    onError: (error) => {
      setServerError(
        isAxiosError(error)
          ? error.response?.data?.message ||
              "Unable to sign in. Please try again."
          : "Something went wrong. Please try again."
      );
    },
  });

  const features = [
    {
      icon: Store,
      title: "Discover Unique Stores",
      description: "Explore products from independent sellers.",
    },
    {
      icon: PackageCheck,
      title: "Track Your Orders",
      description: "Manage your purchases in one place.",
    },
    {
      icon: Heart,
      title: "Save Your Favorites",
      description: "Keep your favorite products close.",
    },
    {
      icon: ShieldCheck,
      title: "Secure Shopping",
      description: "Access your personal shopping account.",
    },
  ];

  return (
    <section className="page-container flex min-h-[75vh] items-center justify-center py-10 sm:py-16">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-background shadow-sm lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-primary/5 p-10 lg:flex lg:flex-col lg:justify-center">
          <div className="absolute -right-24 -top-24 size-72 rounded-full border-[45px] border-primary/5" />

          <div className="absolute -bottom-32 -left-32 size-80 rounded-full border-[50px] border-primary/5" />

          <div className="relative">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-primary text-white">
              <ShoppingBag size={32} strokeWidth={1.6} />
            </div>

            <h2 className="mt-7 text-3xl font-semibold leading-tight tracking-tight text-primary-text">
              Your Shopping Journey Starts Here.
            </h2>

            <p className="mt-4 text-sm leading-7 text-secondary-text">
              Discover new products, connect with sellers
              and enjoy a personalized marketplace experience.
            </p>

            <div className="mt-9 space-y-5">
              {features.map(({ icon: Icon, title, description }) => (
                <div key={title} className="flex items-center gap-4">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-background text-primary">
                    <Icon size={22} />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-primary-text">
                      {title}
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-secondary-text">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-sm">
            <div className="mb-7">
              <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary lg:hidden">
                <ShoppingBag size={25} />
              </div>

              <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                Your Account
              </span>

              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-primary-text">
                Welcome Back
              </h1>

              <p className="mt-3 text-sm leading-6 text-secondary-text">
                Sign in to continue your shopping experience.
              </p>
            </div>

            <form
              onSubmit={handleSubmit((data) => {
                setServerError("");
                loginMutation.mutate(data);
              })}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-primary-text"
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text"
                  />

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email"
                    {...register("email", {
                      required: "Email is required",
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: "Enter a valid email address",
                      },
                    })}
                    className="h-12 w-full rounded-lg border border-border bg-background pl-11 pr-4 text-sm text-primary-text outline-none transition focus:border-primary"
                  />
                </div>

                {errors.email && (
                  <p className="mt-2 text-xs text-red-600">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-primary-text"
                  >
                    Password
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text"
                  />

                  <input
                    id="password"
                    type={passwordVisible ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    {...register("password", {
                      required: "Password is required",
                    })}
                    className="h-12 w-full rounded-lg border border-border bg-background pl-11 pr-12 text-sm text-primary-text outline-none transition focus:border-primary"
                  />

                  <button
                    type="button"
                    aria-label={
                      passwordVisible
                        ? "Hide password"
                        : "Show password"
                    }
                    onClick={() =>
                      setPasswordVisible(!passwordVisible)
                    }
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-text hover:text-primary"
                  >
                    {passwordVisible ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>

                {errors.password && (
                  <p className="mt-2 text-xs text-red-600">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                >
                  <AlertCircle size={18} className="shrink-0" />

                  {serverError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loginMutation.isPending ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 border-t border-border pt-6 text-center">
              <p className="text-sm text-secondary-text">
                Don&apos;t have an account?{" "}

                <Link
                  href="/signup"
                  className="font-semibold text-primary hover:underline"
                >
                  Create Account
                </Link>
              </p>

              <Link
                href="/products"
                className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-muted-text hover:text-primary"
              >
                Continue Browsing
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LoginPage;
