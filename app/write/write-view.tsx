"use client";

import { ArrowLeft, FileQuestion, Globe, Lock, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { RichEditor } from "@/components/editor";
import { EmptyState } from "@/components/empty-state";
import { PageLoader } from "@/components/page-loader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { FREE_POST_LIMIT, LIMITS } from "@/lib/constants";
import { getSupabase } from "@/lib/supabase";
import type { Post, Visibility } from "@/lib/types";
import { cn, friendlyError, htmlToText, isUuid, makeExcerpt, readingTime, wordCount } from "@/lib/utils";

type Phase = "loading" | "ready" | "missing" | "limit";

export function WriteView() {
  const router = useRouter();
  const editId = useSearchParams().get("id");
  const isEdit = !!editId;
  const { user, profile } = useAuth();

  const [phase, setPhase] = useState<Phase>("loading");
  const [initialHtml, setInitialHtml] = useState("");
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const htmlRef = useRef("");
  const titleRef = useRef<HTMLTextAreaElement>(null);

  // Load the post (edit) or check the quota (new).
  useEffect(() => {
    if (!user) return;
    let active = true;
    const supabase = getSupabase();

    (async () => {
      if (isEdit) {
        if (!isUuid(editId)) return setPhase("missing");
        const { data, error } = await supabase
          .from("posts")
          .select("*")
          .eq("id", editId)
          .eq("author_id", user.id)
          .maybeSingle();
        if (!active) return;
        if (error || !data) return setPhase("missing");
        const post = data as Post;
        setTitle(post.title);
        setVisibility(post.visibility);
        setInitialHtml(post.content);
        htmlRef.current = post.content;
        setText(htmlToText(post.content));
        setPhase("ready");
      } else {
        if (profile?.is_premium) return setPhase("ready");
        const { count } = await supabase
          .from("posts")
          .select("id", { count: "exact", head: true })
          .eq("author_id", user.id);
        if (!active) return;
        setPhase((count ?? 0) >= FREE_POST_LIMIT ? "limit" : "ready");
      }
    })();

    return () => {
      active = false;
    };
  }, [user, isEdit, editId, profile?.is_premium]);

  // Auto-size the title.
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title, phase]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const onEditorChange = useCallback((html: string, plain: string) => {
    htmlRef.current = html;
    setText(plain);
    setDirty(true);
  }, []);

  const save = async () => {
    const cleanTitle = title.trim();
    const html = htmlRef.current;
    const plain = text.trim();
    if (!cleanTitle) {
      titleRef.current?.focus();
      return toast.error("Give your post a title.");
    }
    if (!plain) return toast.error("Your post is empty.");
    if (html.length > LIMITS.content) return toast.error("Your post is too long.");

    const payload = {
      title: cleanTitle.slice(0, LIMITS.title),
      content: html,
      excerpt: makeExcerpt(plain.replace(/\s+/g, " "), 220),
      visibility,
    };

    setSaving(true);
    const supabase = getSupabase();
    const { data, error } = isEdit
      ? await supabase.from("posts").update(payload).eq("id", editId!).select("id").single()
      : await supabase.from("posts").insert(payload).select("id").single();
    setSaving(false);

    if (error || !data) {
      toast.error(friendlyError(error, "Couldn’t save your post."));
      return;
    }
    setDirty(false);
    toast.success(
      isEdit ? "Changes saved" : visibility === "public" ? "Published! 🎉" : "Saved as a private draft",
    );
    router.push(`/post/?id=${data.id}`);
  };

  if (phase === "loading") return <PageLoader />;

  if (phase === "missing") {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-24">
        <EmptyState
          icon={FileQuestion}
          title="Post not found"
          action={
            <Button asChild variant="outline">
              <Link href="/dashboard/">Back to dashboard</Link>
            </Button>
          }
        >
          This post doesn’t exist or you don’t have permission to edit it.
        </EmptyState>
      </div>
    );
  }

  if (phase === "limit") {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-24">
        <EmptyState
          icon={Sparkles}
          title={`You’ve written ${FREE_POST_LIMIT} posts — wonderful!`}
          action={
            <div className="flex gap-2">
              <Button asChild variant="accent">
                <Link href="/upgrade/">Upgrade to Premium</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/dashboard/">Manage posts</Link>
              </Button>
            </div>
          }
        >
          The free plan includes {FREE_POST_LIMIT} posts. Go Premium for unlimited writing, or delete an older
          post to make room.
        </EmptyState>
      </div>
    );
  }

  const words = wordCount(text);

  return (
    <div className="flex flex-1 flex-col">
      {/* Writer bar */}
      <div className="sticky top-16 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button asChild variant="ghost" size="sm" className="-ml-3">
              <Link href="/dashboard/">
                <ArrowLeft /> <span className="hidden sm:inline">Dashboard</span>
              </Link>
            </Button>
            <span className="hidden truncate text-xs text-muted-foreground sm:inline">
              {isEdit ? "Editing" : "New post"} · {dirty ? "Unsaved changes" : "All changes saved"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div role="radiogroup" aria-label="Visibility" className="inline-flex rounded-full border border-border bg-card p-0.5">
              {(
                [
                  { v: "private", label: "Private", icon: Lock },
                  { v: "public", label: "Public", icon: Globe },
                ] as const
              ).map(({ v, label, icon: Icon }) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={visibility === v}
                  onClick={() => {
                    setVisibility(v);
                    setDirty(true);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-muted-foreground transition-colors",
                    visibility === v && "bg-primary text-primary-foreground",
                  )}
                >
                  <Icon className="size-3.5" /> {label}
                </button>
              ))}
            </div>
            <Button size="sm" variant={visibility === "public" ? "accent" : "default"} onClick={save} disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save" : visibility === "public" ? "Publish" : "Save draft"}
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-32 pt-12 sm:px-8">
        <label htmlFor="post-title" className="sr-only">
          Title
        </label>
        <textarea
          id="post-title"
          ref={titleRef}
          rows={1}
          value={title}
          maxLength={LIMITS.title}
          onChange={(e) => {
            setTitle(e.target.value.replace(/\n/g, ""));
            setDirty(true);
          }}
          placeholder="Title"
          className="w-full resize-none overflow-hidden bg-transparent font-serif text-4xl font-semibold leading-tight tracking-tight outline-none placeholder:text-muted-foreground/50 md:text-5xl"
        />
        <div className="mt-6">
          <RichEditor initialHtml={initialHtml} onChange={onEditorChange} />
        </div>
      </div>

      <div className="pointer-events-none fixed bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-full border border-border bg-card/90 px-4 py-1.5 text-xs text-muted-foreground shadow-sm backdrop-blur">
        {words.toLocaleString()} {words === 1 ? "word" : "words"} · {readingTime(text)}
      </div>
    </div>
  );
}
