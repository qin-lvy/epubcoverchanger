"use client";

import { Check } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import { isBatchUnlocked, onBatchUnlockChange } from "@/lib/batch-unlock";

/** Shows the buy button and its small print, or a short note once batch mode is unlocked here. */
export default function BatchBuyButton({ children }: { children: ReactNode }) {
  const unlocked = useSyncExternalStore(onBatchUnlockChange, isBatchUnlocked, () => false);
  if (!unlocked) return children;
  return (
    <p className="mt-8 flex items-center gap-3 rounded-xl bg-green-50 px-5 py-4 font-medium text-green-900">
      <Check className="h-5 w-5 shrink-0" aria-hidden />
      Batch mode is unlocked in this browser. Add your books above.
    </p>
  );
}
