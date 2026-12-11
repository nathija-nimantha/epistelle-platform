"use client";

import { useMemo } from "react";
import { sanitizePostHtml } from "@/lib/sanitize";
import { cn } from "@/lib/utils";

export function PostContent({ html, className }: { html: string; className?: string }) {
  const safe = useMemo(() => sanitizePostHtml(html), [html]);
  return (
    <div
      className={cn("prose prose-epistelle max-w-none", className)}
      // Content is sanitised with a strict DOMPurify allow-list above.
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}
