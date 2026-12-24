"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";
import { AxiosError } from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/utils/axiosInstance";

type FormData = {
  email: string;
  password: string;
};

const Login = () => {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(false);

  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>();

  const loginMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const res = await axiosInstance.post("/login-admin", data);
      return res.data;
    },

    onSuccess: async () => {
      setServerError(null);

      await queryClient.invalidateQueries({
        queryKey: ["admin"],
      });

      router.push("/dashboard");
      router.refresh();
    },

    onError: (error: AxiosError<{ message?: string }>) => {
      setServerError(
        error.response?.data?.message || "Invalid email or password"
      );
    },
  });

  const onSubmit = (data: FormData) => {
    setServerError(null);
    loginMutation.mutate(data);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-white p-8 shadow-sm">
        <form
          className="w-full space-y-5"
          onSubmit={handleSubmit(onSubmit)}
        >
          <div>
            <h1 className="text-2xl font-semibold text-primary-text">
              Admin Sign In
            </h1>

            <p className="mt-2 text-sm text-secondary-text">
              Manage your platform, users, and sellers.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-primary-text"
              >
                Email
              </label>

              <input
                id="email"
                type="email"
                autoComplete="username"
                {...register("email", {
                  required: "Email is required",
                })}
                placeholder="Enter your email"
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-primary-text outline-none focus:border-primary"
              />

              {errors.email && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-primary-text"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={passwordVisible ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register("password", {
                    required: "Password is required",
                  })}
                  className="w-full rounded-lg border border-border bg-background py-3 pl-4 pr-12 text-primary-text outline-none focus:border-primary"
                />

                <button
                  type="button"
                  aria-label={
                    passwordVisible ? "Hide password" : "Show password"
                  }
                  className="absolute inset-y-0 right-3 flex cursor-pointer items-center text-secondary-text"
                  onClick={() => setPasswordVisible((prev) => !prev)}
                >
                  {passwordVisible ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>

              {errors.password && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.password.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <input
                id="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-primary"
              />

              <label
                htmlFor="rememberMe"
                className="cursor-pointer text-sm text-secondary-text"
              >
                Remember me
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full cursor-pointer rounded-lg bg-primary px-4 py-3 font-medium text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loginMutation.isPending ? "Signing in..." : "Sign In"}
          </button>

          {serverError && (
            <p role="alert" className="text-sm text-red-500">
              {serverError}
            </p>
          )}
        </form>
      </div>
    </main>
  );
};

export default Login;