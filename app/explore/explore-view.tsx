"use client";

import { Search, SearchX } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PostCard, PostCardSkeleton } from "@/components/post-card";
import { SetupNotice } from "@/components/setup-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { POST_SUMMARY_COLUMNS } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabase } from "@/lib/supabase";
import type { PostSummary } from "@/lib/types";
import { escapeLike, friendlyError } from "@/lib/utils";

const PAGE_SIZE = 12;

type Result = { term: string; posts: PostSummary[]; hasMore: boolean; error: string };

async function fetchPage(offset: number, term: string) {
  let q = getSupabase()
    .from("posts")
    .select(POST_SUMMARY_COLUMNS)
    .eq("visibility", "public")
    .order("created_at", { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);
  if (term) q = q.ilike("title", `%${escapeLike(term)}%`);
  const { data, error } = await q;
  if (error) throw error;
  return (data as unknown as PostSummary[]) ?? [];
}

export function ExploreView() {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim().slice(0, 100)), 250);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    fetchPage(0, debounced)
      .then((rows) => active && setResult({ term: debounced, posts: rows, hasMore: rows.length === PAGE_SIZE, error: "" }))
      .catch(
        (e) =>
          active &&
          setResult({ term: debounced, posts: [], hasMore: false, error: friendlyError(e, "Couldn’t load posts.") }),
      );
    return () => {
      active = false;
    };
  }, [debounced]);

  // Results for an older search term are treated as "still loading".
  const loading = !result || result.term !== debounced;
  const posts = result?.posts ?? [];
  const error = result?.error ?? "";
  const hasMore = !!result?.hasMore;

  const loadMore = async () => {
    if (!result) return;
    setLoadingMore(true);
    try {
      const rows = await fetchPage(result.posts.length, result.term);
      setResult((prev) =>
        prev && prev.term === result.term
          ? { ...prev, posts: [...prev.posts, ...rows], hasMore: rows.length === PAGE_SIZE }
          : prev,
      );
    } catch (e) {
      setResult((prev) => prev && { ...prev, error: friendlyError(e, "Couldn’t load more posts.") });
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
      <PageHeader
        eyebrow="Explore"
        title="Stories worth your time"
        description="Essays, notes and letters published by the Epistelle community."
      />

      <div className="relative mt-10 max-w-xl">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title…"
          aria-label="Search posts by title"
          className="h-12 rounded-full pl-11"
          maxLength={100}
        />
      </div>

      <div className="mt-10">
        {!isSupabaseConfigured ? (
          <SetupNotice />
        ) : loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <PostCardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : posts.length === 0 ? (
          <EmptyState icon={SearchX} title={debounced ? "No matching posts" : "Nothing published yet"}>
            {debounced ? `We couldn’t find any posts titled “${debounced}”.` : "Check back soon — or write the first one."}
          </EmptyState>
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
            {hasMore && (
              <div className="mt-12 flex justify-center">
                <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? "Loading…" : "Load more"}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
