"use client";

import { useState } from "react";
import {
  JellyProgress,
  type JellyProgressProps,
} from "@/components/ui/jelly-progress";

export const progressButton =
  "min-h-11 rounded-full border border-zinc-500 bg-white px-5 font-medium text-zinc-900 hover:bg-zinc-100";

/** A progress bar with a button, so that visitors can see it move. */
export function ProgressDemo({ value = 0, ...props }: JellyProgressProps) {
  const max = props.max ?? 100;
  const [added, setAdded] = useState({ to: value, sum: 0 });
  // A new value from the controls starts again from there.
  const sum = added.to === value ? added.sum : 0;
  const now = Math.min(max, value + sum);
  const full = now >= max;

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-6">
      <JellyProgress {...props} value={now} />
      <button
        type="button"
        className={progressButton}
        onClick={() =>
          setAdded({ to: value, sum: full ? -value : sum + max / 5 })
        }
      >
        {full ? "Start again" : "Add 20%"}
      </button>
    </div>
  );
}
