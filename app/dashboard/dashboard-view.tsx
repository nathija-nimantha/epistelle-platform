"use client";

import {
  Eye,
  EyeOff,
  FileText,
  Globe,
  Lock,
  MoreHorizontal,
  PenLine,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AccountNav } from "@/components/account-nav";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { displayNameOf, useAuth } from "@/lib/auth-context";
import { FREE_POST_LIMIT } from "@/lib/constants";
import { getSupabase } from "@/lib/supabase";
import type { PostSummary, Visibility } from "@/lib/types";
import { cn, friendlyError, relativeTime } from "@/lib/utils";

type Filter = "all" | Visibility;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function DashboardView() {
  const { user, profile } = useAuth();
  const [posts, setPosts] = useState<PostSummary[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [toDelete, setToDelete] = useState<PostSummary | null>(null);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    getSupabase()
      .from("posts")
      .select("id, author_id, title, excerpt, visibility, created_at, updated_at")
      .eq("author_id", userId)
      .order("updated_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError(friendlyError(error, "Couldn’t load your posts."));
        else setPosts(data as PostSummary[]);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const counts = useMemo(() => {
    const all = posts ?? [];
    return {
      all: all.length,
      public: all.filter((p) => p.visibility === "public").length,
      private: all.filter((p) => p.visibility === "private").length,
    };
  }, [posts]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (posts ?? []).filter(
      (p) => (filter === "all" || p.visibility === filter) && (!q || p.title.toLowerCase().includes(q)),
    );
  }, [posts, filter, query]);

  const premium = !!profile?.is_premium;
  const atLimit = !premium && counts.all >= FREE_POST_LIMIT;

  const toggleVisibility = async (post: PostSummary) => {
    const next: Visibility = post.visibility === "public" ? "private" : "public";
    const { error } = await getSupabase().from("posts").update({ visibility: next }).eq("id", post.id);
    if (error) return toast.error(friendlyError(error));
    setPosts((prev) => prev?.map((p) => (p.id === post.id ? { ...p, visibility: next } : p)) ?? null);
    toast.success(next === "public" ? "Post is now public" : "Post is now private");
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    const target = toDelete;
    setToDelete(null);
    const { error } = await getSupabase().from("posts").delete().eq("id", target.id);
    if (error) return toast.error(friendlyError(error, "Couldn’t delete the post."));
    setPosts((prev) => prev?.filter((p) => p.id !== target.id) ?? null);
    toast.success("Post deleted");
  };

  const newPostButton = atLimit ? (
    <Button asChild variant="accent">
      <Link href="/upgrade/">
        <Sparkles /> Upgrade for more posts
      </Link>
    </Button>
  ) : (
    <Button asChild>
      <Link href="/write/">
        <Plus /> New post
      </Link>
    </Button>
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
      <PageHeader
        eyebrow="Dashboard"
        title={
          <>
            {greeting()}, <em className="font-normal">{displayNameOf(profile, user)}</em>
          </>
        }
        description="Your drafts and published letters, all in one place."
        actions={newPostButton}
        className="mb-10"
      />
      <AccountNav />

      {/* Stats */}
      <div className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total posts" value={posts ? counts.all : null} icon={FileText} />
        <Stat label="Public" value={posts ? counts.public : null} icon={Globe} />
        <Stat label="Private" value={posts ? counts.private : null} icon={Lock} />
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            Plan
            <Sparkles className="size-4" />
          </div>
          {premium ? (
            <>
              <p className="mt-3 font-serif text-3xl font-semibold">Premium</p>
              <p className="mt-1 text-xs text-muted-foreground">Unlimited posts</p>
            </>
          ) : (
            <>
              <p className="mt-3 font-serif text-3xl font-semibold">
                {posts ? counts.all : "–"}
                <span className="text-lg text-muted-foreground"> / {FREE_POST_LIMIT}</span>
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full transition-all", atLimit ? "bg-destructive" : "bg-accent")}
                  style={{ width: `${Math.min(100, ((posts ? counts.all : 0) / FREE_POST_LIMIT) * 100)}%` }}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Filter posts" className="inline-flex rounded-full border border-border bg-card p-1">
          {(["all", "public", "private"] as Filter[]).map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm capitalize text-muted-foreground transition-colors",
                filter === f && "bg-primary text-primary-foreground",
              )}
            >
              {f} <span className="opacity-60">{posts ? counts[f] : ""}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your posts…"
            aria-label="Search your posts"
            className="h-10 rounded-full pl-10"
          />
        </div>
      </div>

      {/* List */}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : posts === null ? (
        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="space-y-2.5 p-5">
              <Skeleton className="h-5 w-2/5" />
              <Skeleton className="h-3.5 w-3/4" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={PenLine}
          title="Your first letter awaits"
          action={
            <Button asChild variant="accent">
              <Link href="/write/">
                <PenLine /> Write your first post
              </Link>
            </Button>
          }
        >
          Draft privately, publish when you’re ready. Everything you write shows up here.
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState icon={Search} title="No posts match">
          Try a different search or filter.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {visible.map((post) => (
            <li key={post.id} className="group relative flex items-start gap-4 p-5 transition-colors hover:bg-muted/40">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/post/?id=${post.id}`}
                    className="truncate font-serif text-lg font-semibold hover:text-accent"
                  >
                    {post.title}
                  </Link>
                  {post.visibility === "public" ? (
                    <Badge variant="success">
                      <Globe /> Public
                    </Badge>
                  ) : (
                    <Badge>
                      <Lock /> Private
                    </Badge>
                  )}
                </div>
                {post.excerpt && <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{post.excerpt}</p>}
                <p className="mt-2 text-xs text-muted-foreground">Edited {relativeTime(post.updated_at)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Link href={`/write/?id=${post.id}`}>
                    <PenLine /> Edit
                  </Link>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={`Actions for ${post.title}`}>
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/post/?id=${post.id}`}>
                        <Eye /> View
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/write/?id=${post.id}`}>
                        <PenLine /> Edit
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => toggleVisibility(post)}>
                      {post.visibility === "public" ? (
                        <>
                          <EyeOff /> Make private
                        </>
                      ) : (
                        <>
                          <Globe /> Publish publicly
                        </>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => setToDelete(post)}>
                      <Trash2 /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this post?</AlertDialogTitle>
            <AlertDialogDescription>
              “{toDelete?.title}” will be permanently deleted. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction destructive onClick={confirmDelete}>
              Delete post
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Stat({ label, value, icon: Icon }: { label: string; value: number | null; icon: React.ElementType }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        {label}
        <Icon className="size-4" />
      </div>
      <p className="mt-3 font-serif text-3xl font-semibold">{value ?? "–"}</p>
    </div>
  );
}
