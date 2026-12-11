"use client";

import { CreditCard, LayoutDashboard, LogOut, PenLine, Settings, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { displayNameOf, useAuth } from "@/lib/auth-context";
import { initials } from "@/lib/utils";

export function Avatar({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-9 items-center justify-center rounded-full bg-accent-soft font-serif text-sm font-semibold text-accent ${className}`}
    >
      {initials(name)}
    </span>
  );
}

export function UserMenu() {
  const { user, profile, signOut } = useAuth();
  const router = useRouter();
  if (!user) return null;
  const name = displayNameOf(profile, user);

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out. See you soon.");
    router.replace("/");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="rounded-full outline-none ring-offset-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Open account menu"
      >
        <Avatar name={name} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="flex items-center gap-2 font-medium">
            <span className="truncate">{name}</span>
            {profile?.is_premium && <Badge variant="accent">Premium</Badge>}
          </span>
          <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/">
            <LayoutDashboard /> Dashboard
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/write/">
            <PenLine /> New post
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings/">
            <Settings /> Settings
          </Link>
        </DropdownMenuItem>
        {profile?.is_premium ? (
          <DropdownMenuItem asChild>
            <Link href="/billing/">
              <CreditCard /> Billing
            </Link>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem asChild>
            <Link href="/upgrade/">
              <Sparkles /> Upgrade to Premium
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleSignOut}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
