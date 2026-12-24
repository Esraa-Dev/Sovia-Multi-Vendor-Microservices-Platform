
"use client";

import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  AlertTriangle,
  Loader2,
  Trash2,
  X,
} from "lucide-react";

interface DeleteConfirmationModalProps {
  product: {
    id: string;
    title: string;
  };
  onClose: () => void;
  onConfirm: (
    id: string
  ) => void | Promise<void>;
}

const DeleteConfirmationModal = ({
  product,
  onClose,
  onConfirm,
}: DeleteConfirmationModalProps) => {
  const [isDeleting, setIsDeleting] =
    useState(false);

  const [error, setError] = useState("");

  const deleteLock = useRef(false);

  const cancelRef =
    useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();

    const handleEscape = (
      event: KeyboardEvent
    ) => {
      if (
        event.key === "Escape" &&
        !deleteLock.current
      ) {
        onClose();
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [onClose]);

  const handleConfirm = async () => {
    if (deleteLock.current) return;

    deleteLock.current = true;
    setIsDeleting(true);
    setError("");

    try {
      await onConfirm(product.id);
    } catch {
      setError(
        "Unable to delete product. Please try again."
      );
    } finally {
      deleteLock.current = false;
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !isDeleting
        ) {
          onClose();
        }
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-product-title"
        aria-describedby="delete-product-description"
        className="relative w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-xl"
      >
        <button
          type="button"
          aria-label="Close dialog"
          disabled={isDeleting}
          onClick={onClose}
          className="absolute right-4 top-4 flex size-8 items-center justify-center rounded-lg text-secondary-text transition hover:bg-surface disabled:opacity-50"
        >
          <X size={19} />
        </button>

        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <Trash2 size={24} />
        </div>

        <h2
          id="delete-product-title"
          className="text-xl font-semibold tracking-tight text-primary-text"
        >
          Delete Product
        </h2>

        <p
          id="delete-product-description"
          className="mt-2 text-sm leading-6 text-secondary-text"
        >
          Are you sure you want to delete this
          product?
        </p>

        <div className="mt-4 rounded-lg border border-border bg-surface p-4">
          <p className="text-xs text-secondary-text">
            Selected product
          </p>

          <p className="mt-1 break-words text-sm font-semibold text-primary-text">
            {product.title}
          </p>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-red-600">
          <AlertTriangle
            size={17}
            className="mt-0.5 shrink-0"
          />

          <p className="text-xs leading-5">
            This product may no longer be
            available to customers after deletion.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 text-xs text-red-600"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-primary-text transition hover:bg-surface disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isDeleting}
            onClick={handleConfirm}
            className="flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting ? (
              <Loader2
                size={16}
                className="animate-spin"
              />
            ) : (
              <Trash2 size={16} />
            )}

            {isDeleting
              ? "Deleting..."
              : "Delete Product"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmationModal;
