import { Suspense } from "react";
import { PageLoader } from "@/components/page-loader";
import { PostReader } from "./post-reader";

export default function PostPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <PostReader />
    </Suspense>
  );
}
