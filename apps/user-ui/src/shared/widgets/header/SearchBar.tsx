"use client";

import { Search, ChevronDown } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import axiosInstance from "@/utils/axiosInstance";

type SearchBarProps = {
  mobile?: boolean;
};

type CategoriesResponse = {
  categories?: string[];
};

export default function SearchBar({
  mobile = false,
}: SearchBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [value, setValue] = useState(
    searchParams.get("q") ?? "",
  );

  const [category, setCategory] = useState(
    searchParams.get("category") ?? "",
  );

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["header-category-names"],

    queryFn: async () => {
      const res = await axiosInstance.get<CategoriesResponse>(
        "/products/get-categories",
      );

      return res.data?.categories ?? [];
    },

    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    setValue(searchParams.get("q") ?? "");
    setCategory(searchParams.get("category") ?? "");
  }, [searchParams]);

  const handleSearch = (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const params = new URLSearchParams();

    if (value.trim()) {
      params.set("q", value.trim());
    }

    if (category) {
      params.set("category", category);
    }

    const query = params.toString();

    router.push(
      query ? `/products?${query}` : "/products",
    );
  };

  return (
    <form
      role="search"
      onSubmit={handleSearch}
      className={`w-full items-center overflow-hidden border border-border bg-background transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 ${
        mobile
          ? "flex h-11 rounded-lg"
          : "hidden h-12 max-w-xl flex-1 rounded-full lg:flex"
      }`}
    >
      <Search
        size={19}
        className="ml-4 shrink-0 text-secondary-text"
      />

      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search products, brands..."
        aria-label="Search products"
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-primary-text outline-none placeholder:text-secondary-text"
      />

      <div className="relative flex h-full items-center border-l border-border">
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          disabled={isLoading}
          aria-label="Select category"
          className={`h-full cursor-pointer appearance-none bg-transparent pl-3 pr-7 text-secondary-text outline-none ${
            mobile
              ? "max-w-24 text-xs"
              : "max-w-40 text-sm"
          }`}
        >
          <option value="">
            {mobile ? "All" : "All Categories"}
          </option>

          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <ChevronDown
          size={14}
          className="pointer-events-none absolute right-2 text-secondary-text"
        />
      </div>

      <button
        type="submit"
        aria-label="Search"
        className="flex h-full w-12 shrink-0 cursor-pointer items-center justify-center bg-primary text-white transition hover:brightness-95 sm:w-14"
      >
        <Search size={20} />
      </button>
    </form>
  );
}