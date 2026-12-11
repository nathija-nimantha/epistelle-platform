import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="font-serif text-8xl font-semibold italic text-accent">404</p>
      <h1 className="mt-6 font-serif text-3xl font-semibold">This letter was never sent.</h1>
      <p className="mt-3 text-muted-foreground">The page you’re looking for doesn’t exist or has moved.</p>
      <div className="mt-8 flex gap-3">
        <Button asChild>
          <Link href="/">Back home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/explore/">Explore posts</Link>
        </Button>
      </div>
    </div>
  );
}
