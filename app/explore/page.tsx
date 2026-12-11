import type { Metadata } from "next";
import { ExploreView } from "./explore-view";

export const metadata: Metadata = {
  title: "Explore",
  description: "Read the latest public posts from writers on Epistelle.",
};

export default function ExplorePage() {
  return <ExploreView />;
}
