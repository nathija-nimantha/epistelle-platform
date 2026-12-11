"use client";

import { CreditCard, FileText, Settings, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

export function AccountNav() {
  const pathname = usePathname();
  const { profile } = useAuth();
  const items = [
    { href: "/dashboard/", label: "Posts", icon: FileText },
    { href: "/settings/", label: "Settings", icon: Settings },
    profile?.is_premium
      ? { href: "/billing/", label: "Billing", icon: CreditCard }
      : { href: "/upgrade/", label: "Upgrade", icon: Sparkles },
  ];
  return (
    <nav aria-label="Account" className="-mx-1 mb-10 flex gap-1 overflow-x-auto border-b border-border">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname === href.replace(/\/$/, "");
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative inline-flex items-center gap-2 px-3 pb-3 pt-1 text-sm text-muted-foreground transition-colors hover:text-foreground",
              active &&
                "text-foreground after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-accent",
            )}
          >
            <Icon className="size-4" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
