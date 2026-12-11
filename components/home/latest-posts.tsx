"use client";

import { Feather } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { PostCard, PostCardSkeleton } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import { POST_SUMMARY_COLUMNS } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabase } from "@/lib/supabase";
import type { PostSummary } from "@/lib/types";

export function LatestPosts() {
  const [posts, setPosts] = useState<PostSummary[] | null>(isSupabaseConfigured ? null : []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    getSupabase()
      .from("posts")
      .select(POST_SUMMARY_COLUMNS)
      .eq("visibility", "public")
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data, error }) => {
        if (error) console.error(error.message);
        setPosts((data as unknown as PostSummary[]) ?? []);
      });
  }, []);

  if (posts === null) {
    return (
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <PostCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <EmptyState
        icon={Feather}
        title="The first page is still blank"
        action={
          <Button asChild variant="accent">
            <Link href="/sign-up/">Write the first post</Link>
          </Button>
        }
      >
        No one has published here yet. Your words could be the first thing readers see.
      </EmptyState>
    );
  }

  const [first, ...rest] = posts;
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {first && <PostCard post={first} featured className="lg:col-span-2 lg:row-span-2 lg:p-9" />}
      {rest.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </div>
  );
}
