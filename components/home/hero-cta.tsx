"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

export function HeroCta() {
  const { user } = useAuth();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button asChild size="lg" variant="accent">
        <Link href={user ? "/write/" : "/sign-up/"}>
          {user ? "Write a new post" : "Start writing — it’s free"} <ArrowRight />
        </Link>
      </Button>
      <Button asChild size="lg" variant="ghost">
        <Link href="/explore/">Read the latest</Link>
      </Button>
    </div>
  );
}
