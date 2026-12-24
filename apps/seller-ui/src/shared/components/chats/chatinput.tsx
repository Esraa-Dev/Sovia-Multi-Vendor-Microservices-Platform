
"use client";

import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import dynamic from "next/dynamic";
import { isAxiosError } from "axios";

import {
  Smile,
  ImagePlus,
  Send,
  X,
  Loader2,
  AlertCircle,
} from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";

const EmojiPicker = dynamic(
  () =>
    import("emoji-picker-react").then(
      (mod) => mod.default
    ),
  { ssr: false }
);

interface ChatInputProps {
  onSendMessage: (e?: React.FormEvent) => void;
  message: string;
  setMessage: React.Dispatch<
    React.SetStateAction<string>
  >;
  attachments?: string[];
  setAttachments?: React.Dispatch<
    React.SetStateAction<string[]>
  >;
}

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

const convertToBase64 = (
  file: File
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Unable to read image."));
      }
    };

    reader.onerror = () => {
      reject(new Error("Unable to read image."));
    };

    reader.onabort = () => {
      reject(new Error("Image reading cancelled."));
    };

    reader.readAsDataURL(file);
  });
};

export default function ChatInput({
  onSendMessage,
  message,
  setMessage,
  attachments = [],
  setAttachments,
}: ChatInputProps) {
  const [showEmoji, setShowEmoji] =
    useState(false);

  const [isUploading, setIsUploading] =
    useState(false);

  const [uploadError, setUploadError] =
    useState("");

  const pickerContainerRef =
    useRef<HTMLDivElement>(null);

  const inputRef =
    useRef<HTMLTextAreaElement>(null);

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const uploadLock = useRef(false);

  const canSend =
    !isUploading &&
    (message.trim().length > 0 ||
      attachments.length > 0);

  useEffect(() => {
    if (!showEmoji) return;

    const handleOutsideClick = (
      event: MouseEvent
    ) => {
      if (
        pickerContainerRef.current &&
        !pickerContainerRef.current.contains(
          event.target as Node
        )
      ) {
        setShowEmoji(false);
      }
    };

    const handleEscape = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        setShowEmoji(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [showEmoji]);

  useEffect(() => {
    const input = inputRef.current;

    if (!input) return;

    input.style.height = "auto";

    input.style.height = `${Math.min(
      input.scrollHeight,
      120
    )}px`;
  }, [message]);

  const handleEmojiClick = (
    emojiData: { emoji: string }
  ) => {
    setMessage((previous) =>
      `${previous}${emojiData.emoji}`.slice(
        0,
        4000
      )
    );

    setShowEmoji(false);

    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (
      !file ||
      !setAttachments ||
      uploadLock.current
    ) {
      return;
    }

    setUploadError("");

    if (
      attachments.length >= MAX_ATTACHMENTS
    ) {
      setUploadError(
        "You can attach up to 5 images."
      );

      return;
    }

    if (
      !allowedImageTypes.includes(file.type)
    ) {
      setUploadError(
        "Please select a JPG, PNG, WEBP or GIF image."
      );

      return;
    }

    if (
      file.size === 0 ||
      file.size > MAX_IMAGE_SIZE
    ) {
      setUploadError(
        "Image size must be between 1 byte and 5 MB."
      );

      return;
    }

    uploadLock.current = true;
    setIsUploading(true);

    try {
      const base64Image =
        await convertToBase64(file);

      const response =
        await axiosInstance.post(
          "/chatting/upload-attachment",
          {
            file: base64Image,
          },
          {
            headers: {
              "Content-Type": "application/json",
            },

            timeout: 60000,
          }
        );

      const uploadedUrl =
        response.data?.url;

      if (
        !response.data?.success ||
        typeof uploadedUrl !== "string" ||
        !/^https:\/\//i.test(uploadedUrl)
      ) {
        throw new Error(
          "The server returned an invalid image URL."
        );
      }

      setAttachments((previous) =>
        previous.length < MAX_ATTACHMENTS
          ? [...previous, uploadedUrl]
          : previous
      );

      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } catch (error) {
      if (isAxiosError(error)) {
        const serverMessage =
          error.response?.data?.message;

        setUploadError(
          typeof serverMessage === "string"
            ? serverMessage
            : error.message ||
                "Unable to upload image."
        );
      } else {
        setUploadError(
          error instanceof Error
            ? error.message
            : "Unable to upload image."
        );
      }
    } finally {
      uploadLock.current = false;
      setIsUploading(false);
    }
  };

  const handleRemoveAttachment = (
    indexToRemove: number
  ) => {
    if (isUploading) return;

    setAttachments?.((previous) =>
      previous.filter(
        (_, index) => index !== indexToRemove
      )
    );
  };

  const handleSubmit = (
    event?: React.FormEvent
  ) => {
    event?.preventDefault();

    if (!canSend || uploadLock.current) {
      return;
    }

    setShowEmoji(false);
    setUploadError("");

    onSendMessage(event);
  };

  return (
    <div
      ref={pickerContainerRef}
      className="relative space-y-3"
    >
      {showEmoji && (
        <div className="absolute bottom-full left-0 z-50 mb-3 max-w-full overflow-hidden rounded-xl border border-border bg-background shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="text-sm font-semibold text-primary-text">
              Choose Emoji
            </span>

            <button
              type="button"
              aria-label="Close emoji picker"
              onClick={() => setShowEmoji(false)}
              className="flex size-7 items-center justify-center rounded-lg text-secondary-text transition hover:bg-surface"
            >
              <X size={17} />
            </button>
          </div>

          <EmojiPicker
            width={300}
            height={350}
            onEmojiClick={handleEmojiClick}
          />
        </div>
      )}

      {uploadError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-600"
        >
          <AlertCircle
            size={16}
            className="shrink-0"
          />

          <p className="flex-1 break-words leading-5">
            {uploadError}
          </p>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setUploadError("")}
            className="shrink-0"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {(attachments.length > 0 ||
        isUploading) && (
        <div className="flex flex-wrap gap-3 rounded-xl border border-border bg-surface p-3">
          {attachments.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="relative size-20 rounded-lg border border-border bg-background"
            >
              <img
                src={url}
                alt={`Attachment ${index + 1}`}
                className="size-full rounded-lg object-cover"
              />

              <button
                type="button"
                disabled={isUploading}
                aria-label={`Remove attachment ${index + 1}`}
                onClick={() =>
                  handleRemoveAttachment(index)
                }
                className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full border border-border bg-background text-primary-text shadow-sm transition hover:text-red-600 disabled:opacity-50"
              >
                <X size={14} />
              </button>
            </div>
          ))}

          {isUploading && (
            <div className="flex size-20 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 text-primary">
              <Loader2
                size={22}
                className="animate-spin"
              />

              <span className="text-[10px]">
                Uploading
              </span>
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 rounded-xl border border-border bg-surface p-2 transition focus-within:border-primary/50"
      >
        {setAttachments && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageUpload}
              disabled={isUploading}
              className="hidden"
            />

            <button
              type="button"
              title="Attach image"
              aria-label="Attach image"
              disabled={
                isUploading ||
                attachments.length >= MAX_ATTACHMENTS
              }
              onClick={() =>
                fileInputRef.current?.click()
              }
              className="flex size-10 shrink-0 items-center justify-center rounded-lg text-secondary-text transition hover:bg-primary/10 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isUploading ? (
                <Loader2
                  size={19}
                  className="animate-spin text-primary"
                />
              ) : (
                <ImagePlus size={21} />
              )}
            </button>
          </>
        )}

        <button
          type="button"
          title="Add emoji"
          aria-label="Add emoji"
          aria-expanded={showEmoji}
          onClick={() =>
            setShowEmoji(
              (previous) => !previous
            )
          }
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg transition ${
            showEmoji
              ? "bg-primary/10 text-primary"
              : "text-secondary-text hover:bg-primary/10 hover:text-primary"
          }`}
        >
          <Smile size={21} />
        </button>

        <textarea
          ref={inputRef}
          rows={1}
          value={message}
          maxLength={4000}
          aria-label="Message"
          onChange={(event) =>
            setMessage(event.target.value)
          }
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              handleSubmit();
            }
          }}
          placeholder="Type your message..."
          className="min-h-10 min-w-0 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm leading-5 text-primary-text outline-none placeholder:text-muted-text"
        />

        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
        >
          {isUploading ? (
            <Loader2
              size={17}
              className="animate-spin"
            />
          ) : (
            <>
              <span className="hidden sm:inline">
                Send
              </span>

              <Send size={17} />
            </>
          )}
        </button>
      </form>

      <div className="flex items-center justify-between gap-2 px-1">
        <span className="hidden text-[10px] text-muted-text sm:inline">
          Enter to send · Shift + Enter for a new line
        </span>

        {setAttachments && (
          <span className="ml-auto text-[10px] text-muted-text">
            {attachments.length}/{MAX_ATTACHMENTS} images
          </span>
        )}
      </div>
    </div>
  );
}
