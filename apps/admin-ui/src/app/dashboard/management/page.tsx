"use client";

import { useState, type FormEvent } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { AxiosError } from "axios";
import {
  Plus,
  X,
  ShieldCheck,
  Users,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

type UserRole = "user" | "seller" | "admin";

interface Admin {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

interface AdminsResponse {
  success: boolean;
  admins: Admin[];
}

interface UpdateRoleResponse {
  success: boolean;
  updatedUser: Admin;
  message?: string;
}

interface ApiError {
  message?: string;
}

const roleStyles: Record<UserRole, string> = {
  admin: "bg-primary/10 text-primary",
  seller: "bg-blue-50 text-blue-700",
  user: "bg-surface text-secondary-text",
};

export default function ManagementPage() {
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("admin");
  const [serverError, setServerError] = useState("");

  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["all-admins"],
    queryFn: async () => {
      const response =
        await axiosInstance.get<AdminsResponse>(
          "/admin/get-all-admins"
        );

      return response.data;
    },
  });

  const admins = data?.admins ?? [];

  const handleCancel = () => {
    setEmail("");
    setRole("admin");
    setServerError("");
    setIsModalOpen(false);
  };

  const { mutate: addAdmin, isPending } = useMutation({
    mutationFn: async () => {
      const response =
        await axiosInstance.patch<UpdateRoleResponse>(
          "/admin/update-user-role",
          {
            email: email.trim(),
            role,
          }
        );

      return response.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["all-admins"],
      });

      handleCancel();
    },

    onError: (error: AxiosError<ApiError>) => {
      setServerError(
        error.response?.data?.message ||
          "Something went wrong."
      );
    },
  });

  const handleSubmit = (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setServerError("");

    if (!email.trim()) {
      setServerError("Email is required.");
      return;
    }

    addAdmin();
  };

  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary-text">
            Team Management
          </h1>

          <p className="mt-1 text-sm text-secondary-text">
            Manage your team members and their roles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white transition hover:opacity-90"
        >
          <Plus size={17} />
          Add Admin
        </button>
      </div>

      {/* Team Table */}
      <section className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-5">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Users size={20} />
            </div>

            <div>
              <h2 className="text-base font-semibold text-primary-text">
                Team Members
              </h2>

              <p className="mt-1 text-xs text-secondary-text">
                {isLoading || isError
                  ? "Manage administrators"
                  : `${admins.length} team members`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-primary-text transition hover:bg-surface disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={isFetching ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="border-b border-border bg-surface">
              <tr>
                {["Name", "Email", "Role"].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-5 py-4 font-semibold text-primary-text"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={3}>
                    <div className="flex min-h-64 flex-col items-center justify-center gap-3">
                      <div className="size-8 animate-spin rounded-full border-2 border-border border-t-primary" />

                      <p className="text-sm text-secondary-text">
                        Loading team members...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={3}>
                    <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
                      <AlertCircle
                        size={28}
                        className="text-red-500"
                      />

                      <p className="text-sm text-secondary-text">
                        Failed to load team members.
                      </p>

                      <button
                        type="button"
                        onClick={() => void refetch()}
                        className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white"
                      >
                        Try Again
                      </button>
                    </div>
                  </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan={3}>
                    <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
                      <div className="flex size-14 items-center justify-center rounded-full bg-surface text-muted-text">
                        <Users size={26} />
                      </div>

                      <h3 className="font-medium text-primary-text">
                        No team members found
                      </h3>

                      <p className="text-sm text-secondary-text">
                        Add an administrator to get started.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                admins.map((admin) => (
                  <tr
                    key={admin.id}
                    className="border-b border-border transition-colors last:border-0 hover:bg-surface/60"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold uppercase text-primary">
                          {admin.name?.charAt(0) || "A"}
                        </div>

                        <span className="font-medium text-primary-text">
                          {admin.name}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-secondary-text">
                      {admin.email}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium capitalize ${roleStyles[admin.role]}`}
                      >
                        <ShieldCheck size={14} />
                        {admin.role}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && !isError && (
          <div className="border-t border-border px-5 py-4 text-sm text-secondary-text">
            Showing {admins.length} team members
          </div>
        )}
      </section>

      {/* Add Admin Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="management-modal-title"
            className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-background shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border p-6">
              <div className="flex items-center gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ShieldCheck size={22} />
                </div>

                <div>
                  <h2
                    id="management-modal-title"
                    className="text-lg font-semibold text-primary-text"
                  >
                    Add Admin
                  </h2>

                  <p className="mt-1 text-xs text-secondary-text">
                    Assign a role to an existing user.
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close modal"
                disabled={isPending}
                onClick={handleCancel}
                className="rounded-lg p-2 text-muted-text transition hover:bg-surface hover:text-primary-text disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-5 p-6">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="mb-2 block text-sm font-medium text-primary-text"
                  >
                    Email Address
                  </label>

                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    disabled={isPending}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    placeholder="Enter user email"
                    required
                    className="h-11 w-full rounded-lg border border-border bg-background px-4 text-sm text-primary-text outline-none transition placeholder:text-muted-text focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-role"
                    className="mb-2 block text-sm font-medium text-primary-text"
                  >
                    User Role
                  </label>

                  <select
                    id="admin-role"
                    value={role}
                    disabled={isPending}
                    onChange={(event) =>
                      setRole(event.target.value as UserRole)
                    }
                    className="h-11 w-full rounded-lg border border-border bg-background px-4 text-sm text-primary-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  >
                    <option value="admin">Admin</option>
                    <option value="seller">Seller</option>
                    <option value="user">User</option>
                  </select>
                </div>

                {serverError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-600"
                  >
                    <AlertCircle
                      size={17}
                      className="mt-0.5 shrink-0"
                    />
                    {serverError}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-border bg-surface px-6 py-4">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isPending}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-background px-4 text-sm font-medium text-primary-text transition hover:bg-surface disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPending && (
                    <div className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}

                  {isPending ? "Saving..." : "Assign Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}