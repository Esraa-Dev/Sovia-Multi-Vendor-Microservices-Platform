"use client";

import TopHeader from "./TopHeader";
import MainNav from "./MainNav";
import { useUser } from "@/hooks/useUser";

export default function Header() {
  const { user, isLoading } = useUser();

  return (
    <header className="relative z-40 w-full bg-background">
      <TopHeader
        user={user}
        isLoading={isLoading}
      />

      <MainNav
        user={user}
        isLoading={isLoading}
      />
    </header>
  );
}