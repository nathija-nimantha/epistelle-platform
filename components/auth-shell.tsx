import Link from "next/link";
import { LogoMark } from "@/components/logo";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative flex flex-1 items-center justify-center px-5 py-16">
      <div className="bg-grain pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_65%)]" />
      <div className="relative w-full max-w-[420px] animate-fade-up">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/" aria-label="Epistelle home">
            <LogoMark className="size-10" />
          </Link>
          <h1 className="mt-6 font-serif text-3xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xl shadow-black/[0.03] sm:p-8">
          {children}
        </div>
        {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
      </div>
    </div>
  );
}

export function FormAlert({ kind = "error", children }: { kind?: "error" | "success"; children: React.ReactNode }) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={
        kind === "error"
          ? "rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          : "rounded-lg border border-success/30 bg-success-soft px-3.5 py-2.5 text-sm text-success"
      }
    >
      {children}
    </div>
  );
}
