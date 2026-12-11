"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

export function PasswordInput(props: Omit<React.ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className="pr-11" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export const PASSWORD_RULES = [
  { test: (p: string) => p.length >= 8, label: "8+ characters" },
  { test: (p: string) => /[a-z]/.test(p), label: "lowercase" },
  { test: (p: string) => /[A-Z]/.test(p), label: "uppercase" },
  { test: (p: string) => /\d/.test(p), label: "number" },
];

export const isStrongPassword = (p: string) => PASSWORD_RULES.every((r) => r.test(p));

export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Password requirements">
      {PASSWORD_RULES.map((r) => {
        const ok = r.test(password);
        return (
          <li
            key={r.label}
            className={`rounded-full px-2 py-0.5 text-[11px] transition-colors ${
              ok ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"
            }`}
          >
            {ok ? "✓ " : ""}
            {r.label}
          </li>
        );
      })}
    </ul>
  );
}
