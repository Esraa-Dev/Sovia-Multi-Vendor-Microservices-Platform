"use client";

import React, { useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Package, ImagePlus, Trash2, Wand, X, Loader2 } from "lucide-react";
import Image from "next/image";

import ColorSelector from "@ecommerce/components/color-selector";
import CustomSpecifications from "@ecommerce/components/custom-specifications";
import CustomProperties from "@ecommerce/components/custom-properties";
import SizeSelector from "@ecommerce/components/size-selector";
import RichTextEditor from "@ecommerce/components/rich-text-editor";

import axiosInstance from "@/utils/axiosInstance";
import { enhancements } from "@/utils/AI.enhancements";

interface UploadedImage {
  fileId: string;
  file_url: string;
}
export interface FormValues {
  title: string;
  description: string;
  tags: string;
  warranty: string;
  slug: string;
  brand: string;
  colors: string[];
  category: string;
  subCategory: string;
  detailed_description: string;
  video_url: string;
  regular_price: number;
  sale_price: number;
  stock: number;
  cash_on_delivery: string;
  sizes: string[];
  discountCodes: string;
  images: ({ fileId: string; file_url: string } | null)[];
  custom_properties: Record<string, unknown>;
  custom_specifications: Record<string, unknown>;
}

const inputClass =
  "h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors placeholder:text-muted-text focus:border-primary disabled:cursor-not-allowed disabled:opacity-60";

const textareaClass =
  "w-full rounded-lg border border-border bg-background p-3.5 text-sm text-primary-text outline-none transition-colors placeholder:text-muted-text focus:border-primary";

const Field = ({
  label,
  name,
  error,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  children: React.ReactNode;
}) => (
  <div className="min-w-0 space-y-1.5">
    <label htmlFor={name} className="text-xs font-medium text-primary-text">
      {label}
    </label>
    {children}
    {error && <p className="text-xs text-red-500">{error}</p>}
  </div>
);

