"use client";

import { ArrowLeft, FileQuestion, Link2, Lock, PenLine } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/empty-state";
import { PageLoader } from "@/components/page-loader";
import { PostContent } from "@/components/post-content";
import { SetupNotice } from "@/components/setup-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/user-menu";
import { useAuth } from "@/lib/auth-context";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabase } from "@/lib/supabase";
import type { PostWithAuthor } from "@/lib/types";
import { formatDate, htmlToText, isUuid, readingTime } from "@/lib/utils";

type Loaded = { key: string; post: PostWithAuthor | null };

export function PostReader() {
  const id = useSearchParams().get("id");
  const { user, loading: authLoading } = useAuth();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  // Re-fetch when auth resolves so authors can read their own private posts.
  const key = `${id}:${user?.id ?? "anon"}`;
  const validId = isUuid(id);

  useEffect(() => {
    if (!isSupabaseConfigured || authLoading || !validId) return;
    let active = true;
    getSupabase()
      .from("posts")
      .select("*, author:profiles(display_name, is_premium)")
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (active) setLoaded({ key, post: error || !data ? null : (data as unknown as PostWithAuthor) });
      });
    return () => {
      active = false;
    };
  }, [id, validId, key, authLoading]);

  const state: { status: "loading" } | { status: "missing" } | { status: "ready"; post: PostWithAuthor } = !validId
    ? { status: "missing" }
    : authLoading || loaded?.key !== key
      ? { status: "loading" }
      : loaded.post
        ? { status: "ready", post: loaded.post }
        : { status: "missing" };

  const post = state.status === "ready" ? state.post : null;
  const minutes = useMemo(() => (post ? readingTime(htmlToText(post.content)) : ""), [post]);

  useEffect(() => {
    if (post) document.title = `${post.title} · Epistelle`;
  }, [post]);

  if (!isSupabaseConfigured) return <SetupNotice />;
  if (state.status === "loading") return <PageLoader label="Opening the letter…" />;
  if (!post) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-24">
        <EmptyState
          icon={FileQuestion}
          title="Post not found"
          action={
            <Button asChild variant="outline">
              <Link href="/explore/">Browse posts</Link>
            </Button>
          }
        >
          This post doesn’t exist, was deleted, or is private.
        </EmptyState>
      </div>
    );
  }

  const isOwner = user?.id === post.author_id;
  const author = post.author?.display_name || "Anonymous writer";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Couldn’t copy the link");
    }
  };

  return (
    <article className="mx-auto w-full max-w-[720px] px-5 pb-24 pt-10 sm:px-8 animate-fade-up">
      <div className="mb-12 flex items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link href={isOwner ? "/dashboard/" : "/explore/"}>
            <ArrowLeft /> {isOwner ? "Dashboard" : "Explore"}
          </Link>
        </Button>
        <div className="flex items-center gap-1.5">
          {post.visibility === "public" && (
            <Button variant="ghost" size="sm" onClick={copyLink}>
              <Link2 /> Copy link
            </Button>
          )}
          {isOwner && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/write/?id=${post.id}`}>
                <PenLine /> Edit
              </Link>
            </Button>
          )}
        </div>
      </div>

      <header className="mb-12">
        {post.visibility === "private" && (
          <Badge variant="outline" className="mb-5">
            <Lock /> Private — only you can see this
          </Badge>
        )}
        <h1 className="font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-balance md:text-[52px]">
          {post.title}
        </h1>
        <div className="mt-8 flex items-center gap-3 border-y border-border py-4">
          <Avatar name={author} className="size-10" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-sm font-medium">
              <span className="truncate">{author}</span>
              {post.author?.is_premium && <Badge variant="accent">Premium</Badge>}
            </p>
            <p className="text-xs text-muted-foreground">
              <time dateTime={post.created_at}>{formatDate(post.created_at, { month: "long" })}</time> · {minutes}
              {post.updated_at !== post.created_at && <> · Updated {formatDate(post.updated_at)}</>}
            </p>
          </div>
        </div>
      </header>

      <PostContent html={post.content} />

      <footer className="mt-20 flex flex-col items-center gap-4 border-t border-border pt-10 text-center">
        <span className="font-serif text-2xl italic text-muted-foreground">— fin —</span>
        <Button asChild variant="outline">
          <Link href="/explore/">Read more letters</Link>
        </Button>
      </footer>
    </article>
  );
}
