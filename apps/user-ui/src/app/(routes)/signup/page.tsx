
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";

import {
  UserRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Loader2,
  ShoppingBag,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Store,
  Heart,
} from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";

interface SignupForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface RegistrationData {
  name: string;
  email: string;
  password: string;
}

const SignupPage = () => {
  const router = useRouter();

  const [step, setStep] =
    useState<"register" | "verify">("register");

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [serverError, setServerError] = useState("");
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(0);

  const [userData, setUserData] =
    useState<RegistrationData | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<SignupForm>({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (timer <= 0) return;

    const timeout = window.setTimeout(() => {
      setTimer((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => window.clearTimeout(timeout);
  }, [timer]);

  const handleError = (error: unknown, fallback: string) => {
    setServerError(
      isAxiosError(error)
        ? error.response?.data?.message || fallback
        : fallback
    );
  };

  const signupMutation = useMutation({
    mutationFn: async (data: RegistrationData) => {
      const response = await axiosInstance.post(
        "/user-registration",
        data
      );

      return response.data;
    },

    onSuccess: (_, variables) => {
      setUserData(variables);
      setServerError("");
      setOtp("");
      setTimer(60);
      setStep("verify");

      toast.success("Verification code sent.");
    },

    onError: (error) => {
      handleError(error, "Unable to create your account.");
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async () => {
      if (!userData || !/^\d{4}$/.test(otp)) {
        throw new Error("Invalid verification details.");
      }

      const response = await axiosInstance.post(
        "/verify-user",
        {
          ...userData,
          otp,
        }
      );

      return response.data;
    },

    onSuccess: () => {
      setUserData(null);
      setOtp("");
      reset();

      toast.success("Account created successfully.");

      router.replace("/login");
    },

    onError: (error) => {
      handleError(error, "Invalid or expired verification code.");
    },
  });

  const isPending =
    signupMutation.isPending || verifyMutation.isPending;

  const benefits = [
    {
      icon: Store,
      title: "Explore Our Marketplace",
      description: "Discover products from different sellers.",
    },
    {
      icon: Heart,
      title: "Make It Personal",
      description: "Save products you love to your wishlist.",
    },
    {
      icon: ShieldCheck,
      title: "Manage Your Account",
      description: "Keep track of purchases and account details.",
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
              Discover More.
              <span className="block text-primary">
                Shop Your Way.
              </span>
            </h2>

            <p className="mt-4 text-sm leading-7 text-secondary-text">
              Create your account and explore a marketplace
              designed around your shopping needs.
            </p>

            <div className="mt-9 space-y-6">
              {benefits.map(({ icon: Icon, title, description }) => (
                <div key={title} className="flex items-center gap-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-background text-primary">
                    <Icon size={23} />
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
            <div className="mb-7 flex items-center gap-3">
              <div
                className={`flex size-8 items-center justify-center rounded-full text-xs font-semibold ${
                  step === "register"
                    ? "bg-primary text-white"
                    : "bg-primary/10 text-primary"
                }`}
              >
                {step === "verify" ? (
                  <CheckCircle2 size={17} />
                ) : (
                  "1"
                )}
              </div>

              <span className="text-xs font-medium text-primary-text">
                Account
              </span>

              <div className="h-px flex-1 bg-border" />

              <div
                className={`flex size-8 items-center justify-center rounded-full text-xs font-semibold ${
                  step === "verify"
                    ? "bg-primary text-white"
                    : "bg-surface text-secondary-text"
                }`}
              >
                2
              </div>

              <span className="text-xs font-medium text-secondary-text">
                Verification
              </span>
            </div>

            {step === "register" ? (
              <>
                <div className="mb-6">
                  <h1 className="text-3xl font-semibold tracking-tight text-primary-text">
                    Create Account
                  </h1>

                  <p className="mt-3 text-sm leading-6 text-secondary-text">
                    Join our marketplace and start shopping.
                  </p>
                </div>

                <form
                  onSubmit={handleSubmit((data) => {
                    setServerError("");

                    signupMutation.mutate({
                      name: data.name.trim(),
                      email: data.email.trim(),
                      password: data.password,
                    });
                  })}
                  className="space-y-4"
                >
                  <div>
                    <label
                      htmlFor="name"
                      className="mb-2 block text-sm font-medium text-primary-text"
                    >
                      Full Name
                    </label>

                    <div className="relative">
                      <UserRound
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text"
                      />

                      <input
                        id="name"
                        autoComplete="name"
                        placeholder="Enter your full name"
                        {...register("name", {
                          required: "Full name is required",
                          validate: (value) =>
                            value.trim().length >= 2 ||
                            "Enter a valid name",
                        })}
                        className="h-12 w-full rounded-lg border border-border bg-background pl-11 pr-4 text-sm text-primary-text outline-none focus:border-primary"
                      />
                    </div>

                    {errors.name && (
                      <p className="mt-1.5 text-xs text-red-600">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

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
                        className="h-12 w-full rounded-lg border border-border bg-background pl-11 pr-4 text-sm text-primary-text outline-none focus:border-primary"
                      />
                    </div>

                    {errors.email && (
                      <p className="mt-1.5 text-xs text-red-600">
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
                      <Lock
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text"
                      />

                      <input
                        id="password"
                        type={passwordVisible ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Create a password"
                        {...register("password", {
                          required: "Password is required",
                          minLength: {
                            value: 8,
                            message: "Use at least 8 characters",
                          },
                        })}
                        className="h-12 w-full rounded-lg border border-border bg-background pl-11 pr-12 text-sm text-primary-text outline-none focus:border-primary"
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
                      <p className="mt-1.5 text-xs text-red-600">
                        {errors.password.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="mb-2 block text-sm font-medium text-primary-text"
                    >
                      Confirm Password
                    </label>

                    <div className="relative">
                      <Lock
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text"
                      />

                      <input
                        id="confirmPassword"
                        type={confirmVisible ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Confirm your password"
                        {...register("confirmPassword", {
                          required: "Confirm your password",
                          validate: (value) =>
                            value === getValues("password") ||
                            "Passwords do not match",
                        })}
                        className="h-12 w-full rounded-lg border border-border bg-background pl-11 pr-12 text-sm text-primary-text outline-none focus:border-primary"
                      />

                      <button
                        type="button"
                        aria-label={
                          confirmVisible
                            ? "Hide password"
                            : "Show password"
                        }
                        onClick={() =>
                          setConfirmVisible(!confirmVisible)
                        }
                        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-text hover:text-primary"
                      >
                        {confirmVisible ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>

                    {errors.confirmPassword && (
                      <p className="mt-1.5 text-xs text-red-600">
                        {errors.confirmPassword.message}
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
                    disabled={isPending}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:brightness-95 disabled:opacity-50"
                  >
                    {signupMutation.isPending ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Creating Account...
                      </>
                    ) : (
                      <>
                        Create Account
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-6 border-t border-border pt-5 text-center text-sm text-secondary-text">
                  Already have an account?{" "}

                  <Link
                    href="/login"
                    className="font-semibold text-primary hover:underline"
                  >
                    Sign In
                  </Link>
                </p>
              </>
            ) : (
              <div className="text-center">
                <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Mail size={36} strokeWidth={1.5} />
                </div>

                <h1 className="mt-6 text-2xl font-semibold text-primary-text">
                  Verify Your Email
                </h1>

                <p className="mt-3 text-sm leading-6 text-secondary-text">
                  Enter the 4-digit verification code sent to
                </p>

                <p className="mt-1 break-all text-sm font-semibold text-primary-text">
                  {userData?.email}
                </p>

                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    setServerError("");

                    if (/^\d{4}$/.test(otp)) {
                      verifyMutation.mutate();
                    }
                  }}
                  className="mt-7 space-y-5"
                >
                  <input
                    aria-label="Verification code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={4}
                    value={otp}
                    onChange={(event) =>
                      setOtp(
                        event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 4)
                      )
                    }
                    placeholder="0000"
                    className="h-16 w-full rounded-xl border border-border bg-surface text-center text-3xl font-semibold tracking-[0.6em] text-primary-text outline-none focus:border-primary"
                  />

                  {serverError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                    >
                      {serverError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={otp.length !== 4 || isPending}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {verifyMutation.isPending ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <ShieldCheck size={18} />
                    )}

                    Verify & Create Account
                  </button>
                </form>

                <div className="mt-6 text-sm text-secondary-text">
                  Didn&apos;t receive the code?

                  <button
                    type="button"
                    disabled={timer > 0 || isPending || !userData}
                    onClick={() => {
                      if (userData) {
                        setServerError("");
                        signupMutation.mutate(userData);
                      }
                    }}
                    className="ml-2 font-semibold text-primary disabled:text-muted-text"
                  >
                    {timer > 0
                      ? `Resend in ${timer}s`
                      : "Resend Code"}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    setStep("register");
                    setOtp("");
                    setServerError("");
                    setUserData(null);
                  }}
                  className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-secondary-text hover:text-primary"
                >
                  <ArrowLeft size={16} />
                  Change Registration Details
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default SignupPage;
