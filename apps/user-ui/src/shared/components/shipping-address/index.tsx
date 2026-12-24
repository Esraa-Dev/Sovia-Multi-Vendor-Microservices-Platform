
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  MapPin,
  Plus,
  Trash2,
  Home,
  Briefcase,
  Loader2,
  X,
  CheckCircle2,
} from "lucide-react";

import toast from "react-hot-toast";
import axiosInstance from "@/utils/axiosInstance";
import { useUser } from "@/hooks/useUser";

interface AddressForm {
  label: "Home" | "Work" | "Other";
  street: string;
  city: string;
  zip: string;
  country: string;
  isDefault: boolean;
}

interface Address extends AddressForm {
  id: string;
}

const ShippingAddress = () => {
  const { user } = useUser();
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);

  const [deleteId, setDeleteId] =
    useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressForm>({
    defaultValues: {
      label: "Home",
      street: "",
      city: "",
      zip: "",
      country: "",
      isDefault: false,
    },
  });

  const addressesQuery = useQuery<Address[]>({
    queryKey: ["user-addresses", user?.id],
    enabled: Boolean(user?.id),

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/get-addresses"
      );

      return response.data.addresses ?? [];
    },
  });

  const addresses = addressesQuery.data ?? [];

  const addMutation = useMutation({
    mutationFn: async (data: AddressForm) => {
      const response = await axiosInstance.post(
        "/add-address",
        {
          ...data,
          street: data.street.trim(),
          city: data.city.trim(),
          zip: data.zip.trim(),
          country: data.country.trim(),
          isDefault: data.isDefault || addresses.length === 0,
        }
      );

      return response.data;
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["user-addresses"],
      });

      reset();
      setShowForm(false);

      toast.success("Address added successfully.");
    },

    onError: () => {
      toast.error("Unable to add your address.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (addressId: string) => {
      await axiosInstance.delete(
        `/delete-address/${encodeURIComponent(addressId)}`
      );
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["user-addresses"],
      });

      setDeleteId(null);

      toast.success("Address removed successfully.");
    },

    onError: () => {
      toast.error("Unable to remove your address.");
    },
  });

  const fields = [
    {
      name: "street" as const,
      label: "Street Address",
      placeholder: "Building number and street",
      autoComplete: "street-address",
    },
    {
      name: "city" as const,
      label: "City",
      placeholder: "Enter city",
      autoComplete: "address-level2",
    },
    {
      name: "zip" as const,
      label: "Postal Code",
      placeholder: "Enter postal code",
      autoComplete: "postal-code",
    },
    {
      name: "country" as const,
      label: "Country",
      placeholder: "Enter country",
      autoComplete: "country-name",
    },
  ];

  return (
    <section className="space-y-6 rounded-xl border border-border bg-background p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MapPin size={23} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-primary-text">
              Shipping Addresses
            </h2>

            <p className="mt-1 text-sm text-secondary-text">
              Manage your saved delivery locations.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            reset();
            setShowForm(true);
          }}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Plus size={18} />
          Add Address
        </button>
      </div>

      {addressesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="h-44 animate-pulse rounded-xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : addressesQuery.isError ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-secondary-text">
            Unable to load your addresses.
          </p>

          <button
            type="button"
            onClick={() => addressesQuery.refetch()}
            className="mt-4 text-sm font-medium text-primary"
          >
            Try Again
          </button>
        </div>
      ) : addresses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-12 text-center">
          <MapPin
            size={42}
            strokeWidth={1.5}
            className="mx-auto text-primary"
          />

          <h3 className="mt-4 font-semibold text-primary-text">
            No saved addresses
          </h3>

          <p className="mt-2 text-sm text-secondary-text">
            Add your first address to make checkout easier.
          </p>

          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-5 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-white"
          >
            Add Your First Address
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => {
            const Icon =
              address.label === "Home"
                ? Home
                : address.label === "Work"
                  ? Briefcase
                  : MapPin;

            return (
              <article
                key={address.id}
                className={`flex flex-col rounded-xl border p-5 ${
                  address.isDefault
                    ? "border-primary/40 bg-primary/5"
                    : "border-border bg-background"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon size={20} />
                    </div>

                    <h3 className="font-semibold text-primary-text">
                      {address.label}
                    </h3>
                  </div>

                  {address.isDefault && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      <CheckCircle2 size={13} />
                      Default
                    </span>
                  )}
                </div>

                <div className="mt-4 flex-1 space-y-1 text-sm leading-6 text-secondary-text">
                  <p className="break-words">
                    {address.street}
                  </p>

                  <p>
                    {address.city}, {address.zip}
                  </p>

                  <p>{address.country}</p>
                </div>

                <div className="mt-5 flex justify-end border-t border-border pt-4">
                  <button
                    type="button"
                    onClick={() => setDeleteId(address.id)}
                    className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-red-600 hover:border-red-200 hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-100 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="address-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-background p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
              <h2
                id="address-title"
                className="text-lg font-semibold text-primary-text"
              >
                Add Shipping Address
              </h2>

              <button
                type="button"
                aria-label="Close"
                disabled={addMutation.isPending}
                onClick={() => {
                  reset();
                  setShowForm(false);
                }}
                className="flex size-9 items-center justify-center rounded-lg text-secondary-text hover:bg-surface"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit((data) =>
                addMutation.mutate(data)
              )}
              className="mt-5 space-y-4"
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-primary-text">
                  Address Type
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {(["Home", "Work", "Other"] as const).map(
                    (label) => (
                      <label
                        key={label}
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-border px-3 py-3 text-sm text-primary-text has-checked:border-primary has-checked:bg-primary/5"
                      >
                        <input
                          type="radio"
                          value={label}
                          {...register("label")}
                          className="accent-primary"
                        />

                        {label}
                      </label>
                    )
                  )}
                </div>
              </div>

              {fields.map((field) => (
                <div key={field.name}>
                  <label
                    htmlFor={field.name}
                    className="mb-2 block text-sm font-medium text-primary-text"
                  >
                    {field.label}
                  </label>

                  <input
                    id={field.name}
                    autoComplete={field.autoComplete}
                    placeholder={field.placeholder}
                    {...register(field.name, {
                      required: `${field.label} is required`,
                      validate: (value) =>
                        Boolean(value.trim()) ||
                        `${field.label} is required`,
                    })}
                    className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-primary-text outline-none focus:border-primary"
                  />

                  {errors[field.name] && (
                    <p className="mt-1.5 text-xs text-red-600">
                      {errors[field.name]?.message}
                    </p>
                  )}
                </div>
              ))}

              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface p-4 text-sm text-primary-text">
                <input
                  type="checkbox"
                  {...register("isDefault")}
                  className="size-4 accent-primary"
                />

                Set as default shipping address
              </label>

              <div className="grid grid-cols-2 gap-3 border-t border-border pt-5">
                <button
                  type="button"
                  disabled={addMutation.isPending}
                  onClick={() => {
                    reset();
                    setShowForm(false);
                  }}
                  className="rounded-lg border border-border px-4 py-3 text-sm font-medium text-primary-text"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={addMutation.isPending}
                  className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {addMutation.isPending && (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  )}

                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-address-title"
            className="w-full max-w-sm rounded-xl bg-background p-6 shadow-xl"
          >
            <div className="flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={23} />
            </div>

            <h2
              id="delete-address-title"
              className="mt-4 text-lg font-semibold text-primary-text"
            >
              Remove Address
            </h2>

            <p className="mt-2 text-sm leading-6 text-secondary-text">
              Are you sure you want to remove this saved address?
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setDeleteId(null)}
                className="rounded-lg border border-border px-4 py-3 text-sm font-medium text-primary-text"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteId)}
                className="flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
              >
                {deleteMutation.isPending && (
                  <Loader2 size={16} className="animate-spin" />
                )}

                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ShippingAddress;
