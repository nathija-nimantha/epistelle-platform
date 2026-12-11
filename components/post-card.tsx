import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/user-menu";
import { Badge } from "@/components/ui/badge";
import type { PostSummary } from "@/lib/types";
import { cn, formatDate, readingTime } from "@/lib/utils";

export function PostCard({ post, className, featured }: { post: PostSummary; className?: string; featured?: boolean }) {
  const author = post.author?.display_name || "Anonymous writer";
  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-2xl border border-border bg-card p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-xl hover:shadow-black/[0.04]",
        className,
      )}
    >
      <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
        <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
        <span aria-hidden="true">·</span>
        <span>{readingTime(post.excerpt)}</span>
      </div>
      <h3
        className={cn(
          "font-serif font-semibold leading-snug tracking-tight text-balance",
          featured ? "text-3xl md:text-[34px]" : "text-[22px]",
        )}
      >
        <Link href={`/post/?id=${post.id}`} className="after:absolute after:inset-0 after:rounded-2xl">
          {post.title}
        </Link>
      </h3>
      {post.excerpt && (
        <p
          className={cn(
            "mt-3 text-[15px] leading-relaxed text-muted-foreground",
            featured ? "line-clamp-4" : "line-clamp-3",
          )}
        >
          {post.excerpt}
        </p>
      )}
      <div className="mt-auto flex items-center justify-between pt-6">
        <span className="flex min-w-0 items-center gap-2.5">
          <Avatar name={author} className="size-7 text-[11px]" />
          <span className="truncate text-sm font-medium">{author}</span>
          {post.author?.is_premium && <Badge variant="accent">Premium</Badge>}
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
      </div>
    </article>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="flex h-60 flex-col gap-4 rounded-2xl border border-border bg-card p-6">
      <div className="h-3 w-28 animate-pulse rounded bg-muted" />
      <div className="h-6 w-4/5 animate-pulse rounded bg-muted" />
      <div className="space-y-2">
        <div className="h-3 w-full animate-pulse rounded bg-muted" />
        <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
      </div>
      <div className="mt-auto h-7 w-36 animate-pulse rounded-full bg-muted" />
    </div>
  );
}
