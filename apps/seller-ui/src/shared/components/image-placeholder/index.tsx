
"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import {
  ImagePlus,
  Loader2,
  WandSparkles,
  X,
} from "lucide-react";

interface ImagePlaceholderProps {
  size: string;
  small?: boolean;
  onImageChange: (
    file: File | null,
    index: number
  ) => void;
  onRemove?: (index: number) => void;
  index?: any;
  setOpenImageModal: (value: boolean) => void;
  setSelectedImage: (value: string) => void;
  pictureUploadingLoader: boolean;
}

const ImagePlaceholder = ({
  size,
  small = false,
  onImageChange,
  onRemove,
  index = null,
  setOpenImageModal,
  setSelectedImage,
  pictureUploadingLoader,
}: ImagePlaceholderProps) => {
  const inputRef =
    useRef<HTMLInputElement>(null);

  const [image, setImage] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  const [isReading, setIsReading] =
    useState(false);

  const isBusy =
    isReading || pictureUploadingLoader;

  const handleImageChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || isBusy) return;

    setError("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError(
        "Please select a JPG, PNG or WEBP image."
      );

      return;
    }

    if (
      file.size === 0 ||
      file.size > 5 * 1024 * 1024
    ) {
      setError(
        "Image size must not exceed 5 MB."
      );

      return;
    }

    setIsReading(true);

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImage(reader.result);
        onImageChange(file, index);
      } else {
        setError("Unable to preview image.");
      }

      setIsReading(false);
    };

    reader.onerror = () => {
      setError("Unable to read image.");
      setIsReading(false);
    };

    reader.onabort = () => {
      setIsReading(false);
    };

    reader.readAsDataURL(file);
  };

  const handleRemove = () => {
    if (isBusy) return;

    if (onRemove) {
      onRemove(index);
    } else {
      onImageChange(null, index);
    }

    setImage(null);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleEnhancement = () => {
    if (!image || isBusy) return;

    setSelectedImage(image);
    setOpenImageModal(true);
  };

  return (
    <div className="w-full space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleImageChange}
        disabled={isBusy}
        className="hidden"
      />

      <div
        className={`group relative w-full overflow-hidden rounded-xl border bg-surface transition ${
          small
            ? "aspect-square"
            : "aspect-[765/850]"
        } ${
          image
            ? "border-border"
            : "border-dashed border-border hover:border-primary"
        }`}
      >
        {image ? (
          <>
            <Image
              src={image}
              alt="Product image preview"
              fill
              unoptimized
              sizes={
                small
                  ? "180px"
                  : "(max-width: 768px) 100vw, 400px"
              }
              className="object-contain"
            />

            <div className="absolute right-2 top-2 flex items-center gap-2">
              <button
                type="button"
                title="Enhance image"
                aria-label="Enhance image"
                disabled={isBusy}
                onClick={handleEnhancement}
                className="flex size-8 items-center justify-center rounded-lg border border-border bg-background text-primary shadow-sm transition hover:bg-primary hover:text-white disabled:opacity-50"
              >
                <WandSparkles size={16} />
              </button>

              <button
                type="button"
                title="Remove image"
                aria-label="Remove image"
                disabled={isBusy}
                onClick={handleRemove}
                className="flex size-8 items-center justify-center rounded-lg border border-border bg-background text-red-600 shadow-sm transition hover:bg-red-50 disabled:opacity-50"
              >
                <X size={17} />
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() =>
              inputRef.current?.click()
            }
            className="flex size-full flex-col items-center justify-center gap-3 p-3 text-center disabled:cursor-not-allowed"
          >
            <div
              className={`flex items-center justify-center rounded-xl bg-primary/10 text-primary ${
                small ? "size-10" : "size-14"
              }`}
            >
              <ImagePlus
                size={small ? 21 : 28}
              />
            </div>

            <div className="space-y-1">
              <p
                className={`font-medium text-primary-text ${
                  small ? "text-xs" : "text-sm"
                }`}
              >
                Upload Image
              </p>

              <p className="text-[11px] text-secondary-text">
                {size} px
              </p>

              {!small && (
                <p className="text-xs text-muted-text">
                  JPG, PNG or WEBP · Max 5 MB
                </p>
              )}
            </div>
          </button>
        )}

        {isBusy && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/80 backdrop-blur-sm">
            <Loader2
              size={small ? 22 : 28}
              className="animate-spin text-primary"
            />

            <span className="text-xs font-medium text-primary-text">
              Uploading...
            </span>
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="text-xs text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
};

export default ImagePlaceholder;
