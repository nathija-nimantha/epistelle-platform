"use client";

import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from "lucide-react";
import { useState } from "react";
import { LIMITS } from "@/lib/constants";
import { cn } from "@/lib/utils";

type EditorProps = {
  initialHtml?: string;
  onChange: (html: string, text: string) => void;
  onReady?: (editor: Editor) => void;
};

export function RichEditor({ initialHtml = "", onChange, onReady }: EditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["http", "https", "mailto"],
          HTMLAttributes: { rel: "noopener noreferrer nofollow ugc", target: "_blank" },
        },
      }),
      Placeholder.configure({ placeholder: "Begin your letter…" }),
      CharacterCount.configure({ limit: LIMITS.content }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        class: "prose prose-epistelle max-w-none tiptap",
        "aria-label": "Post content",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onCreate: ({ editor }) => onReady?.(editor),
    onUpdate: ({ editor }) => onChange(editor.getHTML(), editor.getText()),
  });

  return (
    <div className="relative">
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} className="pt-6" />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      code: e.isActive("codeBlock"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const openLink = () => {
    setHref((editor.getAttributes("link").href as string | undefined) ?? "");
    setLinkOpen(true);
  };

  const applyLink = (e: React.FormEvent) => {
    e.preventDefault();
    const value = href.trim();
    if (!value) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const url = /^(https?:|mailto:)/i.test(value) ? value : `https://${value}`;
      editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }
    setLinkOpen(false);
  };

  const groups: { label: string; icon: React.ElementType; active?: boolean; disabled?: boolean; run: () => void }[][] = [
    [
      { label: "Heading", icon: Heading2, active: state.h2, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
      { label: "Subheading", icon: Heading3, active: state.h3, run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    ],
    [
      { label: "Bold", icon: Bold, active: state.bold, run: () => editor.chain().focus().toggleBold().run() },
      { label: "Italic", icon: Italic, active: state.italic, run: () => editor.chain().focus().toggleItalic().run() },
      { label: "Underline", icon: Underline, active: state.underline, run: () => editor.chain().focus().toggleUnderline().run() },
      { label: "Strikethrough", icon: Strikethrough, active: state.strike, run: () => editor.chain().focus().toggleStrike().run() },
      state.link
        ? { label: "Remove link", icon: Unlink, active: true, run: () => editor.chain().focus().extendMarkRange("link").unsetLink().run() }
        : { label: "Add link", icon: Link2, run: openLink },
    ],
    [
      { label: "Bulleted list", icon: List, active: state.bullet, run: () => editor.chain().focus().toggleBulletList().run() },
      { label: "Numbered list", icon: ListOrdered, active: state.ordered, run: () => editor.chain().focus().toggleOrderedList().run() },
      { label: "Quote", icon: Quote, active: state.quote, run: () => editor.chain().focus().toggleBlockquote().run() },
      { label: "Code block", icon: Code2, active: state.code, run: () => editor.chain().focus().toggleCodeBlock().run() },
      { label: "Divider", icon: Minus, run: () => editor.chain().focus().setHorizontalRule().run() },
    ],
    [
      { label: "Undo", icon: Undo2, disabled: !state.canUndo, run: () => editor.chain().focus().undo().run() },
      { label: "Redo", icon: Redo2, disabled: !state.canRedo, run: () => editor.chain().focus().redo().run() },
    ],
  ];

  return (
    <div className="sticky top-[7.5rem] z-20">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex flex-wrap items-center gap-0.5 rounded-xl border border-border bg-card/95 p-1 shadow-sm backdrop-blur"
      >
        {groups.map((group, gi) => (
          <div key={gi} className="flex items-center gap-0.5">
            {gi > 0 && <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />}
            {group.map(({ label, icon: Icon, active, disabled, run }) => (
              <button
                key={label}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={active}
                disabled={disabled}
                onMouseDown={(e) => e.preventDefault()}
                onClick={run}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-35",
                  active && "bg-accent-soft text-accent hover:bg-accent-soft hover:text-accent",
                )}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        ))}
      </div>
      {linkOpen && (
        <form
          onSubmit={applyLink}
          className="mt-2 flex items-center gap-2 rounded-xl border border-border bg-card p-1.5 shadow-sm animate-fade-in"
        >
          <input
            autoFocus
            type="text"
            inputMode="url"
            value={href}
            onChange={(e) => setHref(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setLinkOpen(false)}
            placeholder="Paste or type a link…"
            className="h-8 flex-1 bg-transparent px-2 text-sm outline-none"
            aria-label="Link URL"
          />
          <button type="submit" className="h-8 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground">
            Apply
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            className="h-8 rounded-lg px-3 text-xs text-muted-foreground hover:bg-muted"
          >
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}
