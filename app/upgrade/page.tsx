import type { Metadata } from "next";
import { UpgradeView } from "./upgrade-view";

export const metadata: Metadata = { title: "Premium" };

export default function UpgradePage() {
  return <UpgradeView />;
}
