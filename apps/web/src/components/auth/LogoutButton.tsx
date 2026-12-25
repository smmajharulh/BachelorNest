"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export function LogoutButton({ className, label = "Log out" }: { className?: string; label?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={cn("flex w-full items-center gap-2", className)}
      onClick={async () => {
        await api("/auth/logout", { method: "POST" }).catch(() => {});
        router.push("/");
        router.refresh();
      }}
    >
      <LogOut className="size-4" aria-hidden />
      {label}
    </button>
  );
}
