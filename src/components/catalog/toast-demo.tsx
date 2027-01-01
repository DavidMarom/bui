"use client";

import { useEffect } from "react";
import {
  bubbleToast,
  BubbleToaster,
  type BubbleToasterProps,
  type BubbleToastOptions,
} from "@/components/ui/bubble-toast";

export const toastButton =
  "min-h-11 rounded-full border border-zinc-500 bg-white px-5 font-medium text-zinc-900 hover:bg-zinc-100";

/** A toaster with a button, so that visitors can blow bubbles. */
export function ToastDemo({
  trigger,
  message,
  options,
  ...props
}: BubbleToasterProps & {
  trigger: string;
  message: string;
  options: BubbleToastOptions;
}) {
  // The bubbles of this page do not follow the visitor to the next one.
  useEffect(() => () => bubbleToast.pop(), []);

  return (
    <>
      <BubbleToaster {...props} />
      <button
        type="button"
        className={toastButton}
        onClick={() => bubbleToast(message, options)}
      >
        {trigger}
      </button>
    </>
  );
}