const Page = () => {

  const { register, control, watch, setValue, handleSubmit, formState: { errors } } =
    useForm<FormValues>();

  const [openImageModal, setOpenImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState("");
  const [activeEffect, setActiveEffect] = useState("");
  const [pictureUploadingLoader, setpictureUploadingLoader] = useState(false);
  const [images, setImages] = useState<(UploadedImage | null)[]>([null]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const router = useRouter();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      try {
        const res = await axiosInstance.get("/products/get-categories");
        console.log("Fetched categories:", res);
        return res.data;
      } catch (error) {
        console.log(error);
        throw error;
      }
    },
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });
  const categories = data?.categories || [];
  const subCategoriesData = data?.subCategories || {};


  const selectedCategory = watch("category");
  const regularPrice = watch("regular_price");

  const subcategories = useMemo(() => {
    return selectedCategory ? subCategoriesData[selectedCategory] || [] : [];
  }, [selectedCategory, subCategoriesData]);

  

  const onSubmit = async (formData: any) => {
    try {
      setLoading(true);
      await axiosInstance.post("/products/create-product", formData);
      toast.success("Product created successfully!");
      router.push("/all-products");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const convertFileToBase64 = (file: File) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleImageChange = async (file: File | null, index: number) => {
    if (!file) return;
    setpictureUploadingLoader(true);

    try {
      const fileName = await convertFileToBase64(file);
      const response = await axiosInstance.post(
        "/products/upload-product-image",
        { fileName }
      );

      const uploadedImage: UploadedImage = {
        fileId: response.data.fileId,
        file_url: response.data.file_url,
      };

      const updatedImages = [...images];
      updatedImages[index] = uploadedImage;

      if (index === images.length - 1 && updatedImages.length < 8) {
        updatedImages.push(null);
      }

      setImages(updatedImages);
      setValue("images", updatedImages);
    } catch (error) {
      console.log(error);
      toast.error("Failed to upload image");
    } finally {
      setpictureUploadingLoader(false);
    }
  };

  const handleRemoveImage = async (index: number) => {
    try {
      const updatedImages = [...images];
      const imageToDelete = updatedImages[index];

      if (imageToDelete && typeof imageToDelete === "object") {
        await axiosInstance.delete("/products/delete-product-image", {
          data: { fileId: imageToDelete.fileId },
        });
      }

      updatedImages.splice(index, 1);

      if (!updatedImages.includes(null) && updatedImages.length < 8) {
        updatedImages.push(null);
      }
      setImages(updatedImages);
      setValue("images", updatedImages);
    } catch (error) {
      console.log(error);
      toast.error("Failed to delete image");
    }
  };

  const applyTransformation = async (transformation: string) => {
    if (!selectedImage || processing) return;
    setProcessing(true);
    setActiveEffect(transformation);

    try {
      const transformedUrl = `${selectedImage}?tr=${transformation}`;
      setSelectedImage(transformedUrl);
    } catch (error) {
      console.log(error);
    } finally {
      setProcessing(false);
    }
  };

  const handleSaveDraft = () => {
    toast.success("Draft Saved");
  };


  return (
    <section className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-primary-text">
            Create Product
          </h1>
          <p className="mt-1 text-sm text-secondary-text">
            Add a new product to your store with pricing, stock, and media.
          </p>
        </div>

        <span className="flex h-10 items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-3 text-xs font-medium text-primary">
          <Package size={15} />
          <span>Seller Products</span>
        </span>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3"
      >
        <div className="min-w-0 space-y-6 rounded-xl border border-border bg-background p-5 sm:p-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Product Title *" name="title" error={errors.title?.message}>
              <input
                id="title"
                placeholder="Enter product title"
                className={inputClass}
                {...register("title", { required: "Title is required" })}
              />
            </Field>

            <Field label="Slug *" name="slug" error={errors.slug?.message}>
              <input
                id="slug"
                placeholder="product-slug"
                className={inputClass}
                {...register("slug", {
                  required: "Slug is required!",
                  pattern: {
                    value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
                    message: "Invalid slug format! Use lowercase letters, numbers, and hyphens.",
                  },
                  minLength: { value: 3, message: "Slug must be at least 3 characters long." },
                  maxLength: { value: 50, message: "Slug cannot be longer than 50 characters." },
                })}
              />
            </Field>
          </div>

          <Field label="Short Description * (Max 150 words)" name="description" error={errors.description?.message}>
            <textarea
              id="description"
              rows={3}
              placeholder="Enter product description for quick view"
              className={textareaClass}
              {...register("description", {
                required: "Description is required",
                validate: (value) => {
                  const wordCount = value.trim().split(/\s+/).length;
                  return wordCount <= 150 || `Description cannot exceed 150 words (Current: ${wordCount})`;
                },
              })}
            />
          </Field>

          <Field label="Detailed Description *" name="detailed_description" error={errors.detailed_description?.message}>
            <Controller
              name="detailed_description"
              control={control}
              rules={{ required: "Detailed description is required!" }}
              render={({ field }) => (
                <RichTextEditor
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Regular Price ($)" name="regular_price" error={errors.regular_price?.message}>
              <input
                id="regular_price"
                type="number"
                step="0.01"
                min="1"
                placeholder="100"
                className={inputClass}
                {...register("regular_price", {
                  valueAsNumber: true,
                  min: { value: 1, message: "Price must be at least 1" },
                  validate: (value) => !isNaN(value) || "Only numbers are allowed",
                })}
              />
            </Field>

            <Field label="Sale Price ($)" name="sale_price" error={errors.sale_price?.message}>
              <input
                id="sale_price"
                type="number"
                step="0.01"
                min="1"
                placeholder="75"
                className={inputClass}
                {...register("sale_price", {
                  valueAsNumber: true,
                  min: { value: 1, message: "Price must be at least 1" },
                  validate: (value) => {
                    if (isNaN(value)) return "Only numbers are allowed";
                    if (regularPrice && value >= regularPrice) {
                      return "Sale price must be less than Regular price";
                    }
                    return true;
                  },
                })}
              />
            </Field>

            <Field label="Stock *" name="stock" error={errors.stock?.message}>
              <input
                id="stock"
                type="number"
                min="1"
                max="1000"
                step="1"
                placeholder="100"
                className={inputClass}
                {...register("stock", {
                  required: "Stock is required!",
                  valueAsNumber: true,
                  min: { value: 1, message: "Stock must be at least 1" },
                  max: { value: 1000, message: "Stock cannot exceed 1,000" },
                  validate: (value) => {
                    if (isNaN(value)) return "Only numbers are allowed!";
                    if (!Number.isInteger(value)) return "Stock must be a whole number!";
                    return true;
                  },
                })}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Warranty *" name="warranty" error={errors.warranty?.message}>
              <input
                id="warranty"
                placeholder="1 Year / No Warranty"
                className={inputClass}
                {...register("warranty", { required: "Warranty details are required" })}
              />
            </Field>

            <Field label="Video URL" name="video_url" error={errors.video_url?.message}>
              <input
                id="video_url"
                type="url"
                placeholder="https://www.youtube.com/embed/xyz123"
                className={inputClass}
                {...register("video_url", {
                  pattern: {
                    value: /^https:\/\/(www\.)?youtube\.com\/embed\/[a-zA-Z0-9_-]+$/,
                    message: "Invalid YouTube embed URL! Format: https://www.youtube.com/embed/...",
                  },
                })}
              />
            </Field>
          </div>

          <div className="space-y-5 border-t border-border pt-5">
            <h2 className="text-sm font-semibold text-primary-text">Product Variants</h2>
            <ColorSelector control={control} errors={errors} />
            <SizeSelector control={control} errors={errors} />
          </div>

          <div className="space-y-5 border-t border-border pt-5">
            <CustomSpecifications control={control} errors={errors} />
            <CustomProperties control={control} errors={errors} />
          </div>
        </div>

        <div className="min-w-0 space-y-6 rounded-xl border border-border bg-background p-5 sm:p-6">
          <Field label="Category *" name="category" error={errors.category?.message}>
            {isLoading ? (
              <div className="flex h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-xs text-secondary-text">
                <Loader2 size={16} className="animate-spin text-primary" />
                Loading categories...
              </div>
            ) : isError ? (
              <p className="text-xs text-red-500">Failed to load categories</p>
            ) : (
              <Controller
                name="category"
                control={control}
                rules={{ required: "Category is required" }}
                render={({ field }) => (
                  <select
                    {...field}
                    id="category"
                    className={inputClass}
                  >
                    <option value="">Select category</option>
                    {categories.map((category: string) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                )}
              />
            )}
          </Field>

          <Field label="Subcategory *" name="subCategory" error={errors.subCategory?.message}>
            <Controller
              name="subCategory"
              control={control}
              rules={{ required: "subCategory is required" }}
              render={({ field }) => (
                <select
                  {...field}
                  id="subCategory"
                  disabled={!selectedCategory}
                  className={inputClass}
                >
                  <option value="">Select subcategory</option>
                  {subcategories.map((sub: string) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              )}
            />
          </Field>

          <Field label="Brand" name="brand" error={errors.brand?.message}>
            <input
              id="brand"
              placeholder="Optional brand name"
              className={inputClass}
              {...register("brand")}
            />
          </Field>

          <Field label="Tags * (comma separated)" name="tags" error={errors.tags?.message}>
            <input
              id="tags"
              placeholder="apple, flagship"
              className={inputClass}
              {...register("tags", { required: "Separate related tags with a comma" })}
            />
          </Field>

          <Field label="Cash On Delivery *" name="cash_on_delivery" error={errors.cash_on_delivery?.message}>
            <select
              id="cash_on_delivery"
              className={inputClass}
              {...register("cash_on_delivery", {
                required: "Cash on delivery setting is required",
              })}
            >
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </Field>

          <Field label="Discount Codes (Optional)" name="discountCodes" error={errors.discountCodes?.message}>
            <input
              id="discountCodes"
              placeholder="Enter discount code"
              className={inputClass}
              {...register("discountCodes")}
            />
          </Field>

          <div className="space-y-2.5">
            <span className="block text-xs font-medium text-primary-text">
              Product Images *
            </span>
            {images.some((image) => image === null) && (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface p-5 text-center transition-colors hover:border-primary focus-within:border-primary">
                {pictureUploadingLoader ? (
                  <Loader2 size={20} className="animate-spin text-primary" />
                ) : (
                  <ImagePlus size={20} className="text-primary" />
                )}
                <span className="text-xs font-medium text-primary-text">
                  {pictureUploadingLoader ? "Uploading..." : "Upload product image"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={pictureUploadingLoader || loading}
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    const index = images.findIndex((image) => image === null);
                    if (file && index !== -1) void handleImageChange(file, index);
                    event.target.value = "";
                  }}
                />
              </label>
            )}

            {images.some(Boolean) && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {images.map((image, index) =>
                  image ? (
                    <div
                      key={image.fileId}
                      className="relative aspect-square overflow-hidden rounded-lg border border-border bg-surface"
                    >
                      <Image
                        src={image.file_url}
                        alt={`Product image ${index + 1}`}
                        fill
                        sizes="120px"
                        className="object-cover"
                        unoptimized
                      />
                      <div className="absolute right-1.5 top-1.5 flex gap-1">
                        <button
                          type="button"
                          aria-label="Enhance image"
                          onClick={() => {
                            setSelectedImage(image.file_url);
                            setActiveEffect("");
                            setOpenImageModal(true);
                          }}
                          className="flex size-7 items-center justify-center rounded-md border border-border bg-background/90 text-primary-text transition-colors hover:border-primary hover:text-primary"
                        >
                          <Wand size={13} />
                        </button>
                        <button
                          type="button"
                          aria-label="Remove image"
                          disabled={pictureUploadingLoader || loading}
                          onClick={() => void handleRemoveImage(index)}
                          className="flex size-7 items-center justify-center rounded-md border border-border bg-background/90 text-primary-text transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ) : null,
                )}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <button
              type="submit"
              disabled={loading || pictureUploadingLoader}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              <span>{loading ? "Creating..." : "Create Product"}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveDraft}
              className="flex h-11 w-full items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary-text transition-colors hover:border-primary"
            >
              Save Draft
            </button>
          </div>
        </div>
      </form>

      {openImageModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-background border border-border p-5 sm:p-6 rounded-xl w-full max-w-md text-primary-text shadow-xl relative">
            <div className="flex justify-between items-center pb-3 mb-4 border-b border-border">
              <h2 className="text-base sm:text-lg font-bold text-primary-text">
                Enhance Product Image
              </h2>
              <button
                type="button"
                onClick={() => setOpenImageModal(false)}
                className="text-muted-text hover:text-primary-text transition-colors p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative w-full h-56 sm:h-64 bg-surface rounded-xl overflow-hidden border border-border">
              {selectedImage && (
                <Image
                  src={selectedImage}
                  alt="product-image"
                  fill
                  style={{ objectFit: "contain" }}
                />
              )}
            </div>

            {selectedImage && (
              <div className="mt-4 space-y-3">
                <h3 className="text-secondary-text text-[10px] font-bold uppercase tracking-wider">
                  AI Enhancements
                </h3>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {enhancements?.map(({ label, effect }) => (
                    <button
                      key={effect}
                      type="button"
                      className={`p-2.5 rounded-lg text-xs font-medium flex items-center gap-2 transition-all ${
                        activeEffect === effect
                          ? "bg-primary text-white shadow-sm"
                          : "bg-surface hover:bg-surface text-primary-text"
                      }`}
                      onClick={() => applyTransformation(effect)}
                      disabled={processing}
                    >
                      <Wand size={14} className="shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default Page;
