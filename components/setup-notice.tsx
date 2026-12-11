import { DatabaseZap } from "lucide-react";

export function SetupNotice() {
  return (
    <div className="mx-auto my-16 max-w-lg rounded-2xl border border-dashed border-border bg-card p-8 text-center">
      <DatabaseZap className="mx-auto mb-4 size-8 text-accent" />
      <h2 className="font-serif text-2xl font-semibold">Connect Supabase</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Copy <code className="rounded bg-muted px-1.5 py-0.5">.env.example</code> to{" "}
        <code className="rounded bg-muted px-1.5 py-0.5">.env.local</code> and set{" "}
        <code className="rounded bg-muted px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="rounded bg-muted px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, then restart the
        dev server.
      </p>
    </div>
  );
}
